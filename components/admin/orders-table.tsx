"use client"

import { useMemo, useState } from "react"
import { Search, ShoppingCart } from "lucide-react"
import { cn } from "@/lib/utils"
import { centsToMoney } from "@/lib/data"
import type { AdminOrderRow } from "@/lib/admin-queries"

const statusStyles: Record<string, string> = {
  completed: "bg-chart-2/15 text-chart-2 ring-chart-2/30",
  pending: "bg-accent/15 text-accent ring-accent/30",
  refunded: "bg-destructive/15 text-destructive ring-destructive/30",
  failed: "bg-destructive/15 text-destructive ring-destructive/30",
}

function fmtDateTime(s: string) {
  return new Date(s).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
}

export function OrdersTable({ orders }: { orders: AdminOrderRow[] }) {
  const [q, setQ] = useState("")
  const [status, setStatus] = useState<string>("all")

  const statuses = useMemo(() => ["all", ...Array.from(new Set(orders.map((o) => o.status)))], [orders])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return orders.filter((o) => {
      if (status !== "all" && o.status !== status) return false
      if (
        s &&
        !(o.customerEmail ?? "").toLowerCase().includes(s) &&
        !(o.productName ?? "").toLowerCase().includes(s)
      )
        return false
      return true
    })
  }, [q, status, orders])

  const completed = orders.filter((o) => o.status === "completed")
  const revenue = completed.reduce((s, o) => s + (o.amountCents ?? 0), 0)
  const aov = completed.length ? revenue / completed.length : 0

  const stats = [
    { label: "Total orders", value: orders.length },
    { label: "Completed", value: completed.length },
    { label: "Revenue", value: centsToMoney(revenue) },
    { label: "Avg order value", value: centsToMoney(Math.round(aov)) },
  ]

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-black tracking-tight sm:text-3xl">Orders</h1>
        <p className="text-sm text-muted-foreground">Every transaction, with customer and Stripe reference.</p>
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
          <ShoppingCart className="size-5 text-primary" />
          <h2 className="font-display text-lg font-bold">Transactions</h2>
          <div className="ml-auto flex items-center gap-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-9 rounded-lg border border-border/60 bg-background/60 px-3 text-sm capitalize outline-none focus:border-primary/60"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <div className="relative w-full max-w-[220px]">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Customer or product…"
                className="h-9 w-full rounded-lg border border-border/60 bg-background/60 pl-9 pr-3 text-sm outline-none focus:border-primary/60"
              />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-medium">Order</th>
                <th className="px-5 py-3 font-medium">Customer</th>
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-5 py-3 font-medium">Plan</th>
                <th className="px-5 py-3 font-medium">Method</th>
                <th className="px-5 py-3 font-medium">Amount</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-muted-foreground">
                    No orders found.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.id} className="border-b border-border/40 transition-colors last:border-0 hover:bg-secondary/30">
                    <td className="px-5 py-3 font-mono text-xs text-muted-foreground">#{o.id.slice(0, 8)}</td>
                    <td className="px-5 py-3">
                      <span className="truncate">{o.customerEmail ?? "—"}</span>
                    </td>
                    <td className="px-5 py-3 font-medium">{o.productName ?? "—"}</td>
                    <td className="px-5 py-3 text-muted-foreground">{o.tierName ?? "—"}</td>
                    <td className="px-5 py-3 text-xs capitalize text-muted-foreground">{o.paymentMethod ?? "—"}</td>
                    <td className="px-5 py-3 font-mono font-semibold tabular-nums">{centsToMoney(o.amountCents)}</td>
                    <td className="px-5 py-3">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1",
                          statusStyles[o.status] ?? "bg-secondary text-muted-foreground ring-border",
                        )}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right text-xs text-muted-foreground">{fmtDateTime(o.createdAt)}</td>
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
