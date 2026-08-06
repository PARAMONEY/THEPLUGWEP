"use server"

import { randomBytes } from "crypto"
import { revalidatePath } from "next/cache"
import { getAuthContext } from "@/lib/auth"
import { createAdminClient } from "@/lib/supabase/admin"

type Result = { ok: true; message?: string; id?: string } | { ok: false; error: string }

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
}

function newApiKey() {
  return randomBytes(24).toString("hex")
}

const DEFAULT_DURATIONS = [
  { name: "1 Day", duration_days: 1, is_lifetime: false, sort_order: 10 },
  { name: "1 Week", duration_days: 7, is_lifetime: false, sort_order: 20 },
  { name: "1 Month", duration_days: 30, is_lifetime: false, sort_order: 30 },
  { name: "3 Months", duration_days: 90, is_lifetime: false, sort_order: 40 },
  { name: "6 Months", duration_days: 180, is_lifetime: false, sort_order: 50 },
  { name: "1 Year", duration_days: 365, is_lifetime: false, sort_order: 60 },
  { name: "Lifetime", duration_days: null, is_lifetime: true, sort_order: 70 },
]

export async function createKeyAuthApp(input: {
  name: string
  slug?: string
  description?: string
  version?: string
  hwidLock?: boolean
  sessionTtlSeconds?: number
  maxSessions?: number
}): Promise<Result> {
  const { user, isAdmin } = await getAuthContext()
  if (!user || !isAdmin) return { ok: false, error: "Not authorized." }

  const name = input.name?.trim()
  if (!name) return { ok: false, error: "Name is required." }
  const slug = slugify(input.slug || name)
  if (!slug) return { ok: false, error: "Could not derive a valid slug." }

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("keyauth_applications")
    .insert({
      owner_id: user.id,
      name,
      slug,
      description: input.description?.trim() || null,
      version: input.version?.trim() || "1.0.0",
      api_key: newApiKey(),
      status: "active",
      hwid_lock_enabled: input.hwidLock ?? true,
      session_ttl_seconds: input.sessionTtlSeconds ?? 3600,
      max_sessions_per_key: input.maxSessions ?? 1,
    })
    .select("id")
    .single()

  if (error) {
    return { ok: false, error: error.message.includes("duplicate") ? "That slug is already taken." : error.message }
  }

  // Seed default duration tiers so keys can be generated right away.
  await supabase
    .from("keyauth_app_durations")
    .insert(DEFAULT_DURATIONS.map((d) => ({ ...d, application_id: data.id, enabled: true })))

  revalidatePath("/admin/plugkey")
  return { ok: true, id: data.id, message: `Created "${name}".` }
}

export async function updateKeyAuthApp(
  id: string,
  patch: {
    status?: "active" | "maintenance" | "disabled"
    version?: string
    description?: string | null
    hwidLock?: boolean
    sessionTtlSeconds?: number
    maxSessions?: number
    maxFailedAttempts?: number
    lockoutMinutes?: number
  },
): Promise<Result> {
  const { isAdmin } = await getAuthContext()
  if (!isAdmin) return { ok: false, error: "Not authorized." }

  const dbPatch: Record<string, unknown> = {}
  if (patch.status) dbPatch.status = patch.status
  if (patch.version !== undefined) dbPatch.version = patch.version.trim() || "1.0.0"
  if (patch.description !== undefined) dbPatch.description = patch.description?.trim() || null
  if (patch.hwidLock !== undefined) dbPatch.hwid_lock_enabled = patch.hwidLock
  if (patch.sessionTtlSeconds !== undefined) dbPatch.session_ttl_seconds = Math.max(60, patch.sessionTtlSeconds)
  if (patch.maxSessions !== undefined) dbPatch.max_sessions_per_key = Math.max(1, patch.maxSessions)
  if (patch.maxFailedAttempts !== undefined) dbPatch.max_failed_attempts = Math.max(1, patch.maxFailedAttempts)
  if (patch.lockoutMinutes !== undefined) dbPatch.lockout_minutes = Math.max(1, patch.lockoutMinutes)
  dbPatch.updated_at = new Date().toISOString()

  const supabase = createAdminClient()
  const { error } = await supabase.from("keyauth_applications").update(dbPatch).eq("id", id)
  if (error) return { ok: false, error: error.message }
  revalidatePath("/admin/plugkey")
  return { ok: true, message: "Application updated." }
}

export async function regenerateKeyAuthApiKey(id: string): Promise<Result> {
  const { isAdmin } = await getAuthContext()
  if (!isAdmin) return { ok: false, error: "Not authorized." }
  const supabase = createAdminClient()
  const { error } = await supabase
    .from("keyauth_applications")
    .update({ api_key: newApiKey(), updated_at: new Date().toISOString() })
    .eq("id", id)
  if (error) return { ok: false, error: error.message }
  revalidatePath("/admin/plugkey")
  return { ok: true, message: "API key regenerated. Update your client immediately." }
}

const KEY_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
function seg(len = 5) {
  const bytes = randomBytes(len)
  let s = ""
  for (let i = 0; i < len; i++) s += KEY_CHARS[bytes[i] % KEY_CHARS.length]
  return s
}

// Generate license keys bound to a ThePlugKey application. Optionally attach
// them to a product + tier so they also stock that product's inventory.
export async function generateKeyAuthKeys(input: {
  appId: string
  count?: number
  prefix?: string
  durationDays?: number | null
  productId?: string | null
  tierId?: string | null
}): Promise<{ ok: true; message: string; keys: string[] } | { ok: false; error: string }> {
  const { isAdmin } = await getAuthContext()
  if (!isAdmin) return { ok: false, error: "Not authorized." }
  if (!input.appId) return { ok: false, error: "Missing application." }

  const supabase = createAdminClient()

  // Confirm the app exists and grab its slug for a nicer default prefix.
  const { data: app } = await supabase
    .from("keyauth_applications")
    .select("slug")
    .eq("id", input.appId)
    .maybeSingle()
  if (!app) return { ok: false, error: "Application not found." }

  // Every license key must belong to a product (schema NOT NULL), so a product
  // and one of its plans are required. The app binding is layered on top.
  if (!input.productId) return { ok: false, error: "Choose a product to stock these keys into." }
  if (!input.tierId) return { ok: false, error: "Pick a plan for these keys." }

  const n = Math.max(1, Math.min(500, Math.floor(input.count ?? 1)))
  const prefix = (input.prefix?.trim() || app.slug || "THEPLUG")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 12) || "THEPLUG"

  const expiresAt =
    input.durationDays && input.durationDays > 0
      ? new Date(Date.now() + input.durationDays * 86400_000).toISOString()
      : null

  const keys = Array.from({ length: n }, () => `${prefix}-${seg()}-${seg()}-${seg()}-${seg()}`)
  const rows = keys.map((key) => ({
    key,
    application_id: input.appId,
    product_id: input.productId,
    tier_id: input.tierId,
    status: "available",
    expires_at: expiresAt,
  }))

  const { error } = await supabase.from("license_keys").insert(rows)
  if (error) {
    return {
      ok: false,
      error: error.message.includes("duplicate") ? "Key collision, please try again." : error.message,
    }
  }

  revalidatePath("/admin/plugkey")
  revalidatePath("/admin/keys")
  revalidatePath(`/admin/products/${input.productId}`)
  return {
    ok: true,
    message: `Generated ${n} key${n === 1 ? "" : "s"} and stocked the product.`,
    keys,
  }
}

export async function deleteKeyAuthApp(id: string): Promise<Result> {
  const { isAdmin } = await getAuthContext()
  if (!isAdmin) return { ok: false, error: "Not authorized." }
  const supabase = createAdminClient()
  // unbind any license keys first so we don't orphan FKs
  await supabase.from("license_keys").update({ application_id: null }).eq("application_id", id)
  const { error } = await supabase.from("keyauth_applications").delete().eq("id", id)
  if (error) return { ok: false, error: error.message }
  revalidatePath("/admin/plugkey")
  return { ok: true, message: "Application deleted." }
}
