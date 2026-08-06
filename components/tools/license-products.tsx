import Link from "next/link"
import { KeyRound, Package, ArrowUpRight } from "lucide-react"
import { centsToMoney, imageUrl, discountPct } from "@/lib/data"
import type { LicenseKeyProduct } from "@/lib/queries"

export function LicenseProducts({ products }: { products: LicenseKeyProduct[] }) {
  if (products.length === 0) return null

  return (
    <section className="mt-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <KeyRound className="size-5 text-primary" />
            <h2 className="font-display text-2xl font-black uppercase tracking-tight">License-Key Products</h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Every resource below ships with a unique license key. Check status above or grab a key here.
          </p>
        </div>
        <Link href="/#catalog" className="hidden shrink-0 text-sm font-semibold text-primary hover:underline sm:block">
          View all
        </Link>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => {
          const img = imageUrl(p.image)
          const price = p.fromSaleCents ?? p.fromCents
          const hasSale = p.fromSaleCents != null && p.fromCents != null && p.fromSaleCents < p.fromCents
          const pct = hasSale ? discountPct(p.fromCents, p.fromSaleCents) : 0
          const inStock = p.keysAvailable > 0
          return (
            <Link
              key={p.id}
              href={`/product/${p.slug}`}
              className="group flex items-center gap-3 rounded-2xl border border-border/60 bg-card/50 p-3 transition-all hover:border-primary/50 hover:bg-card"
            >
              <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-secondary/40 ring-1 ring-border/60">
                {img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img || "/placeholder.svg"} alt={p.name} className="size-full object-cover" />
                ) : (
                  <span className="flex size-full items-center justify-center text-muted-foreground">
                    <Package className="size-6" />
                  </span>
                )}
                {hasSale && (
                  <span className="absolute left-1 top-1 rounded-full bg-destructive px-1.5 py-0.5 text-[9px] font-black text-destructive-foreground">
                    -{pct}%
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h3 className="truncate font-semibold leading-tight">{p.name}</h3>
                  <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <p className="truncate text-xs text-muted-foreground">{p.categoryName ?? "Resource"}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      inStock
                        ? "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30"
                        : "bg-secondary/60 text-muted-foreground"
                    }`}
                  >
                    <KeyRound className="size-2.5" />
                    {inStock ? `${p.keysAvailable} in stock` : "Made to order"}
                  </span>
                  <span className="ml-auto font-mono text-sm font-bold tabular-nums">{centsToMoney(price)}</span>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
