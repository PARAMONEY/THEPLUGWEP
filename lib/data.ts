// ---- Real data types (mapped from the live Supabase schema) ----

export type PricingTier = {
  id: string
  name: string
  duration_days: number | null
  price_cents: number
  sale_price_cents: number | null
  is_lifetime: boolean
  sort_order: number
}

export type Product = {
  id: string
  name: string
  slug: string
  description: string | null
  image: string | null
  gallery: string[]
  videos: { url: string; videoId: string | null }[]
  status: string
  productType: string
  categoryId: string | null
  categoryName: string | null
  isFeatured: boolean
  resellable: boolean
  ratingAvg: number
  ratingCount: number
  tags: string[]
  tiers: PricingTier[]
  // convenience: lowest current price in cents
  fromCents: number | null
  fromSaleCents: number | null
}

export type Category = {
  id: string
  name: string
  slug: string | null
  count: number
}

export const perks = [
  { title: "High Quality", desc: "Hand-crafted, battle-tested resources." },
  { title: "Optimized", desc: "Sub-millisecond performance, always." },
  { title: "Unique", desc: "Designs you won't find anywhere else." },
  { title: "Trusted", desc: "Thousands of servers plugged in." },
]

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""

/** Resolve a product-images bucket path/filename to a public URL. */
export function imageUrl(path: string | null | undefined): string | null {
  if (!path || typeof path !== "string") return null
  if (path.startsWith("http")) return path
  return `${SUPABASE_URL}/storage/v1/object/public/product-images/${path}`
}

export function money(n: number) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function centsToMoney(cents: number | null | undefined) {
  if (cents == null) return "—"
  return money(cents / 100)
}

/** % discount between an original and sale price. Returns 0 when there's no valid sale. */
export function discountPct(original: number | null | undefined, sale: number | null | undefined): number {
  if (original == null || sale == null || original <= 0 || sale >= original) return 0
  return Math.round((1 - sale / original) * 100)
}

/** True when the product has any active discount. */
export function isOnSale(p: Pick<Product, "fromCents" | "fromSaleCents">): boolean {
  return p.fromSaleCents != null && p.fromCents != null && p.fromSaleCents < p.fromCents
}
