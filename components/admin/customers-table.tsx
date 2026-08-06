"use client"

import { useMemo, useState } from "react"
import { Search, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import { centsToMoney } from "@/lib/data"
import type { AdminCustomer } from "@/lib/admin-queries"

const roleStyles: Record<string, string> = {
  admin: "bg-primary/15 text-primary ring-primary/30",
  reseller: "bg-accent/15 text-accent ring-accent/30",
  customer: "bg-secondary text-muted-foreground ring-border",
}

function fmtDate(s: string | null) {
  if (!s) return "—"
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

export function CustomersTable({ customers }: { customers: AdminCustomer[] }) {
  const [q, setQ] = useState("")
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return customers
    return customers.filter(
      (c) => (c.email ?? "").toLowerCase().includes(s) || (c.displayName ?? "").toLowerCase().includes(s),
    )
  }, [q, customers])

  const totalRevenue = customers.reduce((s, c) => s + c.totalSpentCents, 0)
  const paying = customers.filter((c) => c.orderCount > 0).length

  const stats = [
    { label: "Total customers", value: customers.length },
    { label: "Paying customers", value: paying },
    { label: "Lifetime revenue", value: centsToMoney(totalRevenue) },
  ]

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-black tracking-tight sm:text-3xl">Customers</h1>
        <p className="text-sm text-muted-foreground">Everyone with an account, and what they&apos;ve spent.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border/60 bg-card/60 p-4">
            <p className="font-mono text-2xl font-bold tabular-nums">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-border/60 bg-card/60">
        <div className="flex items-center gap-3 border-b border-border/60 px-5 py-4">
          <Users className="size-5 text-primary" />
          <h2 className="font-display text-lg font-bold">All customers</h2>
          <div className="relative ml-auto w-full max-w-xs">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search email or name…"
              className="h-9 w-full rounded-lg border border-border/60 bg-background/60 pl-9 pr-3 text-sm outline-none focus:border-primary/60"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-medium">Customer</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Orders</th>
                <th className="px-5 py-3 font-medium">Keys</th>
                <th className="px-5 py-3 font-medium">Spent</th>
                <th className="px-5 py-3 font-medium">Joined</th>
                <th className="px-5 py-3 text-right font-medium">Last seen</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                    No customers found.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.userId} className="border-b border-border/40 transition-colors last:border-0 hover:bg-secondary/30">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-xs font-bold text-primary-foreground">
                          {(c.displayName ?? c.email ?? "?").slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{c.displayName ?? "—"}</p>
                          <p className="truncate text-xs text-muted-foreground">{c.email ?? "No email"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1",
                          roleStyles[c.role] ?? roleStyles.customer,
                        )}
                      >
                        {c.role}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono tabular-nums">{c.orderCount}</td>
                    <td className="px-5 py-3 font-mono tabular-nums">{c.keyCount}</td>
                    <td className="px-5 py-3 font-mono font-semibold tabular-nums">{centsToMoney(c.totalSpentCents)}</td>
                    <td className="px-5 py-3 text-xs text-muted-foreground">{fmtDate(c.joined)}</td>
                    <td className="px-5 py-3 text-right text-xs text-muted-foreground">{fmtDate(c.lastSignIn)}</td>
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
