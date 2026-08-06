"use client"

import { useEffect, useState } from "react"
import { Zap, Flame } from "lucide-react"
import { ProductCard } from "@/components/product-card"
import { discountPct, type Product } from "@/lib/data"

function nextMidnight() {
  const d = new Date()
  d.setHours(24, 0, 0, 0)
  return d.getTime()
}

function Countdown() {
  // Render a stable placeholder on the server and first client paint to avoid
  // a hydration mismatch, then start the live ticker after mount.
  const [mounted, setMounted] = useState(false)
  const [remaining, setRemaining] = useState(0)

  useEffect(() => {
    setMounted(true)
    const target = nextMidnight()
    const tick = () => setRemaining(Math.max(0, target - Date.now()))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const h = Math.floor(remaining / 3600000)
  const m = Math.floor((remaining % 3600000) / 60000)
  const s = Math.floor((remaining % 60000) / 1000)
  const pad = (n: number) => (mounted ? n.toString().padStart(2, "0") : "--")

  return (
    <div className="flex items-center gap-1.5">
      {[
        { v: pad(h), l: "hrs" },
        { v: pad(m), l: "min" },
        { v: pad(s), l: "sec" },
      ].map((seg, i) => (
        <div key={seg.l} className="flex items-center gap-1.5">
          <div className="flex flex-col items-center rounded-lg bg-background/80 px-2.5 py-1.5 ring-1 ring-border/60">
            <span className="font-mono text-lg font-black tabular-nums leading-none">{seg.v}</span>
            <span className="text-[9px] uppercase tracking-wide text-muted-foreground">{seg.l}</span>
          </div>
          {i < 2 && <span className="font-mono text-lg font-black text-primary">:</span>}
        </div>
      ))}
    </div>
  )
}

export function DealsSection({ products }: { products: Product[] }) {
  if (products.length === 0) return null

  const topPct = Math.max(...products.map((p) => discountPct(p.fromCents, p.fromSaleCents)))
  const marquee = [...products, ...products]

  return (
    <section id="deals" className="scroll-mt-20 border-y border-primary/20 bg-gradient-to-b from-primary/5 to-transparent py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* banner */}
        <div className="relative overflow-hidden rounded-3xl border border-primary/40 bg-card/60 p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-primary/20 blur-3xl" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-primary">
                <Flame className="size-4 fill-primary/30" />
                Flash Sale · Live now
              </span>
              <h2 className="mt-2 font-display text-3xl font-black tracking-tight sm:text-4xl">
                Up to <span className="text-gradient">{topPct}% off</span>
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {products.length} resource{products.length === 1 ? "" : "s"} discounted. Prices snap back at midnight.
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Ends in</span>
              <Countdown />
            </div>
          </div>
        </div>

        {/* marquee ticker */}
        <div className="relative my-6 flex overflow-hidden rounded-xl border border-border/50 bg-card/40 py-2">
          <div className="flex shrink-0 animate-marquee gap-8 pr-8">
            {marquee.map((p, i) => (
              <span key={`${p.id}-${i}`} className="flex items-center gap-2 whitespace-nowrap text-sm font-semibold">
                <Zap className="size-3.5 fill-primary text-primary" />
                {p.name}
                <span className="rounded bg-destructive px-1.5 py-0.5 text-[10px] font-black text-destructive-foreground">
                  -{discountPct(p.fromCents, p.fromSaleCents)}%
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.slice(0, 8).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  )
}
