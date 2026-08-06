"use server"

import { headers } from "next/headers"
import { stripe } from "@/lib/stripe"
import { createClient } from "@/lib/supabase/server"

export type CheckoutStart = { ok: true; clientSecret: string } | { ok: false; error: string; needsAuth?: boolean }

/**
 * Creates an embedded Stripe Checkout Session for a product + pricing tier.
 * Price is looked up server-side from pricing_tiers — the client cannot set it.
 */
export async function startCheckoutSession(productId: string, tierId: string): Promise<CheckoutStart> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: "Please sign in to purchase.", needsAuth: true }

  if (!process.env.STRIPE_SECRET_KEY) {
    return { ok: false, error: "Payments aren't configured yet. Claim the Stripe sandbox in the Connect panel to enable checkout." }
  }

  // Server-side price + product resolution (source of truth)
  const { data: tier, error: tierErr } = await supabase
    .from("pricing_tiers")
    .select("id, name, price_cents, sale_price_cents, product_id, products(name, status)")
    .eq("id", tierId)
    .eq("product_id", productId)
    .maybeSingle()

  if (tierErr || !tier) return { ok: false, error: "That plan is unavailable." }
  const product = Array.isArray(tier.products) ? tier.products[0] : tier.products
  if (!product || product.status !== "active") return { ok: false, error: "This product is not available." }

  const unitAmount = tier.sale_price_cents ?? tier.price_cents
  if (!unitAmount || unitAmount < 50) return { ok: false, error: "Invalid price." }

  const origin = (await headers()).get("origin") ?? ""

  try {
    const session = await stripe.checkout.sessions.create(
      {
        ui_mode: "embedded_page",
        mode: "payment",
        return_url: `${origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
        client_reference_id: user.id,
        customer_email: user.email ?? undefined,
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: { name: `${product.name} — ${tier.name}` },
              unit_amount: unitAmount,
            },
            quantity: 1,
          },
        ],
        metadata: {
          product_id: productId,
          tier_id: tierId,
          tier_name: tier.name,
          user_id: user.id,
        },
      },
      { idempotencyKey: `${user.id}:${tierId}:${Math.floor(Date.now() / 60000)}` },
    )
    if (!session.client_secret) return { ok: false, error: "Could not start checkout." }
    return { ok: true, clientSecret: session.client_secret }
  } catch (e: any) {
    console.log("[v0] startCheckoutSession error:", e?.message)
    return { ok: false, error: "Could not start checkout. Try again." }
  }
}
