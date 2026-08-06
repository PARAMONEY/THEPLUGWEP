import "server-only"
import { createClient } from "@/lib/supabase/server"

export type Review = {
  id: string
  rating: number
  title: string | null
  body: string | null
  verifiedPurchase: boolean
  helpfulCount: number
  authorName: string
  createdAt: string
  sellerReply: string | null
  sellerReplyAt: string | null
}

export type ReviewSummary = {
  average: number
  total: number
  verifiedCount: number
  // distribution[5] = count of 5-star, ... distribution[1]
  distribution: Record<number, number>
  reviews: Review[]
  canReview: boolean
  hasReviewed: boolean
}

function displayNameFromEmail(email: string | null): string {
  if (!email) return "Verified user"
  const handle = email.split("@")[0]
  if (handle.length <= 2) return handle[0] + "***"
  return handle.slice(0, 2) + "*".repeat(Math.min(6, handle.length - 2))
}

export async function getProductReviews(productId: string): Promise<ReviewSummary> {
  const supabase = await createClient()

  const { data: rows, error } = await supabase
    .from("product_reviews")
    .select("id,rating,title,body,verified_purchase,helpful_count,seller_reply,seller_reply_at,created_at,user_id")
    .eq("product_id", productId)
    .eq("status", "published")
    .order("created_at", { ascending: false })

  if (error) console.log("[v0] getProductReviews error:", error.message)

  const list = rows ?? []

  // resolve author display names from profiles
  const userIds = [...new Set(list.map((r) => r.user_id).filter(Boolean))] as string[]
  const nameMap = new Map<string, string>()
  if (userIds.length) {
    const { data: profs } = await supabase.from("profiles").select("user_id,display_name").in("user_id", userIds)
    for (const p of profs ?? []) {
      if (p.display_name) nameMap.set(p.user_id, p.display_name)
    }
  }

  const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  let sum = 0
  let verifiedCount = 0
  for (const r of list) {
    const rt = Math.max(1, Math.min(5, r.rating))
    distribution[rt] = (distribution[rt] ?? 0) + 1
    sum += r.rating
    if (r.verified_purchase) verifiedCount++
  }

  // current user context: can they review? have they already?
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let canReview = false
  let hasReviewed = false
  if (user) {
    hasReviewed = list.some((r) => r.user_id === user.id)
    // eligible if they have a completed order for this product
    const { count } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("product_id", productId)
      .eq("status", "completed")
    canReview = (count ?? 0) > 0 && !hasReviewed
  }

  const reviews: Review[] = list.map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    body: r.body,
    verifiedPurchase: !!r.verified_purchase,
    helpfulCount: r.helpful_count ?? 0,
    authorName: nameMap.get(r.user_id) ?? displayNameFromEmail(null),
    createdAt: r.created_at,
    sellerReply: r.seller_reply,
    sellerReplyAt: r.seller_reply_at,
  }))

  return {
    average: list.length ? sum / list.length : 0,
    total: list.length,
    verifiedCount,
    distribution,
    reviews,
    canReview,
    hasReviewed,
  }
}
