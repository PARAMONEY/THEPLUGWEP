import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"

export type KeyAuthApp = {
  id: string
  name: string
  slug: string
  description: string | null
  version: string
  apiKey: string
  status: "active" | "maintenance" | "disabled"
  hwidLock: boolean
  sessionTtlSeconds: number
  maxSessions: number
  maxFailedAttempts: number
  lockoutMinutes: number
  createdAt: string
  // derived
  activations24h: number
  successRate: number
  keysBound: number
  durationCount: number
}

export type KeyAuthOverview = {
  appCount: number
  activations24h: number
  successRate: number
  activeSessions: number
  totalBans: number
}

export type KeyAuthActivation = {
  id: string
  action: string
  reason: string | null
  success: boolean
  hwid: string | null
  ip: string | null
  keyText: string | null
  userAgent: string | null
  createdAt: string
}

export type KeyAuthDuration = {
  id: string
  name: string
  durationDays: number | null
  isLifetime: boolean
  enabled: boolean
  sortOrder: number
}

export async function getKeyAuthOverview(): Promise<KeyAuthOverview> {
  const supabase = createAdminClient()
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const [appsRes, actsRes, sessionsRes, bansRes] = await Promise.all([
    supabase.from("keyauth_applications").select("id", { count: "exact", head: true }),
    supabase.from("keyauth_activations").select("success").gte("created_at", since),
    supabase.from("keyauth_sessions").select("id").gte("expires_at", new Date().toISOString()),
    supabase.from("keyauth_bans").select("id", { count: "exact", head: true }),
  ])
  const acts = actsRes.data ?? []
  const success = acts.filter((a: any) => a.success).length
  return {
    appCount: appsRes.count ?? 0,
    activations24h: acts.length,
    successRate: acts.length ? Math.round((success / acts.length) * 100) : 100,
    activeSessions: (sessionsRes.data ?? []).length,
    totalBans: bansRes.count ?? 0,
  }
}

export async function getKeyAuthApps(): Promise<KeyAuthApp[]> {
  const supabase = createAdminClient()
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const [appsRes, actsRes, keysRes, durationsRes] = await Promise.all([
    supabase.from("keyauth_applications").select("*").order("created_at", { ascending: false }),
    supabase.from("keyauth_activations").select("application_id, success").gte("created_at", since),
    supabase.from("license_keys").select("application_id"),
    supabase.from("keyauth_app_durations").select("application_id, enabled"),
  ])

  const actAgg = new Map<string, { total: number; success: number }>()
  for (const a of actsRes.data ?? []) {
    if (!a.application_id) continue
    const cur = actAgg.get(a.application_id) ?? { total: 0, success: 0 }
    cur.total += 1
    if (a.success) cur.success += 1
    actAgg.set(a.application_id, cur)
  }
  const keyAgg = new Map<string, number>()
  for (const k of keysRes.data ?? []) {
    if (!k.application_id) continue
    keyAgg.set(k.application_id, (keyAgg.get(k.application_id) ?? 0) + 1)
  }
  const durAgg = new Map<string, number>()
  for (const d of durationsRes.data ?? []) {
    if (!d.application_id || !d.enabled) continue
    durAgg.set(d.application_id, (durAgg.get(d.application_id) ?? 0) + 1)
  }

  return (appsRes.data ?? []).map((a: any) => {
    const act = actAgg.get(a.id) ?? { total: 0, success: 0 }
    return {
      id: a.id,
      name: a.name,
      slug: a.slug,
      description: a.description,
      version: a.version,
      apiKey: a.api_key,
      status: a.status,
      hwidLock: !!a.hwid_lock_enabled,
      sessionTtlSeconds: a.session_ttl_seconds,
      maxSessions: a.max_sessions_per_key,
      maxFailedAttempts: a.max_failed_attempts ?? 10,
      lockoutMinutes: a.lockout_minutes ?? 15,
      createdAt: a.created_at,
      activations24h: act.total,
      successRate: act.total ? Math.round((act.success / act.total) * 100) : 100,
      keysBound: keyAgg.get(a.id) ?? 0,
      durationCount: durAgg.get(a.id) ?? 0,
    }
  })
}

export type StockableProduct = {
  id: string
  name: string
  productType: string
  tiers: { id: string; name: string }[]
}

// Products (with their pricing plans) that keys can be stocked into.
export async function getStockableProducts(): Promise<StockableProduct[]> {
  const supabase = createAdminClient()
  const { data } = await supabase
    .from("products")
    .select("id, name, product_type, pricing_tiers(id, name, sort_order)")
    .order("name", { ascending: true })
  return (data ?? []).map((p: any) => ({
    id: p.id,
    name: p.name,
    productType: p.product_type,
    tiers: (Array.isArray(p.pricing_tiers) ? p.pricing_tiers : [])
      .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((t: any) => ({ id: t.id, name: t.name })),
  }))
}

export async function getKeyAuthAppActivations(appId: string, limit = 20): Promise<KeyAuthActivation[]> {
  const supabase = createAdminClient()
  const { data } = await supabase
    .from("keyauth_activations")
    .select("id, action, reason, success, hwid, ip, key_text, user_agent, created_at")
    .eq("application_id", appId)
    .order("created_at", { ascending: false })
    .limit(limit)
  return (data ?? []).map((a: any) => ({
    id: a.id,
    action: a.action,
    reason: a.reason,
    success: a.success,
    hwid: a.hwid,
    ip: a.ip,
    keyText: a.key_text,
    userAgent: a.user_agent,
    createdAt: a.created_at,
  }))
}

export async function getKeyAuthAppDurations(appId: string): Promise<KeyAuthDuration[]> {
  const supabase = createAdminClient()
  const { data } = await supabase
    .from("keyauth_app_durations")
    .select("id, name, duration_days, is_lifetime, enabled, sort_order")
    .eq("application_id", appId)
    .order("sort_order", { ascending: true })
  return (data ?? []).map((d: any) => ({
    id: d.id,
    name: d.name,
    durationDays: d.duration_days,
    isLifetime: !!d.is_lifetime,
    enabled: !!d.enabled,
    sortOrder: d.sort_order,
  }))
}
