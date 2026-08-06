"use client"

import { useCallback, useState } from "react"
import { useRouter } from "next/navigation"
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js"
import { loadStripe } from "@stripe/stripe-js"
import { AlertCircle, Loader2 } from "lucide-react"
import { startCheckoutSession } from "@/app/actions/checkout"

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
const stripePromise = publishableKey ? loadStripe(publishableKey) : null

export function CheckoutEmbed({ productId, tierId }: { productId: string; tierId: string }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(
    stripePromise ? null : "Payments aren't configured yet. Claim the Stripe sandbox in the Connect panel to enable checkout.",
  )

  const fetchClientSecret = useCallback(async () => {
    const res = await startCheckoutSession(productId, tierId)
    if (!res.ok) {
      if (res.needsAuth) {
        router.push("/auth/login?redirect=/")
      }
      setError(res.error)
      throw new Error(res.error)
    }
    return res.clientSecret
  }, [productId, tierId, router])

  if (error) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-5 text-sm">
        <AlertCircle className="size-5 shrink-0 text-destructive" />
        <span>{error}</span>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-white">
      <EmbeddedCheckoutProvider stripe={stripePromise} options={{ fetchClientSecret }}>
        <div className="min-h-[400px]">
          <EmbeddedCheckout />
        </div>
      </EmbeddedCheckoutProvider>
    </div>
  )
}

export function CheckoutLoading() {
  return (
    <div className="flex min-h-[400px] items-center justify-center rounded-2xl border border-border/60 bg-card/50">
      <Loader2 className="size-6 animate-spin text-primary" />
    </div>
  )
}
