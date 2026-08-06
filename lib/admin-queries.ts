import "server-only"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

export type AdminOrder = {
  id: string
  amount_cents: number
  status: string
  payment_method: string | null
  created_at: string
  productName: string | null
  tierName: string | null
}

export type AdminKey = {
  id: string
  key: string
  status: string
  productName: string | null
  expires_at: string | null
  activated_at: string | null
  hwid: string | null
}

export type AdminStats = {
  productCount: number
  orderCount: number
  userCount: number
  keyCount: number
  activeKeys: number
  revenueCents: number
  recentOrders: AdminOrder[]
  recentKeys: AdminKey[]
  topProducts: { name: string; sales: number; revenue: number }[]
  revenueByDay: { d: string; v: number }[]
}

export async function getAdminStats(): Promise<AdminStats> {
  const supabase = await createClient()

  const [{ count: productCount }, { count: userCount }, ordersRes, keysRes] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase
      .from("orders")
      .select("id,amount_cents,status,payment_method,created_at,products(name),pricing_tiers(name)")
      .order("created_at", { ascending: false }),
    supabase
      .from("license_keys")
      .select("id,key,status,expires_at,activated_at,hwid,products(name)")
      .order("created_at", { ascending: false }),
  ])

  const orders = (ordersRes.data ?? []) as any[]
  const keys = (keysRes.data ?? []) as any[]

  const recentOrders: AdminOrder[] = orders.map((o) => ({
    id: o.id,
    amount_cents: o.amount_cents,
    status: o.status,
    payment_method: o.payment_method,
    created_at: o.created_at,
    productName: o.products?.name ?? null,
    tierName: o.pricing_tiers?.name ?? null,
  }))

  const recentKeys: AdminKey[] = keys.map((k) => ({
    id: k.id,
    key: k.key,
    status: k.status,
    productName: k.products?.name ?? null,
    expires_at: k.expires_at,
    activated_at: k.activated_at,
    hwid: k.hwid,
  }))

  const completed = recentOrders.filter((o) => o.status === "completed")
  const revenueCents = completed.reduce((s, o) => s + (o.amount_cents ?? 0), 0)

  // top products by completed-order revenue
  const byProduct = new Map<string, { sales: number; revenue: number }>()
  for (const o of completed) {
    const name = o.productName ?? "Unknown"
    const cur = byProduct.get(name) ?? { sales: 0, revenue: 0 }
    cur.sales += 1
    cur.revenue += o.amount_cents ?? 0
    byProduct.set(name, cur)
  }
  const topProducts = [...byProduct.entries()]
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)

  // revenue for the last 7 calendar days
  const days: { d: string; v: number }[] = []
  const fmt = new Intl.DateTimeFormat("en-US", { weekday: "short" })
  for (let i = 6; i >= 0; i--) {
    const day = new Date()
    day.setHours(0, 0, 0, 0)
    day.setDate(day.getDate() - i)
    const next = new Date(day)
    next.setDate(day.getDate() + 1)
    const v = completed
      .filter((o) => {
        const t = new Date(o.created_at).getTime()
        return t >= day.getTime() && t < next.getTime()
      })
      .reduce((s, o) => s + (o.amount_cents ?? 0), 0)
    days.push({ d: fmt.format(day), v: v / 100 })
  }

  return {
    productCount: productCount ?? 0,
    orderCount: orders.length,
    userCount: userCount ?? 0,
    keyCount: keys.length,
    activeKeys: recentKeys.filter((k) => k.status === "active" || k.status === "sold").length,
    revenueCents,
    recentOrders: recentOrders.slice(0, 8),
    recentKeys: recentKeys.slice(0, 8),
    topProducts,
    revenueByDay: days,
  }
}

// ---------------------------------------------------------------------------
// Detailed admin listings (customers, products, orders, keys)
// Uses the service-role client — pages MUST verify isAdmin before calling.
// ---------------------------------------------------------------------------

type UserInfo = { email: string | null; createdAt: string | null; lastSignIn: string | null }

async function getUserMap(): Promise<Map<string, UserInfo>> {
  const admin = createAdminClient()
  const map = new Map<string, UserInfo>()
  try {
    const { data } = await admin.auth.admin.listUsers({ perPage: 1000 })
    for (const u of data?.users ?? []) {
      map.set(u.id, {
        email: u.email ?? null,
        createdAt: u.created_at ?? null,
        lastSignIn: u.last_sign_in_at ?? null,
      })
    }
  } catch (e: any) {
    console.log("[v0] listUsers error:", e?.message)
  }
  return map
}

export type AdminCustomer = {
  userId: string
  email: string | null
  displayName: string | null
  role: string
  joined: string | null
  lastSignIn: string | null
  orderCount: number
  totalSpentCents: number
  keyCount: number
}

export async function getAdminCustomers(): Promise<AdminCustomer[]> {
  const supabase = createAdminClient()
  const [users, profilesRes, rolesRes, ordersRes, keysRes] = await Promise.all([
    getUserMap(),
    supabase.from("profiles").select("user_id, display_name, created_at"),
    supabase.from("user_roles").select("user_id, role"),
    supabase.from("orders").select("user_id, amount_cents, status"),
    supabase.from("license_keys").select("owner_id"),
  ])

  const profiles = new Map((profilesRes.data ?? []).map((p: any) => [p.user_id, p]))
  const roles = new Map<string, string>()
  for (const r of rolesRes.data ?? []) {
    // prefer the most privileged role
    const rank = (x: string) => (x === "admin" ? 3 : x === "reseller" ? 2 : 1)
    const cur = roles.get(r.user_id)
    if (!cur || rank(r.role) > rank(cur)) roles.set(r.user_id, r.role)
  }

  const orderAgg = new Map<string, { count: number; spent: number }>()
  for (const o of ordersRes.data ?? []) {
    const cur = orderAgg.get(o.user_id) ?? { count: 0, spent: 0 }
    cur.count += 1
    if (o.status === "completed") cur.spent += o.amount_cents ?? 0
    orderAgg.set(o.user_id, cur)
  }

  const keyAgg = new Map<string, number>()
  for (const k of keysRes.data ?? []) {
    if (k.owner_id) keyAgg.set(k.owner_id, (keyAgg.get(k.owner_id) ?? 0) + 1)
  }

  const ids = new Set<string>([...users.keys(), ...profiles.keys()])
  const rows: AdminCustomer[] = [...ids].map((id) => {
    const info = users.get(id)
    const prof: any = profiles.get(id)
    const agg = orderAgg.get(id) ?? { count: 0, spent: 0 }
    return {
      userId: id,
      email: info?.email ?? null,
      displayName: prof?.display_name ?? null,
      role: roles.get(id) ?? "customer",
      joined: info?.createdAt ?? prof?.created_at ?? null,
      lastSignIn: info?.lastSignIn ?? null,
      orderCount: agg.count,
      totalSpentCents: agg.spent,
      keyCount: keyAgg.get(id) ?? 0,
    }
  })
  return rows.sort((a, b) => b.totalSpentCents - a.totalSpentCents)
}

export type AdminProductRow = {
  id: string
  name: string
  slug: string
  status: string
  isFeatured: boolean
  categoryName: string | null
  priceFromCents: number | null
  tierCount: number
  sales: number
  revenueCents: number
  keysTotal: number
  keysAvailable: number
  onSale: boolean
  salePct: number
}

export async function getAdminProducts(): Promise<AdminProductRow[]> {
  const supabase = createAdminClient()
  const [prodRes, ordersRes, keysRes] = await Promise.all([
    supabase
      .from("products")
      .select("id,name,slug,status,is_featured,digital_categories(name),pricing_tiers(price_cents,sale_price_cents)")
      .order("created_at", { ascending: false }),
    supabase.from("orders").select("product_id, amount_cents, status"),
    supabase.from("license_keys").select("product_id, status"),
  ])

  const salesAgg = new Map<string, { sales: number; revenue: number }>()
  for (const o of ordersRes.data ?? []) {
    if (!o.product_id) continue
    const cur = salesAgg.get(o.product_id) ?? { sales: 0, revenue: 0 }
    if (o.status === "completed") {
      cur.sales += 1
      cur.revenue += o.amount_cents ?? 0
    }
    salesAgg.set(o.product_id, cur)
  }

  const keyAgg = new Map<string, { total: number; available: number }>()
  for (const k of keysRes.data ?? []) {
    if (!k.product_id) continue
    const cur = keyAgg.get(k.product_id) ?? { total: 0, available: 0 }
    cur.total += 1
    if (k.status === "available") cur.available += 1
    keyAgg.set(k.product_id, cur)
  }

  return (prodRes.data ?? []).map((p: any) => {
    const tiers = Array.isArray(p.pricing_tiers) ? p.pricing_tiers : []
    const prices = tiers.map((t: any) => t.sale_price_cents ?? t.price_cents)
    const cat = Array.isArray(p.digital_categories) ? p.digital_categories[0] : p.digital_categories
    const s = salesAgg.get(p.id) ?? { sales: 0, revenue: 0 }
    const k = keyAgg.get(p.id) ?? { total: 0, available: 0 }
    // sale detection: any tier with a valid sale_price below its price
    const saleTiers = tiers.filter((t: any) => t.sale_price_cents != null && t.sale_price_cents < t.price_cents)
    const salePct = saleTiers.length
      ? Math.round(Math.max(...saleTiers.map((t: any) => 1 - t.sale_price_cents / t.price_cents)) * 100)
      : 0
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      status: p.status,
      isFeatured: !!p.is_featured,
      categoryName: cat?.name ?? null,
      priceFromCents: prices.length ? Math.min(...prices) : null,
      tierCount: tiers.length,
      sales: s.sales,
      revenueCents: s.revenue,
      keysTotal: k.total,
      keysAvailable: k.available,
      onSale: saleTiers.length > 0,
      salePct,
    }
  })
}

export type AdminOrderRow = {
  id: string
  createdAt: string
  amountCents: number
  status: string
  paymentMethod: string | null
  productName: string | null
  tierName: string | null
  customerEmail: string | null
  stripeSessionId: string | null
}

export async function getAdminOrders(): Promise<AdminOrderRow[]> {
  const supabase = createAdminClient()
  const [users, ordersRes] = await Promise.all([
    getUserMap(),
    supabase
      .from("orders")
      .select("id,user_id,amount_cents,status,payment_method,created_at,stripe_session_id,products(name),pricing_tiers(name)")
      .order("created_at", { ascending: false }),
  ])
  return (ordersRes.data ?? []).map((o: any) => {
    const product = Array.isArray(o.products) ? o.products[0] : o.products
    const tier = Array.isArray(o.pricing_tiers) ? o.pricing_tiers[0] : o.pricing_tiers
    return {
      id: o.id,
      createdAt: o.created_at,
      amountCents: o.amount_cents,
      status: o.status,
      paymentMethod: o.payment_method,
      productName: product?.name ?? null,
      tierName: tier?.name ?? null,
      customerEmail: users.get(o.user_id)?.email ?? null,
      stripeSessionId: o.stripe_session_id ?? null,
    }
  })
}

export type AdminKeyRow = {
  id: string
  key: string
  status: string
  productName: string | null
  tierName: string | null
  ownerEmail: string | null
  hwid: string | null
  activatedAt: string | null
  expiresAt: string | null
  createdAt: string
}

export async function getAdminKeys(): Promise<AdminKeyRow[]> {
  const supabase = createAdminClient()
  const [users, keysRes] = await Promise.all([
    getUserMap(),
    supabase
      .from("license_keys")
      .select("id,key,status,owner_id,hwid,activated_at,expires_at,created_at,products(name),pricing_tiers(name)")
      .order("created_at", { ascending: false }),
  ])
  return (keysRes.data ?? []).map((k: any) => {
    const product = Array.isArray(k.products) ? k.products[0] : k.products
    const tier = Array.isArray(k.pricing_tiers) ? k.pricing_tiers[0] : k.pricing_tiers
    return {
      id: k.id,
      key: k.key,
      status: k.status,
      productName: product?.name ?? null,
      tierName: tier?.name ?? null,
      ownerEmail: k.owner_id ? (users.get(k.owner_id)?.email ?? null) : null,
      hwid: k.hwid,
      activatedAt: k.activated_at,
      expiresAt: k.expires_at,
      createdAt: k.created_at,
    }
  })
}

// ---------------------------------------------------------------------------
// Single product for the editor
// ---------------------------------------------------------------------------

export type AdminTier = {
  id: string
  name: string
  priceCents: number
  salePriceCents: number | null
  durationDays: number | null
  isLifetime: boolean
  sortOrder: number
  keysTotal: number
  keysAvailable: number
}

export type AdminProductDetail = {
  id: string
  name: string
  slug: string
  description: string | null
  categoryId: string | null
  productType: "digital" | "digital_file" | "license_key"
  imageUrl: string | null
  status: string
  isFeatured: boolean
  resellable: boolean
  keyPrefix: string | null
  keyLength: number
  hwidResetCooldownDays: number
  digitalFileName: string | null
  digitalFilePath: string | null
  tiers: AdminTier[]
}

export async function getAdminProduct(id: string): Promise<AdminProductDetail | null> {
  const supabase = createAdminClient()
  const [prodRes, keysRes] = await Promise.all([
    supabase
      .from("products")
      .select("*, pricing_tiers(id,name,price_cents,sale_price_cents,duration_days,is_lifetime,sort_order)")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("license_keys").select("tier_id, status").eq("product_id", id),
  ])
  if (prodRes.error || !prodRes.data) return null
  const p: any = prodRes.data

  const keyAgg = new Map<string, { total: number; available: number }>()
  for (const k of keysRes.data ?? []) {
    if (!k.tier_id) continue
    const cur = keyAgg.get(k.tier_id) ?? { total: 0, available: 0 }
    cur.total += 1
    if (k.status === "available") cur.available += 1
    keyAgg.set(k.tier_id, cur)
  }

  const tiers: AdminTier[] = (Array.isArray(p.pricing_tiers) ? p.pricing_tiers : [])
    .map((t: any) => {
      const agg = keyAgg.get(t.id) ?? { total: 0, available: 0 }
      return {
        id: t.id,
        name: t.name,
        priceCents: t.price_cents,
        salePriceCents: t.sale_price_cents,
        durationDays: t.duration_days,
        isLifetime: !!t.is_lifetime,
        sortOrder: t.sort_order ?? 0,
        keysTotal: agg.total,
        keysAvailable: agg.available,
      }
    })
    .sort((a: AdminTier, b: AdminTier) => a.sortOrder - b.sortOrder)

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    categoryId: p.category_id,
    productType: p.product_type,
    imageUrl: p.image_url,
    status: p.status,
    isFeatured: !!p.is_featured,
    resellable: !!p.resellable,
    keyPrefix: p.key_prefix,
    keyLength: p.key_length ?? 20,
    hwidResetCooldownDays: p.hwid_reset_cooldown_days ?? 7,
    digitalFileName: p.digital_file_name,
    digitalFilePath: p.digital_file_path,
    tiers,
  }
}

export type AdminCategory = { id: string; name: string }

export async function getAdminCategories(): Promise<AdminCategory[]> {
  const supabase = createAdminClient()
  const { data } = await supabase.from("digital_categories").select("id, name").order("name", { ascending: true })
  return (data ?? []).map((c: any) => ({ id: c.id, name: c.name }))
}
