"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

type Result = { ok: boolean; error?: string }

export async function submitReview(formData: {
  productId: string
  slug: string
  rating: number
  title: string
  body: string
}): Promise<Result> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: "Please sign in to leave a review." }

  const rating = Math.round(Number(formData.rating))
  if (!rating || rating < 1 || rating > 5) return { ok: false, error: "Pick a rating from 1 to 5 stars." }
  if (!formData.body || formData.body.trim().length < 10)
    return { ok: false, error: "Tell us a bit more — reviews need at least 10 characters." }

  // verified purchase check
  const { data: order } = await supabase
    .from("orders")
    .select("id")
    .eq("user_id", user.id)
    .eq("product_id", formData.productId)
    .eq("status", "completed")
    .limit(1)
    .maybeSingle()

  if (!order) return { ok: false, error: "Only verified buyers can review this product." }

  // one review per user per product
  const { data: existing } = await supabase
    .from("product_reviews")
    .select("id")
    .eq("user_id", user.id)
    .eq("product_id", formData.productId)
    .maybeSingle()
  if (existing) return { ok: false, error: "You've already reviewed this product." }

  const { error: insertErr } = await supabase.from("product_reviews").insert({
    product_id: formData.productId,
    user_id: user.id,
    order_id: order.id,
    rating,
    title: formData.title?.trim() || null,
    body: formData.body.trim(),
    verified_purchase: true,
    status: "published",
  })
  if (insertErr) {
    console.log("[v0] submitReview insert error:", insertErr.message)
    return { ok: false, error: "Couldn't save your review. Please try again." }
  }

  await recomputeRating(formData.productId)
  revalidatePath(`/product/${formData.slug}`)
  return { ok: true }
}

export async function markHelpful(reviewId: string, slug: string): Promise<Result> {
  const admin = createAdminClient()
  const { data: row } = await admin.from("product_reviews").select("helpful_count").eq("id", reviewId).maybeSingle()
  if (!row) return { ok: false, error: "Review not found." }
  const { error } = await admin
    .from("product_reviews")
    .update({ helpful_count: (row.helpful_count ?? 0) + 1 })
    .eq("id", reviewId)
  if (error) return { ok: false, error: "Couldn't record your vote." }
  revalidatePath(`/product/${slug}`)
  return { ok: true }
}

async function recomputeRating(productId: string) {
  const admin = createAdminClient()
  const { data: rows } = await admin
    .from("product_reviews")
    .select("rating")
    .eq("product_id", productId)
    .eq("status", "published")
  const list = rows ?? []
  const count = list.length
  const avg = count ? list.reduce((s, r) => s + r.rating, 0) / count : 0
  await admin
    .from("products")
    .update({ rating_avg: Math.round(avg * 100) / 100, rating_count: count })
    .eq("id", productId)
}
