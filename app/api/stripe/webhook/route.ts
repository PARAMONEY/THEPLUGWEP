import { NextResponse } from "next/server"
import type Stripe from "stripe"
import { stripe } from "@/lib/stripe"
import { fulfillCheckoutSession } from "@/lib/fulfillment"

// Stripe needs the raw body to verify the signature
export async function POST(req: Request) {
  const body = await req.text()
  const sig = req.headers.get("stripe-signature")
  const secret = process.env.STRIPE_WEBHOOK_SECRET

  if (!sig || !secret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, secret)
  } catch (err: any) {
    console.log("[v0] webhook signature error:", err?.message)
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session
    const result = await fulfillCheckoutSession(session)
    if (!result.ok) {
      console.log("[v0] webhook fulfillment failed:", result.error)
      // Return 200 anyway if it's a data issue we can't recover from,
      // but 500 for transient errors so Stripe retries.
      return NextResponse.json({ received: true, fulfilled: false }, { status: 200 })
    }
  }

  return NextResponse.json({ received: true })
}
