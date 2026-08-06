"use server"

import { createAdminClient } from "@/lib/supabase/admin"

export type KeyCheckResult =
  | { ok: true; status: string; productName: string | null; tierName: string | null; expiresAt: string | null; activated: boolean }
  | { ok: false; error: string }

/**
 * Public license-key checker. Uses the service-role client (RLS bypassed) but
 * only returns non-sensitive status info — never the owner, HWID, or IP.
 */
export async function checkLicenseKey(raw: string): Promise<KeyCheckResult> {
  const key = raw.trim().toUpperCase()
  if (!key || key.length < 8) return { ok: false, error: "Enter a valid license key." }

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("license_keys")
    .select("status, expires_at, activated_at, products(name), pricing_tiers(name)")
    .eq("key", key)
    .maybeSingle()

  if (error) {
    console.log("[v0] checkLicenseKey error:", error.message)
    return { ok: false, error: "Something went wrong. Try again." }
  }
  if (!data) return { ok: false, error: "Key not found." }

  const product = Array.isArray(data.products) ? data.products[0] : data.products
  const tier = Array.isArray(data.pricing_tiers) ? data.pricing_tiers[0] : data.pricing_tiers

  return {
    ok: true,
    status: data.status,
    productName: product?.name ?? null,
    tierName: tier?.name ?? null,
    expiresAt: data.expires_at,
    activated: !!data.activated_at,
  }
}
