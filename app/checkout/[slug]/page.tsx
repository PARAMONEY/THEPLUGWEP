import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { SiteHeader } from "@/components/site-header"
import { CheckoutEmbed } from "@/components/checkout-embed"
import { getProductBySlug } from "@/lib/queries"
import { createClient } from "@/lib/supabase/server"
import { centsToMoney, imageUrl } from "@/lib/data"

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ tier?: string }>
}) {
  const { slug } = await params
  const { tier: tierId } = await searchParams
  const product = await getProductBySlug(slug)
  if (!product) notFound()

  const tier = product.tiers.find((t) => t.id === tierId) ?? product.tiers[0]
  if (!tier) notFound()

  // Require auth before showing payment UI
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/auth/login?redirect=/checkout/${slug}?tier=${tier.id}`)

  const price = tier.sale_price_cents ?? tier.price_cents
  const img = imageUrl(product.image)

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href={`/product/${slug}`}
          className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="size-4" /> Back to product
        </Link>

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div>
            <h1 className="mb-4 font-display text-2xl font-black uppercase tracking-tight">Checkout</h1>
            <CheckoutEmbed productId={product.id} tierId={tier.id} />
          </div>

          <aside className="h-fit rounded-2xl border border-border/60 bg-card/50 p-5">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Order summary</h2>
            <div className="flex gap-3">
              <div className="size-16 shrink-0 overflow-hidden rounded-xl border border-border/60 bg-secondary/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img || "/placeholder.svg"} alt={product.name} className="size-full object-cover" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold">{product.name}</p>
                <p className="text-sm text-muted-foreground">{tier.name}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 border-t border-border/60 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-mono tabular-nums">{centsToMoney(price)}</span>
              </div>
              <div className="flex justify-between text-base font-bold">
                <span>Total</span>
                <span className="font-mono tabular-nums text-gradient">{centsToMoney(price)}</span>
              </div>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Your license key is issued instantly after payment and available in your account.
            </p>
          </aside>
        </div>
      </main>
    </div>
  )
}
