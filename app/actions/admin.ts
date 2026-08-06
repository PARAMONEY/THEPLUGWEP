"use server"

import { revalidatePath } from "next/cache"
import { getAuthContext } from "@/lib/auth"
import { createAdminClient } from "@/lib/supabase/admin"

const KEY_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
function segment(len = 5) {
  let s = ""
  for (let i = 0; i < len; i++) s += KEY_CHARS[Math.floor(Math.random() * KEY_CHARS.length)]
  return s
}
function generateKey() {
  return `THEPLUG-${segment()}-${segment()}-${segment()}-${segment()}`
}

type ActionResult = { ok: true; message: string } | { ok: false; error: string }

export async function revokeKey(keyId: string): Promise<ActionResult> {
  const { isAdmin } = await getAuthContext()
  if (!isAdmin) return { ok: false, error: "Not authorized." }

  const supabase = createAdminClient()
  const { error } = await supabase
    .from("license_keys")
    .update({ status: "revoked", revoked_at: new Date().toISOString(), revoke_reason: "Revoked by admin" })
    .eq("id", keyId)
  if (error) return { ok: false, error: error.message }
  revalidatePath("/admin/keys")
  return { ok: true, message: "Key revoked." }
}

export async function resetKeyHwid(keyId: string): Promise<ActionResult> {
  const { isAdmin } = await getAuthContext()
  if (!isAdmin) return { ok: false, error: "Not authorized." }

  const supabase = createAdminClient()
  const { error } = await supabase
    .from("license_keys")
    .update({ hwid: null, last_hwid_reset_at: new Date().toISOString() })
    .eq("id", keyId)
  if (error) return { ok: false, error: error.message }
  revalidatePath("/admin/keys")
  return { ok: true, message: "HWID reset." }
}

export async function setProductSale(productId: string, pct: number): Promise<ActionResult> {
  const { isAdmin } = await getAuthContext()
  if (!isAdmin) return { ok: false, error: "Not authorized." }
  const p = Math.round(pct)
  if (!p || p < 1 || p > 90) return { ok: false, error: "Discount must be between 1% and 90%." }

  const supabase = createAdminClient()
  const { data: tiers, error: fetchErr } = await supabase
    .from("pricing_tiers")
    .select("id, price_cents")
    .eq("product_id", productId)
  if (fetchErr) return { ok: false, error: fetchErr.message }
  if (!tiers?.length) return { ok: false, error: "This product has no pricing plans." }

  for (const t of tiers) {
    const sale = Math.max(1, Math.round(t.price_cents * (1 - p / 100)))
    const { error } = await supabase.from("pricing_tiers").update({ sale_price_cents: sale }).eq("id", t.id)
    if (error) return { ok: false, error: error.message }
  }
  revalidatePath("/admin/products")
  revalidatePath("/")
  return { ok: true, message: `${p}% sale applied to ${tiers.length} plan${tiers.length > 1 ? "s" : ""}.` }
}

export async function clearProductSale(productId: string): Promise<ActionResult> {
  const { isAdmin } = await getAuthContext()
  if (!isAdmin) return { ok: false, error: "Not authorized." }

  const supabase = createAdminClient()
  const { error } = await supabase
    .from("pricing_tiers")
    .update({ sale_price_cents: null })
    .eq("product_id", productId)
  if (error) return { ok: false, error: error.message }
  revalidatePath("/admin/products")
  revalidatePath("/")
  return { ok: true, message: "Sale cleared." }
}

export async function generateKeys(productId: string, tierId: string, count: number): Promise<ActionResult> {
  const { isAdmin } = await getAuthContext()
  if (!isAdmin) return { ok: false, error: "Not authorized." }
  const n = Math.max(1, Math.min(50, Math.floor(count)))
  if (!productId || !tierId) return { ok: false, error: "Pick a product and plan." }

  const supabase = createAdminClient()
  const rows = Array.from({ length: n }, () => ({
    key: generateKey(),
    product_id: productId,
    tier_id: tierId,
    status: "available",
  }))
  const { error } = await supabase.from("license_keys").insert(rows)
  if (error) return { ok: false, error: error.message }
  revalidatePath("/admin/keys")
  return { ok: true, message: `Generated ${n} key${n > 1 ? "s" : ""}.` }
}
