"use client"

import { useState } from "react"
import Link from "next/link"
import { Star, Play, ShoppingCart, Repeat, ShieldCheck, Zap, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { centsToMoney, imageUrl, discountPct, type Product, type PricingTier } from "@/lib/data"

function tierLabel(t: PricingTier) {
  if (t.is_lifetime) return "Lifetime"
  if (t.duration_days) return `${t.duration_days} day${t.duration_days > 1 ? "s" : ""}`
  return t.name
}

export function ProductDetail({ product }: { product: Product }) {
  const gallery = [product.image, ...product.gallery].filter(Boolean) as string[]
  const [activeImg, setActiveImg] = useState(gallery[0] ?? null)
  const [tierId, setTierId] = useState<string>(product.tiers[0]?.id ?? "")

  const selected = product.tiers.find((t) => t.id === tierId) ?? product.tiers[0]
  const price = selected ? (selected.sale_price_cents ?? selected.price_cents) : null
  const hasSale = selected?.sale_price_cents != null
  const pct = hasSale ? discountPct(selected!.price_cents, selected!.sale_price_cents) : 0
  const savings = hasSale ? selected!.price_cents - selected!.sale_price_cents! : 0

  return (
    <div className="flex flex-col gap-12">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* gallery */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-border/60 bg-secondary/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl(activeImg) || "/placeholder.svg?height=600&width=960"}
              alt={product.name}
              crossOrigin="anonymous"
              className="size-full object-cover"
            />
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-3 overflow-x-auto no-scrollbar">
              {gallery.map((g) => (
                <button
                  key={g}
                  onClick={() => setActiveImg(g)}
                  className={cn(
                    "relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg border transition-all",
                    activeImg === g ? "border-primary ring-2 ring-primary/40" : "border-border/60 opacity-60 hover:opacity-100",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageUrl(g) || "/placeholder.svg"} alt="" crossOrigin="anonymous" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
          {product.videos.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {product.videos.map((v, i) => (
                <a
                  key={v.url}
                  href={v.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary transition-all hover:bg-primary/20"
                >
                  <Play className="size-4 fill-current" />
                  Preview{product.videos.length > 1 ? ` ${i + 1}` : ""}
                </a>
              ))}
            </div>
          )}
        </div>

        {/* purchase panel */}
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            {product.categoryName && (
              <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                {product.categoryName}
              </span>
            )}
            {product.isFeatured && (
              <span className="rounded-full bg-accent/20 px-3 py-1 text-xs font-bold uppercase text-accent ring-1 ring-accent/40">
                Featured
              </span>
            )}
          </div>

          <h1 className="mt-4 font-display text-3xl font-black leading-[1.1] text-balance">{product.name}</h1>

          <div className="mt-3 flex items-center gap-2 text-sm">
            <Star className="size-4 fill-accent text-accent" />
            <span className="font-semibold">{product.ratingAvg > 0 ? product.ratingAvg.toFixed(1) : "New"}</span>
            {product.ratingCount > 0 && <span className="text-muted-foreground">({product.ratingCount} reviews)</span>}
          </div>

          {/* price */}
          <div className="mt-6 flex flex-wrap items-baseline gap-3">
            <span className="font-mono text-4xl font-black tabular-nums text-gradient">{centsToMoney(price)}</span>
            {hasSale && (
              <>
                <span className="font-mono text-lg text-muted-foreground line-through">
                  {centsToMoney(selected!.price_cents)}
                </span>
                <span className="flex items-center gap-1 rounded-full bg-destructive px-2.5 py-1 text-xs font-black uppercase text-destructive-foreground sale-pulse">
                  <Zap className="size-3 fill-current" />-{pct}%
                </span>
              </>
            )}
          </div>
          {hasSale && (
            <p className="mt-1.5 text-sm font-semibold text-primary">
              You save {centsToMoney(savings)} on this plan
            </p>
          )}

          {/* tier selector — clean rows */}
          <div className="mt-6">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Choose your plan</div>
            {product.tiers.length === 0 ? (
              <p className="text-sm text-muted-foreground">Pricing coming soon.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {product.tiers.map((t) => {
                  const tp = t.sale_price_cents ?? t.price_cents
                  const tSale = t.sale_price_cents != null
                  const isActive = tierId === t.id
                  return (
                    <button
                      key={t.id}
                      onClick={() => setTierId(t.id)}
                      className={cn(
                        "flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all",
                        isActive ? "border-primary bg-primary/10" : "border-border/60 bg-card/40 hover:border-primary/50",
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={cn(
                            "flex size-4 items-center justify-center rounded-full border",
                            isActive ? "border-primary bg-primary text-primary-foreground" : "border-border",
                          )}
                        >
                          {isActive && <Check className="size-3" />}
                        </span>
                        <span className="text-sm font-medium">{tierLabel(t)}</span>
                      </span>
                      <span className="flex items-center gap-2">
                        {tSale && (
                          <span className="rounded bg-destructive px-1.5 py-0.5 text-[10px] font-black text-destructive-foreground">
                            -{discountPct(t.price_cents, t.sale_price_cents)}%
                          </span>
                        )}
                        {tSale && (
                          <span className="font-mono text-xs text-muted-foreground line-through">
                            {centsToMoney(t.price_cents)}
                          </span>
                        )}
                        <span className="font-mono text-sm font-bold tabular-nums">{centsToMoney(tp)}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* buy */}
          {selected ? (
            <Link
              href={`/checkout/${product.slug}?tier=${selected.id}`}
              className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-4 text-base font-bold text-primary-foreground transition-all hover:brightness-110 glow-purple"
            >
              <ShoppingCart className="size-5" />
              Buy now — {centsToMoney(price)}
            </Link>
          ) : (
            <button
              disabled
              className="mt-6 flex cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-secondary px-6 py-4 text-base font-bold opacity-50"
            >
              Unavailable
            </button>
          )}

          {/* trust row */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { icon: Zap, label: "Instant delivery" },
              { icon: ShieldCheck, label: "License key" },
              { icon: Repeat, label: product.resellable ? "Resellable" : "Lifetime updates" },
            ].map((f) => (
              <div key={f.label} className="flex flex-col items-center gap-1.5 rounded-xl border border-border/60 bg-card/40 px-2 py-3 text-center text-xs font-medium">
                <f.icon className="size-4 text-primary" />
                {f.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* full-width detail sections */}
      <div className="grid gap-8 border-t border-border/60 pt-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="max-w-2xl">
          <h2 className="mb-3 font-display text-xl font-bold">About this resource</h2>
          {product.description ? (
            <p className="whitespace-pre-line leading-relaxed text-muted-foreground">{product.description}</p>
          ) : (
            <p className="text-muted-foreground">No description provided.</p>
          )}

          {product.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {product.tags.map((t) => (
                <span key={t} className="rounded-lg border border-border/60 bg-secondary/50 px-2.5 py-1 text-xs text-muted-foreground">
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
