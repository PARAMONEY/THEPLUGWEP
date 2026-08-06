import "server-only"

import type Stripe from "stripe"
import { createAdminClient } from "@/lib/supabase/admin"

const KEY_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789" // no ambiguous chars

function segment(len = 5) {
  let s = ""
  for (let i = 0; i < len; i++) s += KEY_CHARS[Math.floor(Math.random() * KEY_CHARS.length)]
  return s
}

function generateKey() {
  return `THEPLUG-${segment()}-${segment()}-${segment()}-${segment()}`
}

export type FulfillResult =
  | { ok: true; licenseKey: string; alreadyFulfilled: boolean }
  | { ok: false; error: string }

/**
 * Idempotently fulfill a paid Stripe Checkout Session:
 * - creates/claims a license key for the buyer
 * - writes an order row keyed by the stripe session id
 * Safe to call multiple times (return page + webhook) — second call is a no-op.
 */
export async function fulfillCheckoutSession(session: Stripe.Checkout.Session): Promise<FulfillResult> {
  if (session.payment_status !== "paid") return { ok: false, error: "Payment not completed." }

  const meta = session.metadata ?? {}
  const productId = meta.product_id
  const tierId = meta.tier_id
  const userId = meta.user_id
  if (!productId || !tierId || !userId) return { ok: false, error: "Missing purchase metadata." }

  const supabase = createAdminClient()

  // Idempotency: has this session already been fulfilled?
  const { data: existing } = await supabase
    .from("orders")
    .select("id, key_id, license_keys(key)")
    .eq("stripe_session_id", session.id)
    .maybeSingle()
  if (existing?.key_id) {
    const lk = Array.isArray(existing.license_keys) ? existing.license_keys[0] : existing.license_keys
    return { ok: true, licenseKey: lk?.key ?? "", alreadyFulfilled: true }
  }

  // Resolve tier for duration + price
  const { data: tier } = await supabase
    .from("pricing_tiers")
    .select("duration_days, price_cents, sale_price_cents")
    .eq("id", tierId)
    .maybeSingle()

  const expiresAt =
    tier?.duration_days != null
      ? new Date(Date.now() + tier.duration_days * 24 * 60 * 60 * 1000).toISOString()
      : null

  // Try to claim an available pre-generated key first
  let keyId: string | null = null
  let keyValue = ""
  const { data: pool } = await supabase
    .from("license_keys")
    .select("id, key")
    .eq("product_id", productId)
    .eq("tier_id", tierId)
    .eq("status", "available")
    .limit(1)
    .maybeSingle()

  if (pool) {
    const { data: claimed } = await supabase
      .from("license_keys")
      .update({ status: "sold", owner_id: userId, expires_at: expiresAt })
      .eq("id", pool.id)
      .eq("status", "available") // guard against races
      .select("id, key")
      .maybeSingle()
    if (claimed) {
      keyId = claimed.id
      keyValue = claimed.key
    }
  }

  // Otherwise mint a fresh key
  if (!keyId) {
    keyValue = generateKey()
    const { data: minted, error: mintErr } = await supabase
      .from("license_keys")
      .insert({
        key: keyValue,
        product_id: productId,
        tier_id: tierId,
        status: "sold",
        owner_id: userId,
        expires_at: expiresAt,
      })
      .select("id, key")
      .single()
    if (mintErr || !minted) {
      console.log("[v0] fulfillment mint error:", mintErr?.message)
      return { ok: false, error: "Could not issue license key." }
    }
    keyId = minted.id
    keyValue = minted.key
  }

  // Record the order
  const { error: orderErr } = await supabase.from("orders").insert({
    user_id: userId,
    product_id: productId,
    tier_id: tierId,
    key_id: keyId,
    amount_cents: session.amount_total ?? tier?.sale_price_cents ?? tier?.price_cents ?? 0,
    payment_method: "stripe",
    status: "completed",
    stripe_session_id: session.id,
    stripe_payment_intent_id:
      typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null),
  })
  if (orderErr) {
    console.log("[v0] fulfillment order insert error:", orderErr.message)
  }

  return { ok: true, licenseKey: keyValue, alreadyFulfilled: false }
}
