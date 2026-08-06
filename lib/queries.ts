import "server-only"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import type { Product, PricingTier, Category } from "@/lib/data"

type RawTier = {
  id: string
  name: string
  duration_days: number | null
  price_cents: number
  sale_price_cents: number | null
  is_lifetime: boolean
  sort_order: number
}

function mapTiers(raw: RawTier[] | null): PricingTier[] {
  return (raw ?? [])
    .map((t) => ({
      id: t.id,
      name: t.name,
      duration_days: t.duration_days,
      price_cents: t.price_cents,
      sale_price_cents: t.sale_price_cents,
      is_lifetime: t.is_lifetime,
      sort_order: t.sort_order,
    }))
    .sort((a, b) => a.sort_order - b.sort_order)
}

function mapProduct(row: any): Product {
  const tiers = mapTiers(row.pricing_tiers)
  // Original "from" price = cheapest regular price across tiers
  const originalPrices = tiers.map((t) => t.price_cents)
  const fromCents = originalPrices.length ? Math.min(...originalPrices) : null
  // Effective "from" price = cheapest price after applying any sale
  const effectivePrices = tiers.map((t) => t.sale_price_cents ?? t.price_cents)
  const effectiveFrom = effectivePrices.length ? Math.min(...effectivePrices) : null
  // Only expose a sale price when it's actually cheaper than the original
  const fromSaleCents = effectiveFrom != null && fromCents != null && effectiveFrom < fromCents ? effectiveFrom : null
  const rawGallery: any[] = Array.isArray(row.gallery) ? row.gallery : []
  const gallery = rawGallery.filter((g): g is string => typeof g === "string")
  const videos = rawGallery
    .filter((g) => g && typeof g === "object" && g.type === "video")
    .map((g) => ({ url: g.url as string, videoId: (g.videoId as string) ?? null }))
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    image: row.image_url,
    gallery,
    videos,
    status: row.status,
    productType: row.product_type,
    categoryId: row.category_id,
    categoryName: row.digital_categories?.name ?? null,
    isFeatured: !!row.is_featured,
    resellable: !!row.resellable,
    ratingAvg: Number(row.rating_avg ?? 0),
    ratingCount: Number(row.rating_count ?? 0),
    tags: Array.isArray(row.tags) ? row.tags : [],
    tiers,
    fromCents,
    fromSaleCents,
  }
}

const PRODUCT_SELECT =
  "*, pricing_tiers(id,name,duration_days,price_cents,sale_price_cents,is_lifetime,sort_order), digital_categories(name,slug)"

export async function getProducts(): Promise<Product[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("status", "active")
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false })
  if (error) {
    console.log("[v0] getProducts error:", error.message)
    return []
  }
  return (data ?? []).map(mapProduct)
}

export async function getSaleProducts(): Promise<Product[]> {
  const all = await getProducts()
  return all
    .filter((p) => p.fromSaleCents != null && p.fromCents != null && p.fromSaleCents < p.fromCents)
    .sort((a, b) => {
      const da = 1 - (a.fromSaleCents! / a.fromCents!)
      const db = 1 - (b.fromSaleCents! / b.fromCents!)
      return db - da
    })
}

export type LicenseKeyProduct = {
  id: string
  name: string
  slug: string
  image: string | null
  categoryName: string | null
  fromCents: number | null
  fromSaleCents: number | null
  keysTotal: number
  keysAvailable: number
  keysActive: number
}

/** Products that use the license-key system, with live key stock. */
export async function getLicenseKeyProducts(): Promise<LicenseKeyProduct[]> {
  const supabase = await createClient()
  const admin = createAdminClient()
  const [productsRes, keysRes] = await Promise.all([
    supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("status", "active")
      .order("is_featured", { ascending: false }),
    admin.from("license_keys").select("product_id, status"),
  ])

  if (productsRes.error) {
    console.log("[v0] getLicenseKeyProducts error:", productsRes.error.message)
    return []
  }

  const agg = new Map<string, { total: number; available: number; active: number }>()
  for (const k of keysRes.data ?? []) {
    if (!k.product_id) continue
    const cur = agg.get(k.product_id) ?? { total: 0, available: 0, active: 0 }
    cur.total += 1
    if (k.status === "available") cur.available += 1
    if (k.status === "active" || k.status === "sold") cur.active += 1
    agg.set(k.product_id, cur)
  }

  return (productsRes.data ?? [])
    .map(mapProduct)
    .filter((p) => agg.has(p.id))
    .map((p) => {
      const a = agg.get(p.id)!
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        image: p.image,
        categoryName: p.categoryName,
        fromCents: p.fromCents,
        fromSaleCents: p.fromSaleCents,
        keysTotal: a.total,
        keysAvailable: a.available,
        keysActive: a.active,
      }
    })
    .sort((a, b) => b.keysActive - a.keysActive)
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.from("products").select(PRODUCT_SELECT).eq("slug", slug).maybeSingle()
  if (error) {
    console.log("[v0] getProductBySlug error:", error.message)
    return null
  }
  return data ? mapProduct(data) : null
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient()
  const { data: cats, error } = await supabase.from("digital_categories").select("id,name,slug").order("name")
  if (error) {
    console.log("[v0] getCategories error:", error.message)
    return []
  }
  // count active products per category
  const { data: prods } = await supabase.from("products").select("category_id").eq("status", "active")
  const counts = new Map<string, number>()
  for (const p of prods ?? []) {
    if (p.category_id) counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1)
  }
  return (cats ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    count: counts.get(c.id) ?? 0,
  }))
}
