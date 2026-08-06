import Link from "next/link"
import { redirect } from "next/navigation"
import { CheckCircle2, KeyRound, XCircle } from "lucide-react"
import { SiteHeader } from "@/components/site-header"
import { stripe } from "@/lib/stripe"
import { fulfillCheckoutSession } from "@/lib/fulfillment"

export default async function CheckoutReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>
}) {
  const { session_id } = await searchParams
  if (!session_id) redirect("/")

  let licenseKey: string | null = null
  let failed: string | null = null

  try {
    const session = await stripe.checkout.sessions.retrieve(session_id)
    if (session.status === "open") {
      // Payment not finished — send them back to shop
      redirect("/")
    }
    const result = await fulfillCheckoutSession(session)
    if (result.ok) licenseKey = result.licenseKey
    else failed = result.error
  } catch (e: any) {
    console.log("[v0] return page error:", e?.message)
    failed = "We couldn't confirm your payment. Contact support if you were charged."
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        {failed ? (
          <>
            <span className="flex size-16 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
              <XCircle className="size-8" />
            </span>
            <h1 className="mt-5 font-display text-2xl font-black">Something went wrong</h1>
            <p className="mt-2 text-muted-foreground">{failed}</p>
            <Link
              href="/"
              className="mt-6 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground glow-purple"
            >
              Back to store
            </Link>
          </>
        ) : (
          <>
            <span className="flex size-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="size-8" />
            </span>
            <h1 className="mt-5 font-display text-2xl font-black uppercase tracking-tight">Payment complete</h1>
            <p className="mt-2 text-muted-foreground">
              Thanks for your purchase. Your license key has been issued and added to your account.
            </p>
            {licenseKey && (
              <div className="mt-6 w-full rounded-2xl border border-primary/40 bg-primary/10 p-5">
                <div className="mb-2 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                  <KeyRound className="size-4" /> Your license key
                </div>
                <code className="block break-all font-mono text-lg font-bold tracking-wider">{licenseKey}</code>
              </div>
            )}
            <div className="mt-6 flex gap-3">
              <Link
                href="/account"
                className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground glow-purple"
              >
                View my keys
              </Link>
              <Link
                href="/"
                className="rounded-xl border border-border/70 bg-background/60 px-6 py-3 text-sm font-semibold transition-colors hover:bg-secondary"
              >
                Keep shopping
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
