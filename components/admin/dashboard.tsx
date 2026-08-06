import Link from "next/link"
import { DollarSign, ShoppingCart, Users, KeyRound, Package } from "lucide-react"
import { cn } from "@/lib/utils"
import { centsToMoney, money } from "@/lib/data"
import type { AdminStats } from "@/lib/admin-queries"

const statusStyles: Record<string, string> = {
  completed: "bg-chart-2/15 text-chart-2 ring-chart-2/30",
  pending: "bg-accent/15 text-accent ring-accent/30",
  refunded: "bg-destructive/15 text-destructive ring-destructive/30",
  failed: "bg-destructive/15 text-destructive ring-destructive/30",
}

function fmtWhen(s: string) {
  const diff = Date.now() - new Date(s).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

export function AdminDashboard({ stats }: { stats: AdminStats }) {
  const kpis = [
    { label: "Revenue (all-time)", value: centsToMoney(stats.revenueCents), icon: DollarSign, href: "/admin/orders" },
    { label: "Orders", value: stats.orderCount.toLocaleString(), icon: ShoppingCart, href: "/admin/orders" },
    { label: "Customers", value: stats.userCount.toLocaleString(), icon: Users, href: "/admin/customers" },
    { label: "License keys", value: `${stats.activeKeys}/${stats.keyCount}`, icon: KeyRound, href: "/admin/keys" },
  ]

  const max = Math.max(...stats.revenueByDay.map((r) => r.v), 1)
  const weekTotal = stats.revenueByDay.reduce((s, r) => s + r.v, 0)
  const topMax = Math.max(...stats.topProducts.map((p) => p.revenue), 1)

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-black tracking-tight sm:text-3xl">Overview</h1>
          <p className="text-sm text-muted-foreground">Live data from your store — {stats.productCount} products listed.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-primary" />
          </span>
          Connected to Supabase
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k) => (
          <Link
            key={k.label}
            href={k.href}
            className="group rounded-2xl border border-border/60 bg-card/60 p-4 transition-colors hover:border-primary/40 hover:bg-card"
          >
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
              <k.icon className="size-4" />
            </span>
            <p className="mt-3 font-mono text-2xl font-bold tabular-nums">{k.value}</p>
            <p className="text-xs text-muted-foreground">{k.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* revenue chart */}
        <div className="rounded-2xl border border-border/60 bg-card/60 p-5 lg:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold">Revenue</h2>
              <p className="text-xs text-muted-foreground">Last 7 days</p>
            </div>
            <span className="font-mono text-sm font-semibold text-gradient">{money(weekTotal)} this week</span>
          </div>
          <div className="flex items-end justify-between gap-2 sm:gap-4">
            {stats.revenueByDay.map((r, i) => (
              <div key={`${r.d}-${i}`} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-44 w-full items-end">
                  <div
                    className="w-full rounded-t-lg bg-gradient-to-t from-primary/40 to-primary transition-all hover:from-accent/50 hover:to-accent"
                    style={{ height: `${Math.max((r.v / max) * 100, 3)}%` }}
                    title={money(r.v)}
                  />
                </div>
                <span className="text-[11px] text-muted-foreground">{r.d}</span>
              </div>
            ))}
          </div>
        </div>

        {/* top products */}
        <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
          <h2 className="font-display text-lg font-bold">Top products</h2>
          <p className="mb-4 text-xs text-muted-foreground">By completed revenue</p>
          {stats.topProducts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No sales yet.</p>
          ) : (
            <ul className="space-y-4">
              {stats.topProducts.map((p, i) => (
                <li key={p.name} className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-muted-foreground">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                        style={{ width: `${(p.revenue / topMax) * 100}%` }}
                      />
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                    {centsToMoney(p.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* recent orders */}
      <div className="rounded-2xl border border-border/60 bg-card/60">
        <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold">Recent orders</h2>
            <p className="text-xs text-muted-foreground">Latest transactions across the store</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-5 py-3 font-medium">Plan</th>
                <th className="px-5 py-3 font-medium">Method</th>
                <th className="px-5 py-3 font-medium">Amount</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">When</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-muted-foreground">
                    No orders yet.
                  </td>
                </tr>
              ) : (
                stats.recentOrders.map((o) => (
                  <tr key={o.id} className="border-b border-border/40 transition-colors last:border-0 hover:bg-secondary/30">
                    <td className="px-5 py-3 font-medium">{o.productName ?? "—"}</td>
                    <td className="px-5 py-3 text-muted-foreground">{o.tierName ?? "—"}</td>
                    <td className="px-5 py-3 text-xs capitalize text-muted-foreground">{o.payment_method ?? "—"}</td>
                    <td className="px-5 py-3 font-mono tabular-nums">{centsToMoney(o.amount_cents)}</td>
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
                    <td className="px-5 py-3 text-right text-xs text-muted-foreground">{fmtWhen(o.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* recent license keys */}
      <div className="rounded-2xl border border-border/60 bg-card/60">
        <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold">Recent license keys</h2>
            <p className="text-xs text-muted-foreground">Newest keys generated / sold</p>
          </div>
          <KeyRound className="size-5 text-primary" />
        </div>
        <div className="divide-y divide-border/40">
          {stats.recentKeys.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">No keys yet.</p>
          ) : (
            stats.recentKeys.map((k) => (
              <div key={k.id} className="flex items-center gap-3 px-5 py-3">
                <Package className="size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{k.productName ?? "Resource"}</p>
                  <p className="truncate font-mono text-xs text-muted-foreground">{k.key}</p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ring-1",
                    k.status === "sold" || k.status === "active"
                      ? "bg-primary/15 text-primary ring-primary/30"
                      : "bg-secondary text-muted-foreground ring-border",
                  )}
                >
                  {k.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
