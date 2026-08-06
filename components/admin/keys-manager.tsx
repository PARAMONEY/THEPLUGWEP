"use client"

import { useMemo, useState, useTransition } from "react"
import { Search, KeyRound, Plus, Ban, RefreshCw, Copy, Check, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { AdminKeyRow } from "@/lib/admin-queries"
import { revokeKey, resetKeyHwid, generateKeys } from "@/app/actions/admin"

export type ProductOption = { id: string; name: string; tiers: { id: string; name: string }[] }

const statusStyles: Record<string, string> = {
  available: "bg-secondary text-muted-foreground ring-border",
  sold: "bg-primary/15 text-primary ring-primary/30",
  active: "bg-chart-2/15 text-chart-2 ring-chart-2/30",
  expired: "bg-accent/15 text-accent ring-accent/30",
  revoked: "bg-destructive/15 text-destructive ring-destructive/30",
  banned: "bg-destructive/15 text-destructive ring-destructive/30",
}

function fmtDate(s: string | null) {
  if (!s) return "—"
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

export function KeysManager({ keys, productOptions }: { keys: AdminKeyRow[]; productOptions: ProductOption[] }) {
  const [q, setQ] = useState("")
  const [status, setStatus] = useState("all")
  const [copied, setCopied] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [msg, setMsg] = useState<string | null>(null)

  // generate form state
  const [genProduct, setGenProduct] = useState("")
  const [genTier, setGenTier] = useState("")
  const [genCount, setGenCount] = useState(5)

  const statuses = useMemo(() => ["all", ...Array.from(new Set(keys.map((k) => k.status)))], [keys])
  const tiersForProduct = productOptions.find((p) => p.id === genProduct)?.tiers ?? []

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return keys.filter((k) => {
      if (status !== "all" && k.status !== status) return false
      if (
        s &&
        !k.key.toLowerCase().includes(s) &&
        !(k.ownerEmail ?? "").toLowerCase().includes(s) &&
        !(k.productName ?? "").toLowerCase().includes(s)
      )
        return false
      return true
    })
  }, [q, status, keys])

  function copy(k: string) {
    navigator.clipboard?.writeText(k)
    setCopied(k)
    setTimeout(() => setCopied(null), 1500)
  }

  function run(fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) {
    startTransition(async () => {
      const res = await fn()
      setMsg(res.ok ? (res as any).message : (res as any).error)
      setTimeout(() => setMsg(null), 3000)
    })
  }

  const counts = {
    total: keys.length,
    available: keys.filter((k) => k.status === "available").length,
    sold: keys.filter((k) => k.status === "sold" || k.status === "active").length,
    revoked: keys.filter((k) => k.status === "revoked" || k.status === "banned").length,
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-black tracking-tight sm:text-3xl">License Keys</h1>
        <p className="text-sm text-muted-foreground">Generate stock, track activations, and revoke access.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total keys", value: counts.total },
          { label: "Available", value: counts.available },
          { label: "Sold / active", value: counts.sold },
          { label: "Revoked", value: counts.revoked },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-border/60 bg-card/60 p-4">
            <p className="font-mono text-2xl font-bold tabular-nums">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {/* generate keys */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <div className="mb-4 flex items-center gap-2">
          <Plus className="size-5 text-primary" />
          <h2 className="font-display text-lg font-bold">Generate keys</h2>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Product</span>
            <select
              value={genProduct}
              onChange={(e) => {
                setGenProduct(e.target.value)
                setGenTier("")
              }}
              className="h-10 w-full rounded-lg border border-border/60 bg-background/60 px-3 text-sm outline-none focus:border-primary/60"
            >
              <option value="">Select product…</option>
              {productOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex-1">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Plan</span>
            <select
              value={genTier}
              onChange={(e) => setGenTier(e.target.value)}
              disabled={!genProduct}
              className="h-10 w-full rounded-lg border border-border/60 bg-background/60 px-3 text-sm outline-none focus:border-primary/60 disabled:opacity-50"
            >
              <option value="">Select plan…</option>
              {tiersForProduct.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label className="w-full sm:w-28">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Quantity</span>
            <input
              type="number"
              min={1}
              max={50}
              value={genCount}
              onChange={(e) => setGenCount(Number(e.target.value))}
              className="h-10 w-full rounded-lg border border-border/60 bg-background/60 px-3 text-sm outline-none focus:border-primary/60"
            />
          </label>
          <button
            disabled={!genProduct || !genTier || pending}
            onClick={() => run(() => generateKeys(genProduct, genTier, genCount))}
            className="flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50 glow-purple"
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            Generate
          </button>
        </div>
        {msg && <p className="mt-3 text-sm text-primary">{msg}</p>}
      </div>

      {/* keys table */}
      <div className="rounded-2xl border border-border/60 bg-card/60">
        <div className="flex flex-wrap items-center gap-3 border-b border-border/60 px-5 py-4">
          <KeyRound className="size-5 text-primary" />
          <h2 className="font-display text-lg font-bold">All keys</h2>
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
                placeholder="Key, owner, product…"
                className="h-9 w-full rounded-lg border border-border/60 bg-background/60 pl-9 pr-3 text-sm outline-none focus:border-primary/60"
              />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-medium">Key</th>
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-5 py-3 font-medium">Owner</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Expires</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">
                    No keys found.
                  </td>
                </tr>
              ) : (
                filtered.map((k) => {
                  const revoked = k.status === "revoked" || k.status === "banned"
                  return (
                    <tr key={k.id} className="border-b border-border/40 transition-colors last:border-0 hover:bg-secondary/30">
                      <td className="px-5 py-3">
                        <button
                          onClick={() => copy(k.key)}
                          className="flex items-center gap-1.5 font-mono text-xs transition-colors hover:text-primary"
                          title="Copy key"
                        >
                          {copied === k.key ? <Check className="size-3 text-chart-2" /> : <Copy className="size-3" />}
                          {k.key}
                        </button>
                      </td>
                      <td className="px-5 py-3">
                        <p className="truncate font-medium">{k.productName ?? "—"}</p>
                        <p className="text-xs text-muted-foreground">{k.tierName ?? ""}</p>
                      </td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{k.ownerEmail ?? "Unassigned"}</td>
                      <td className="px-5 py-3">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1",
                            statusStyles[k.status] ?? "bg-secondary text-muted-foreground ring-border",
                          )}
                        >
                          {k.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">
                        {k.expiresAt ? fmtDate(k.expiresAt) : "Lifetime"}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            disabled={pending || !k.hwid}
                            onClick={() => run(() => resetKeyHwid(k.id))}
                            className="flex items-center gap-1 rounded-md border border-border/60 px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                            title="Reset HWID"
                          >
                            <RefreshCw className="size-3" /> HWID
                          </button>
                          <button
                            disabled={pending || revoked}
                            onClick={() => run(() => revokeKey(k.id))}
                            className="flex items-center gap-1 rounded-md border border-destructive/40 px-2 py-1 text-xs text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-40"
                            title="Revoke key"
                          >
                            <Ban className="size-3" /> Revoke
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
