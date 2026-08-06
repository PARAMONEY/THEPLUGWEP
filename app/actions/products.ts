"use server"

import { revalidatePath } from "next/cache"
import { getAuthContext } from "@/lib/auth"
import { createAdminClient } from "@/lib/supabase/admin"
import { announceNewProduct, announceSale } from "@/lib/discord"
import { imageUrl } from "@/lib/data"
import { isR2Configured, r2Upload } from "@/lib/r2"

type ActionResult<T = unknown> = ({ ok: true; message?: string } & T) | { ok: false; error: string }

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
}

export type ProductInput = {
  name: string
  slug: string
  description: string
  categoryId: string | null
  productType: "digital" | "digital_file" | "license_key"
  imageUrl: string | null
  isFeatured: boolean
  resellable: boolean
  keyPrefix: string | null
  keyLength: number
  hwidResetCooldownDays: number
}

async function requireAdmin() {
  const { isAdmin } = await getAuthContext()
  return isAdmin
}

export async function createProduct(input: ProductInput): Promise<ActionResult<{ id: string }>> {
  if (!(await requireAdmin())) return { ok: false, error: "Not authorized." }
  if (!input.name.trim()) return { ok: false, error: "Name is required." }

  const supabase = createAdminClient()
  const slug = input.slug.trim() ? slugify(input.slug) : slugify(input.name)

  // ensure unique slug
  const { data: existing } = await supabase.from("products").select("id").eq("slug", slug).maybeSingle()
  const finalSlug = existing ? `${slug}-${Math.random().toString(36).slice(2, 6)}` : slug

  const { data, error } = await supabase
    .from("products")
    .insert({
      name: input.name.trim(),
      slug: finalSlug,
      description: input.description,
      category_id: input.categoryId,
      product_type: input.productType,
      image_url: input.imageUrl,
      is_featured: input.isFeatured,
      resellable: input.resellable,
      key_prefix: input.keyPrefix,
      key_length: input.keyLength,
      hwid_reset_cooldown_days: input.hwidResetCooldownDays,
      status: "draft",
    })
    .select("id")
    .single()

  if (error) return { ok: false, error: error.message }
  revalidatePath("/admin/products")
  return { ok: true, id: data.id, message: "Product created." }
}

export async function updateProduct(id: string, input: ProductInput): Promise<ActionResult> {
  if (!(await requireAdmin())) return { ok: false, error: "Not authorized." }
  const supabase = createAdminClient()
  const { error } = await supabase
    .from("products")
    .update({
      name: input.name.trim(),
      slug: slugify(input.slug),
      description: input.description,
      category_id: input.categoryId,
      product_type: input.productType,
      image_url: input.imageUrl,
      is_featured: input.isFeatured,
      resellable: input.resellable,
      key_prefix: input.keyPrefix,
      key_length: input.keyLength,
      hwid_reset_cooldown_days: input.hwidResetCooldownDays,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
  if (error) return { ok: false, error: error.message }
  revalidatePath("/admin/products")
  revalidatePath(`/admin/products/${id}`)
  revalidatePath("/")
  return { ok: true, message: "Saved." }
}

export async function setProductStatus(id: string, status: "active" | "draft" | "archived"): Promise<ActionResult> {
  if (!(await requireAdmin())) return { ok: false, error: "Not authorized." }
  const supabase = createAdminClient()

  // Read prior status so we only announce a genuine draft/archived -> active transition.
  const { data: prev } = await supabase.from("products").select("status").eq("id", id).maybeSingle()
  const wasActive = prev?.status === "active"

  const { error } = await supabase.from("products").update({ status }).eq("id", id)
  if (error) return { ok: false, error: error.message }

  if (status === "active" && !wasActive) {
    await announceProductPublished(supabase, id)
  }

  revalidatePath("/admin/products")
  revalidatePath("/")
  return { ok: true, message: `Product ${status === "active" ? "published" : status}.` }
}

// Fetch product + cheapest price and post a "new drop" embed to Discord.
async function announceProductPublished(supabase: ReturnType<typeof createAdminClient>, id: string) {
  try {
    const { data } = await supabase
      .from("products")
      .select(
        "name, slug, description, image_url, product_type, digital_categories(name), pricing_tiers(price_cents, sale_price_cents)",
      )
      .eq("id", id)
      .maybeSingle()
    if (!data) return
    const tiers = Array.isArray(data.pricing_tiers) ? data.pricing_tiers : []
    const prices = tiers.map((t: any) => t.sale_price_cents ?? t.price_cents).filter((n: any) => n != null)
    const category = Array.isArray((data as any).digital_categories)
      ? (data as any).digital_categories[0]?.name
      : (data as any).digital_categories?.name
    await announceNewProduct({
      name: data.name,
      slug: data.slug,
      description: data.description,
      imageUrl: imageUrl(data.image_url),
      categoryName: category ?? null,
      priceCents: prices.length ? Math.min(...prices) : null,
      productType: data.product_type,
    })
  } catch (err) {
    console.log("[v0] announceProductPublished failed:", (err as Error).message)
  }
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  if (!(await requireAdmin())) return { ok: false, error: "Not authorized." }
  const supabase = createAdminClient()
  // guard: don't delete products that already have orders
  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("product_id", id)
  if ((count ?? 0) > 0) {
    return { ok: false, error: "This product has orders. Archive it instead of deleting." }
  }
  await supabase.from("pricing_tiers").delete().eq("product_id", id)
  await supabase.from("license_keys").delete().eq("product_id", id)
  const { error } = await supabase.from("products").delete().eq("id", id)
  if (error) return { ok: false, error: error.message }
  revalidatePath("/admin/products")
  return { ok: true, message: "Product deleted." }
}

export type TierInput = {
  id?: string
  name: string
  priceCents: number
  salePriceCents: number | null
  durationDays: number | null
  isLifetime: boolean
  sortOrder: number
}

export async function saveTier(productId: string, tier: TierInput): Promise<ActionResult> {
  if (!(await requireAdmin())) return { ok: false, error: "Not authorized." }
  if (!tier.name.trim()) return { ok: false, error: "Plan name is required." }
  if (!Number.isFinite(tier.priceCents) || tier.priceCents < 0) return { ok: false, error: "Invalid price." }

  const supabase = createAdminClient()

  // Was this tier already on sale? Only announce when a sale price is newly set
  // or lowered, so re-saving an unrelated field doesn't re-announce.
  let priorSale: number | null = null
  if (tier.id) {
    const { data: before } = await supabase
      .from("pricing_tiers")
      .select("sale_price_cents")
      .eq("id", tier.id)
      .maybeSingle()
    priorSale = before?.sale_price_cents ?? null
  }

  const newSale = tier.salePriceCents != null ? Math.round(tier.salePriceCents) : null
  const payload = {
    product_id: productId,
    name: tier.name.trim(),
    price_cents: Math.round(tier.priceCents),
    sale_price_cents: newSale,
    duration_days: tier.isLifetime ? null : tier.durationDays,
    is_lifetime: tier.isLifetime,
    sort_order: tier.sortOrder,
  }
  const { error } = tier.id
    ? await supabase.from("pricing_tiers").update(payload).eq("id", tier.id)
    : await supabase.from("pricing_tiers").insert(payload)
  if (error) return { ok: false, error: error.message }

  const saleStarted = newSale != null && newSale < payload.price_cents && (priorSale == null || newSale < priorSale)
  if (saleStarted) {
    await announceTierSale(supabase, productId, payload.price_cents, newSale)
  }

  revalidatePath(`/admin/products/${productId}`)
  revalidatePath("/")
  return { ok: true, message: "Plan saved." }
}

// Post a flash-sale embed to Discord, but only for published products.
async function announceTierSale(
  supabase: ReturnType<typeof createAdminClient>,
  productId: string,
  originalCents: number,
  saleCents: number,
) {
  try {
    const { data } = await supabase
      .from("products")
      .select("name, slug, image_url, status")
      .eq("id", productId)
      .maybeSingle()
    if (!data || data.status !== "active") return
    await announceSale({
      name: data.name,
      slug: data.slug,
      imageUrl: imageUrl(data.image_url),
      originalCents,
      saleCents,
    })
  } catch (err) {
    console.log("[v0] announceTierSale failed:", (err as Error).message)
  }
}

export async function deleteTier(productId: string, tierId: string): Promise<ActionResult> {
  if (!(await requireAdmin())) return { ok: false, error: "Not authorized." }
  const supabase = createAdminClient()
  const { error } = await supabase.from("pricing_tiers").delete().eq("id", tierId)
  if (error) return { ok: false, error: error.message }
  revalidatePath(`/admin/products/${productId}`)
  return { ok: true, message: "Plan removed." }
}

// Upload an image to the public product-images bucket, return the stored path.
export async function uploadProductImage(formData: FormData): Promise<ActionResult<{ path: string }>> {
  if (!(await requireAdmin())) return { ok: false, error: "Not authorized." }
  const file = formData.get("file") as File | null
  if (!file) return { ok: false, error: "No file provided." }
  if (file.size > 10 * 1024 * 1024) return { ok: false, error: "Image must be under 10MB." }

  const supabase = createAdminClient()
  const ext = file.name.split(".").pop() || "png"
  const path = `${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file, { contentType: file.type, upsert: false })
  if (error) return { ok: false, error: error.message }
  return { ok: true, path, message: "Image uploaded." }
}

// Upload a downloadable file to the private digital-products bucket.
export async function uploadDigitalFile(
  productId: string,
  formData: FormData,
): Promise<ActionResult<{ path: string; name: string }>> {
  if (!(await requireAdmin())) return { ok: false, error: "Not authorized." }
  const file = formData.get("file") as File | null
  if (!file) return { ok: false, error: "No file provided." }

  const supabase = createAdminClient()
  const path = `${productId}/${crypto.randomUUID()}-${file.name}`

  // Prefer Cloudflare R2 when configured, otherwise Supabase Storage.
  let provider: "r2" | "supabase" = "supabase"
  if (isR2Configured()) {
    try {
      await r2Upload(path, file)
      provider = "r2"
    } catch (err) {
      return { ok: false, error: `R2 upload failed: ${(err as Error).message}` }
    }
  } else {
    const { error } = await supabase.storage
      .from("digital-products")
      .upload(path, file, { contentType: file.type, upsert: false })
    if (error) return { ok: false, error: error.message }
  }

  const { error: updErr } = await supabase
    .from("products")
    .update({
      digital_file_path: path,
      digital_file_name: file.name,
      digital_file_storage_provider: provider,
    })
    .eq("id", productId)
  if (updErr) return { ok: false, error: updErr.message }
  revalidatePath(`/admin/products/${productId}`)
  return { ok: true, path, name: file.name, message: `File uploaded to ${provider === "r2" ? "Cloudflare R2" : "Supabase"}.` }
}

// Record a file that the browser already streamed directly to R2 (large files).
export async function finalizeDigitalFile(input: {
  productId: string
  key: string
  name: string
}): Promise<ActionResult<{ path: string; name: string }>> {
  if (!(await requireAdmin())) return { ok: false, error: "Not authorized." }
  if (!input.key || !input.productId) return { ok: false, error: "Missing upload details." }
  const supabase = createAdminClient()
  const { error } = await supabase
    .from("products")
    .update({
      digital_file_path: input.key,
      digital_file_name: input.name,
      digital_file_storage_provider: "r2",
    })
    .eq("id", input.productId)
  if (error) return { ok: false, error: error.message }
  revalidatePath(`/admin/products/${input.productId}`)
  return { ok: true, path: input.key, name: input.name, message: "File uploaded to Cloudflare R2." }
}

const KEY_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
function seg(len = 5) {
  let s = ""
  for (let i = 0; i < len; i++) s += KEY_CHARS[Math.floor(Math.random() * KEY_CHARS.length)]
  return s
}

// Bulk-generate or import license keys for a product/tier.
export async function addLicenseKeys(
  productId: string,
  tierId: string,
  opts: { count?: number; customKeys?: string[]; prefix?: string | null },
): Promise<ActionResult> {
  if (!(await requireAdmin())) return { ok: false, error: "Not authorized." }
  if (!tierId) return { ok: false, error: "Pick a plan for these keys." }

  const supabase = createAdminClient()
  let rows: { key: string; product_id: string; tier_id: string; status: string }[] = []

  if (opts.customKeys && opts.customKeys.length) {
    const cleaned = [...new Set(opts.customKeys.map((k) => k.trim()).filter(Boolean))]
    if (!cleaned.length) return { ok: false, error: "No valid keys pasted." }
    if (cleaned.length > 500) return { ok: false, error: "Import up to 500 keys at a time." }
    rows = cleaned.map((key) => ({ key, product_id: productId, tier_id: tierId, status: "available" }))
  } else {
    const n = Math.max(1, Math.min(500, Math.floor(opts.count ?? 0)))
    const prefix = (opts.prefix || "THEPLUG").toUpperCase()
    rows = Array.from({ length: n }, () => ({
      key: `${prefix}-${seg()}-${seg()}-${seg()}-${seg()}`,
      product_id: productId,
      tier_id: tierId,
      status: "available",
    }))
  }

  const { error } = await supabase.from("license_keys").insert(rows)
  if (error) return { ok: false, error: error.message }
  revalidatePath(`/admin/products/${productId}`)
  revalidatePath("/admin/keys")
  return { ok: true, message: `Added ${rows.length} key${rows.length > 1 ? "s" : ""}.` }
}
