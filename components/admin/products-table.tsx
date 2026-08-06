"use client"

import { useMemo, useState, useTransition } from "react"
import Link from "next/link"
import { Search, Package, ExternalLink, Tag, X, Check, Plus, Pencil } from "lucide-react"
import { cn } from "@/lib/utils"
import { centsToMoney } from "@/lib/data"
import { setProductSale, clearProductSale } from "@/app/actions/admin"
import type { AdminProductRow } from "@/lib/admin-queries"

function SaleControl({ product }: { product: AdminProductRow }) {
  const [open, setOpen] = useState(false)
  const [pct, setPct] = useState(product.salePct || 20)
  const [pending, start] = useTransition()
  const [msg, setMsg] = useState<string | null>(null)

  function apply() {
    setMsg(null)
    start(async () => {
      const res = await setProductSale(product.id, pct)
      setMsg(res.ok ? "Saved" : res.error)
      if (res.ok) setOpen(false)
    })
  }
  function clear() {
    start(async () => {
      await clearProductSale(product.id)
      setOpen(false)
    })
  }

  if (product.tierCount === 0) return <span className="text-xs text-muted-foreground">—</span>

  return (
    <div className="relative">
      {product.onSale ? (
        <button
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full bg-destructive px-2 py-0.5 text-[11px] font-black text-destructive-foreground"
        >
          <Tag className="size-3" />-{product.salePct}%
        </button>
      ) : (
        <button
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full border border-border/60 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
        >
          <Tag className="size-3" />
          Set sale
        </button>
      )}
      {open && (
        <div className="absolute right-0 top-8 z-20 w-52 rounded-xl border border-border/60 bg-popover p-3 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Discount %</span>
            <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
              <X className="size-3.5" />
            </button>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <input
              type="range"
              min={5}
              max={90}
              step={5}
              value={pct}
              onChange={(e) => setPct(Number(e.target.value))}
              className="flex-1 accent-[var(--color-primary)]"
            />
            <span className="w-10 text-right font-mono text-sm font-bold">{pct}%</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={apply}
              disabled={pending}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-primary px-2 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-60"
            >
              <Check className="size-3.5" /> Apply
            </button>
            {product.onSale && (
              <button
                onClick={clear}
                disabled={pending}
                className="rounded-lg border border-border/60 px-2 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Clear
              </button>
            )}
          </div>
          {msg && <p className="mt-2 text-[11px] text-muted-foreground">{msg}</p>}
        </div>
      )}
    </div>
  )
}

export function ProductsTable({ products }: { products: AdminProductRow[] }) {
  const [q, setQ] = useState("")
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all")

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return products.filter((p) => {
      if (status === "active" && p.status !== "active") return false
      if (status === "inactive" && p.status === "active") return false
      if (s && !p.name.toLowerCase().includes(s)) return false
      return true
    })
  }, [q, status, products])

  const totalRevenue = products.reduce((s, p) => s + p.revenueCents, 0)
  const totalSales = products.reduce((s, p) => s + p.sales, 0)
  const lowStock = products.filter((p) => p.keysTotal > 0 && p.keysAvailable <= 2).length

  const stats = [
    { label: "Products", value: products.length },
    { label: "Units sold", value: totalSales },
    { label: "Revenue", value: centsToMoney(totalRevenue) },
    { label: "Low key stock", value: lowStock },
  ]

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-black tracking-tight sm:text-3xl">Products</h1>
          <p className="text-sm text-muted-foreground">Catalog performance and license-key inventory.</p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 glow-purple"
        >
          <Plus className="size-4" /> New product
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border/60 bg-card/60 p-4">
            <p className="font-mono text-2xl font-bold tabular-nums">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-border/60 bg-card/60">
        <div className="flex flex-wrap items-center gap-3 border-b border-border/60 px-5 py-4">
          <Package className="size-5 text-primary" />
          <h2 className="font-display text-lg font-bold">Catalog</h2>
          <div className="ml-auto flex items-center gap-2">
            <div className="flex rounded-lg border border-border/60 p-0.5">
              {(["all", "active", "inactive"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatus(s)}
                  className={cn(
                    "rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors",
                    status === s ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="relative w-full max-w-[220px]">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search…"
                className="h-9 w-full rounded-lg border border-border/60 bg-background/60 pl-9 pr-3 text-sm outline-none focus:border-primary/60"
              />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-sm">
            <thead>
              <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-5 py-3 font-medium">Category</th>
                <th className="px-5 py-3 font-medium">From</th>
                <th className="px-5 py-3 font-medium">Sale</th>
                <th className="px-5 py-3 font-medium">Sales</th>
                <th className="px-5 py-3 font-medium">Revenue</th>
                <th className="px-5 py-3 font-medium">Key stock</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-10 text-center text-muted-foreground">
                    No products found.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="border-b border-border/40 transition-colors last:border-0 hover:bg-secondary/30">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium">{p.name}</span>
                        {p.isFeatured && (
                          <span className="rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent">
                            Feat
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">{p.tierCount} plans</span>
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{p.categoryName ?? "—"}</td>
                    <td className="px-5 py-3 font-mono tabular-nums">{centsToMoney(p.priceFromCents)}</td>
                    <td className="px-5 py-3">
                      <SaleControl product={p} />
                    </td>
                    <td className="px-5 py-3 font-mono tabular-nums">{p.sales}</td>
                    <td className="px-5 py-3 font-mono font-semibold tabular-nums">{centsToMoney(p.revenueCents)}</td>
                    <td className="px-5 py-3">
                      {p.keysTotal === 0 ? (
                        <span className="text-xs text-muted-foreground">On-demand</span>
                      ) : (
                        <span
                          className={cn(
                            "font-mono text-xs tabular-nums",
                            p.keysAvailable <= 2 ? "text-amber-400" : "text-muted-foreground",
                          )}
                        >
                          {p.keysAvailable}/{p.keysTotal} left
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1",
                          p.status === "active"
                            ? "bg-chart-2/15 text-chart-2 ring-chart-2/30"
                            : "bg-secondary text-muted-foreground ring-border",
                        )}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <Link
                          href={`/admin/products/${p.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary transition-colors hover:brightness-110"
                        >
                          <Pencil className="size-3" /> Edit
                        </Link>
                        <Link
                          href={`/product/${p.slug}`}
                          className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-primary"
                        >
                          View <ExternalLink className="size-3" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
