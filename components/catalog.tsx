"use client"

import { useMemo, useState } from "react"
import { Search, SlidersHorizontal } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Product, Category } from "@/lib/data"
import { ProductCard } from "@/components/product-card"

type Sort = "featured" | "price_asc" | "price_desc" | "top_rated"

export function Catalog({ products, categories }: { products: Product[]; categories: Category[] }) {
  const [active, setActive] = useState<string>("All")
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<Sort>("featured")

  const tabs = useMemo(
    () => [{ id: "All", name: "All", count: products.length }, ...categories.filter((c) => c.count > 0)],
    [categories, products.length],
  )

  const filtered = useMemo(() => {
    let list = products.filter((p) => {
      if (active !== "All" && p.categoryId !== active) return false
      if (query.trim()) {
        const q = query.toLowerCase()
        if (!`${p.name} ${p.description ?? ""} ${p.tags.join(" ")}`.toLowerCase().includes(q)) return false
      }
      return true
    })
    const price = (p: Product) => p.fromSaleCents ?? p.fromCents ?? Number.POSITIVE_INFINITY
    list = [...list]
    if (sort === "price_asc") list.sort((a, b) => price(a) - price(b))
    if (sort === "price_desc") list.sort((a, b) => price(b) - price(a))
    if (sort === "top_rated") list.sort((a, b) => b.ratingAvg - a.ratingAvg)
    if (sort === "featured") list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
    return list
  }, [active, query, sort, products])

  return (
    <section id="catalog" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6">
      <div className="mb-8 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="h-5 w-1 rounded-full bg-primary" />
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">The catalog</span>
        </div>
        <h2 className="font-display text-3xl font-black tracking-tight sm:text-4xl">Every tool you need.</h2>
        <p className="max-w-xl text-sm text-muted-foreground">
          {products.length} hand-crafted, optimized FiveM resources. Pick one, check out, and it&apos;s on your server in
          seconds.
        </p>
      </div>

      {/* toolbar */}
      <div className="mb-8 flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search resources…"
              className="h-11 w-full rounded-xl border border-border/60 bg-card/50 pl-10 pr-4 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/60"
            />
          </div>
          <div className="relative">
            <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="h-11 w-full appearance-none rounded-xl border border-border/60 bg-card/50 pl-10 pr-8 text-sm outline-none focus:border-primary/60 sm:w-56"
            >
              <option value="featured">Featured</option>
              <option value="top_rated">Top rated</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {tabs.map((c) => (
            <button
              key={c.id}
              onClick={() => setActive(c.id)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-all",
                active === c.id
                  ? "border-primary bg-primary text-primary-foreground glow-purple"
                  : "border-border/60 bg-card/40 text-muted-foreground hover:border-primary/50 hover:text-foreground",
              )}
            >
              {c.name}
              <span className="ml-1.5 opacity-60">{c.count}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border/60 bg-card/40 py-20 text-center">
          <p className="text-sm text-muted-foreground">No resources match your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </section>
  )
}
