import Link from "next/link"
import { Star, ArrowUpRight, Zap } from "lucide-react"
import { centsToMoney, imageUrl, discountPct, type Product } from "@/lib/data"

export function ProductCard({ product }: { product: Product }) {
  const img = imageUrl(product.image)
  const hasSale = product.fromSaleCents != null && product.fromCents != null && product.fromSaleCents < product.fromCents
  const pct = hasSale ? discountPct(product.fromCents, product.fromSaleCents) : 0
  const cover = img || "/placeholder.svg?height=400&width=520"

  return (
    <Link
      href={`/product/${product.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card/60 transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:glow-purple"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-secondary/40">
        <img
          src={cover || "/placeholder.svg"}
          alt={product.name}
          loading="lazy"
          crossOrigin="anonymous"
          className="size-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <div className="sheen-sweep absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />

        {hasSale && (
          <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-destructive px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-destructive-foreground shadow-lg ring-1 ring-destructive/50 sale-pulse">
            <Zap className="size-3 fill-current" />-{pct}%
          </span>
        )}
        {product.isFeatured && !hasSale && (
          <span className="absolute left-3 top-3 rounded-full bg-accent/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-accent ring-1 ring-accent/40 backdrop-blur">
            Featured
          </span>
        )}
        {product.categoryName && (
          <span className="absolute right-3 top-3 rounded-full border border-border/60 bg-background/70 px-2.5 py-1 text-[10px] font-medium backdrop-blur">
            {product.categoryName}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center gap-1.5 text-xs">
          <Star className="size-3.5 fill-accent text-accent" />
          <span className="font-semibold">{product.ratingAvg > 0 ? product.ratingAvg.toFixed(1) : "New"}</span>
          {product.ratingCount > 0 && <span className="text-muted-foreground">({product.ratingCount})</span>}
          {product.resellable && <span className="ml-auto text-[10px] text-muted-foreground">Resellable</span>}
        </div>

        <h3 className="font-display text-base font-bold leading-tight transition-colors group-hover:text-primary">
          {product.name}
        </h3>
        <p className="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-muted-foreground">
          {product.description?.replace(/[^\S\r\n]+/g, " ").trim() || "Premium FiveM resource."}
        </p>

        {product.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {product.tags.slice(0, 3).map((t) => (
              <span
                key={t}
                className="rounded-md border border-border/60 bg-secondary/50 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
              >
                {t}
              </span>
            ))}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-[10px] text-muted-foreground">from</span>
            <span className="font-mono text-lg font-bold tabular-nums">
              {centsToMoney(hasSale ? product.fromSaleCents : product.fromCents)}
            </span>
            {hasSale && (
              <span className="font-mono text-xs text-muted-foreground line-through">
                {centsToMoney(product.fromCents)}
              </span>
            )}
          </div>
          <span className="flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-all group-hover:brightness-110">
            View <ArrowUpRight className="size-3.5" />
          </span>
        </div>
      </div>
    </Link>
  )
}
