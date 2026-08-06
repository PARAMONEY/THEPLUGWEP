"use client"

import { useState } from "react"
import { Copy, Check, KeyRound, Package, Clock } from "lucide-react"
import { cn } from "@/lib/utils"
import { centsToMoney } from "@/lib/data"
import { LogoutButton } from "@/components/logout-button"

type Key = {
  id: string
  key: string
  status: string
  expires_at: string | null
  activated_at: string | null
  hwid: string | null
  productName: string | null
}
type Order = {
  id: string
  amount_cents: number
  status: string
  created_at: string
  productName: string | null
  tierName: string | null
}

const keyStatusStyles: Record<string, string> = {
  sold: "bg-chart-4/20 text-chart-4 ring-chart-4/40",
  active: "bg-primary/20 text-primary ring-primary/40",
  available: "bg-muted text-muted-foreground ring-border",
  revoked: "bg-destructive/20 text-destructive ring-destructive/40",
  expired: "bg-destructive/15 text-destructive ring-destructive/30",
}

function fmtDate(s: string | null) {
  if (!s) return "—"
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

function KeyRow({ k }: { k: Key }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    await navigator.clipboard.writeText(k.key)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-card/50 p-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-display text-sm font-bold">{k.productName ?? "Resource"}</span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ring-1",
              keyStatusStyles[k.status] ?? keyStatusStyles.available,
            )}
          >
            {k.status}
          </span>
        </div>
        <button
          onClick={copy}
          className="group mt-1.5 flex items-center gap-2 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
          title="Copy key"
        >
          <span className="truncate">{k.key}</span>
          {copied ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5 opacity-60 group-hover:opacity-100" />}
        </button>
      </div>
      <div className="flex shrink-0 items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Clock className="size-3.5" />
          {k.expires_at ? `Expires ${fmtDate(k.expires_at)}` : "Lifetime"}
        </span>
      </div>
    </div>
  )
}

export function AccountDashboard({
  name,
  email,
  keys,
  orders,
}: {
  name: string
  email: string
  keys: Key[]
  orders: Order[]
}) {
  const spent = orders.filter((o) => o.status === "completed").reduce((s, o) => s + o.amount_cents, 0)

  const stats = [
    { label: "License keys", value: keys.length, icon: KeyRound },
    { label: "Orders", value: orders.length, icon: Package },
    { label: "Total spent", value: centsToMoney(spent), icon: Clock },
  ]

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-black tracking-tight">
            Hey, <span className="text-gradient">{name}</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{email}</p>
        </div>
        <LogoutButton />
      </div>

      <div className="mb-8 grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border/60 bg-card/50 p-4">
            <s.icon className="mb-2 size-5 text-primary" />
            <div className="font-mono text-xl font-black tabular-nums sm:text-2xl">{s.value}</div>
            <div className="text-xs text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>

      <section className="mb-10">
        <h2 className="mb-3 font-display text-lg font-bold">Your license keys</h2>
        {keys.length === 0 ? (
          <div className="rounded-2xl border border-border/60 bg-card/40 py-14 text-center text-sm text-muted-foreground">
            No keys yet. Grab a resource from the store to get started.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {keys.map((k) => (
              <KeyRow key={k.id} k={k} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-lg font-bold">Order history</h2>
        {orders.length === 0 ? (
          <div className="rounded-2xl border border-border/60 bg-card/40 py-14 text-center text-sm text-muted-foreground">
            No orders yet.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border/60">
            <table className="w-full text-sm">
              <thead className="bg-card/60 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Resource</th>
                  <th className="px-4 py-3 text-left font-medium">Plan</th>
                  <th className="px-4 py-3 text-left font-medium">Date</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t border-border/60">
                    <td className="px-4 py-3 font-medium">{o.productName ?? "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{o.tierName ?? "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{fmtDate(o.created_at)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{centsToMoney(o.amount_cents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
