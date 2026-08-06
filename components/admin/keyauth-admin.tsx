"use client"

import { useState, useTransition, useEffect } from "react"
import {
  Shield,
  Terminal,
  Activity,
  KeyRound,
  Ban,
  Plus,
  Copy,
  Check,
  Eye,
  EyeOff,
  RefreshCw,
  X,
  Clock,
  Cpu,
  Loader2,
  ChevronRight,
  Wand2,
  Download,
  Package,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  createKeyAuthApp,
  updateKeyAuthApp,
  regenerateKeyAuthApiKey,
  deleteKeyAuthApp,
  generateKeyAuthKeys,
} from "@/app/actions/keyauth"
import type {
  KeyAuthApp,
  KeyAuthOverview,
  KeyAuthActivation,
  KeyAuthDuration,
  StockableProduct,
} from "@/lib/keyauth-queries"

const STATUS_STYLES: Record<string, string> = {
  active: "bg-chart-2/15 text-chart-2 ring-chart-2/30",
  maintenance: "bg-accent/15 text-accent ring-accent/30",
  disabled: "bg-muted text-muted-foreground ring-border",
}

export function KeyAuthAdmin({
  apps,
  overview,
  products,
}: {
  apps: KeyAuthApp[]
  overview: KeyAuthOverview
  products: StockableProduct[]
}) {
  const [selected, setSelected] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const selectedApp = apps.find((a) => a.id === selected) ?? null

  const stats = [
    { label: "Applications", value: overview.appCount, icon: Terminal, tone: "text-primary" },
    {
      label: "Activations (24h)",
      value: overview.activations24h,
      icon: Activity,
      tone: "text-accent",
      sub: `${overview.successRate}% success`,
    },
    { label: "Active sessions", value: overview.activeSessions, icon: KeyRound, tone: "text-chart-2" },
    { label: "Bans", value: overview.totalBans, icon: Ban, tone: "text-destructive" },
  ]

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/15 via-card to-card p-6">
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/25 blur-3xl" aria-hidden />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent shadow-lg glow-purple">
              <Shield className="size-6 text-primary-foreground" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-black tracking-tight">
                The<span className="text-gradient">PlugKey</span> applications
              </h1>
              <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                Each app represents one piece of software you license. Embed the API key in your client to enable HWID
                binding, session tokens, rate limits and anti-abuse rules.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-chart-2/10 px-3 py-1.5 text-xs font-semibold text-chart-2 ring-1 ring-chart-2/30">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-chart-2 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-chart-2" />
              </span>
              Online
            </span>
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 glow-purple"
            >
              <Plus className="size-4" /> Create app
            </button>
          </div>
        </div>

        {/* Stat strip */}
        <div className="relative mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl border border-border/60 bg-background/50 p-3 backdrop-blur">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {s.label}
                </span>
                <s.icon className={cn("size-4", s.tone)} />
              </div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{s.value.toLocaleString()}</div>
              {s.sub && <div className="text-[10px] text-muted-foreground">{s.sub}</div>}
            </div>
          ))}
        </div>
      </div>

      {/* Apps grid */}
      {apps.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/60 bg-card/40 p-10 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/30">
            <Terminal className="size-7 text-primary" />
          </span>
          <h3 className="mt-4 font-display text-lg font-bold">Create your first ThePlugKey app</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Apps are containers for your licensed software. Each gets a unique API key your client embeds. Activations,
            sessions and bans are tracked per app.
          </p>
          <button
            onClick={() => setCreateOpen(true)}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 glow-purple"
          >
            <Plus className="size-4" /> Create your first app
          </button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {apps.map((app) => (
            <AppCard key={app.id} app={app} onSelect={() => setSelected(app.id)} />
          ))}
        </div>
      )}

      {selectedApp && <AppDetailDrawer app={selectedApp} products={products} onClose={() => setSelected(null)} />}
      {createOpen && <CreateAppDialog onClose={() => setCreateOpen(false)} />}
    </div>
  )
}

function AppCard({ app, onSelect }: { app: KeyAuthApp; onSelect: () => void }) {
  return (
    <button
      onClick={onSelect}
      className="group flex flex-col rounded-2xl border border-border/60 bg-card/60 p-4 text-left transition-all hover:border-primary/40 hover:bg-card"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
            <Shield className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="truncate font-semibold">{app.name}</div>
            <div className="truncate font-mono text-[11px] text-muted-foreground">{app.slug}</div>
          </div>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ring-1",
            STATUS_STYLES[app.status] ?? STATUS_STYLES.disabled,
          )}
        >
          {app.status}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <Stat label="version" value={`v${app.version}`} />
        <Stat label="acts 24h" value={app.activations24h.toLocaleString()} tone="text-primary" />
        <Stat label="keys bound" value={app.keysBound.toLocaleString()} tone="text-chart-2" />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {app.hwidLock && <Chip icon={KeyRound} label="HWID" tone="primary" />}
        <Chip icon={Activity} label={`${app.maxSessions} session${app.maxSessions === 1 ? "" : "s"}`} />
        <Chip label={`${Math.round(app.sessionTtlSeconds / 60)}m TTL`} />
        {app.durationCount > 0 && <Chip icon={Clock} label={`${app.durationCount} tiers`} tone="accent" />}
      </div>

      <div className="mt-3 flex items-center justify-end text-xs font-medium text-muted-foreground transition-colors group-hover:text-primary">
        Manage <ChevronRight className="size-3.5" />
      </div>
    </button>
  )
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-border/40 bg-background/40 p-2 text-center">
      <div className={cn("font-mono text-sm font-bold tabular-nums", tone)}>{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  )
}

function Chip({ icon: Icon, label, tone }: { icon?: any; label: string; tone?: "primary" | "accent" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
        tone === "primary"
          ? "border-primary/30 text-primary"
          : tone === "accent"
            ? "border-accent/30 text-accent"
            : "border-border/60 text-muted-foreground",
      )}
    >
      {Icon && <Icon className="size-2.5" />}
      {label}
    </span>
  )
}

/* -------------------- Detail drawer -------------------- */

function AppDetailDrawer({
  app,
  products,
  onClose,
}: {
  app: KeyAuthApp
  products: StockableProduct[]
  onClose: () => void
}) {
  const [showKey, setShowKey] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const [msg, setMsg] = useState<string | null>(null)
  const [detail, setDetail] = useState<{ activations: KeyAuthActivation[]; durations: KeyAuthDuration[] } | null>(null)

  useEffect(() => {
    let active = true
    fetch(`/api/admin/keyauth/${app.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (active) setDetail(d)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [app.id])

  const copy = (text: string, what: string) => {
    navigator.clipboard.writeText(text)
    setCopied(what)
    setTimeout(() => setCopied(null), 1500)
  }

  const snippet = `// ThePlugKey client init
const PLUGKEY_APP = "${app.slug}";
const PLUGKEY_API = "${app.apiKey}";

await fetch("https://the-plug.uk/api/keyauth/activate", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    app: PLUGKEY_APP,
    api_key: PLUGKEY_API,
    key: userLicenseKey,
    hwid: machineId,
  }),
});`

  function setStatus(status: "active" | "maintenance" | "disabled") {
    setMsg(null)
    start(async () => {
      const res = await updateKeyAuthApp(app.id, { status })
      setMsg(res.ok ? res.message ?? "Updated" : res.error)
    })
  }
  function regen() {
    if (!confirm("Regenerate the API key? Your client will stop working until you update it.")) return
    start(async () => {
      const res = await regenerateKeyAuthApiKey(app.id)
      setMsg(res.ok ? res.message ?? "Regenerated" : res.error)
    })
  }
  function remove() {
    if (!confirm(`Delete "${app.name}"? License keys will be unbound. This cannot be undone.`)) return
    start(async () => {
      const res = await deleteKeyAuthApp(app.id)
      if (res.ok) onClose()
      else setMsg(res.error)
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="h-full w-full max-w-xl overflow-y-auto border-l border-border/60 bg-background p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30">
              <Shield className="size-5" />
            </span>
            <div>
              <h2 className="font-display text-xl font-black">{app.name}</h2>
              <p className="font-mono text-xs text-muted-foreground">{app.slug}</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
            <X className="size-5" />
          </button>
        </div>

        {msg && (
          <div className="mt-4 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-primary">{msg}</div>
        )}

        {/* status */}
        <div className="mt-5 flex items-center gap-2">
          {(["active", "maintenance", "disabled"] as const).map((s) => (
            <button
              key={s}
              disabled={pending}
              onClick={() => setStatus(s)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ring-1 transition-colors disabled:opacity-50",
                app.status === s ? STATUS_STYLES[s] : "text-muted-foreground ring-border/60 hover:text-foreground",
              )}
            >
              {s}
            </button>
          ))}
        </div>

        {/* API key */}
        <div className="mt-5 rounded-xl border border-border/60 bg-card/60 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">API key</span>
            <div className="flex items-center gap-1">
              <button onClick={() => setShowKey((v) => !v)} className="rounded p-1 text-muted-foreground hover:text-foreground" title={showKey ? "Hide" : "Reveal"}>
                {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
              <button onClick={() => copy(app.apiKey, "key")} className="rounded p-1 text-muted-foreground hover:text-foreground" title="Copy">
                {copied === "key" ? <Check className="size-4 text-chart-2" /> : <Copy className="size-4" />}
              </button>
              <button onClick={regen} disabled={pending} className="rounded p-1 text-muted-foreground hover:text-destructive disabled:opacity-50" title="Regenerate">
                <RefreshCw className={cn("size-4", pending && "animate-spin")} />
              </button>
            </div>
          </div>
          <code className="mt-2 block break-all rounded-lg border border-border/40 bg-background/60 px-3 py-2 font-mono text-xs">
            {showKey ? app.apiKey : "•".repeat(Math.min(app.apiKey.length, 40))}
          </code>
        </div>

        {/* settings grid */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Info label="HWID lock" value={app.hwidLock ? "Enabled" : "Off"} />
          <Info label="Session TTL" value={`${Math.round(app.sessionTtlSeconds / 60)} min`} />
          <Info label="Max sessions / key" value={String(app.maxSessions)} />
          <Info label="Lockout" value={`${app.maxFailedAttempts} fails / ${app.lockoutMinutes}m`} />
        </div>

        {/* duration tiers */}
        <div className="mt-5">
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <Clock className="size-4 text-accent" /> Duration tiers
          </h3>
          {!detail ? (
            <Loading />
          ) : detail.durations.length === 0 ? (
            <p className="text-xs text-muted-foreground">No duration tiers configured.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {detail.durations.map((d) => (
                <span
                  key={d.id}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-medium ring-1",
                    d.enabled ? "bg-accent/10 text-accent ring-accent/30" : "text-muted-foreground ring-border/60 line-through",
                  )}
                >
                  {d.name}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* generate keys */}
        <GenerateKeysCard app={app} products={products} durations={detail?.durations ?? null} />

        {/* integration snippet */}
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold">
              <Cpu className="size-4 text-primary" /> Integration snippet
            </h3>
            <button onClick={() => copy(snippet, "snippet")} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
              {copied === "snippet" ? <Check className="size-3.5 text-chart-2" /> : <Copy className="size-3.5" />} Copy
            </button>
          </div>
          <pre className="overflow-x-auto rounded-xl border border-border/40 bg-background/60 p-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
            {snippet}
          </pre>
        </div>

        {/* recent activations */}
        <div className="mt-5">
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <Activity className="size-4 text-chart-2" /> Recent activations
          </h3>
          {!detail ? (
            <Loading />
          ) : detail.activations.length === 0 ? (
            <p className="text-xs text-muted-foreground">No activations recorded yet.</p>
          ) : (
            <ul className="space-y-1.5">
              {detail.activations.map((a) => (
                <li
                  key={a.id}
                  className={cn(
                    "flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs",
                    a.success ? "border-chart-2/30 bg-chart-2/5" : "border-destructive/30 bg-destructive/5",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full",
                      a.success ? "bg-chart-2/20 text-chart-2" : "bg-destructive/20 text-destructive",
                    )}
                  >
                    {a.success ? <Check className="size-2.5" /> : <X className="size-2.5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-semibold">{a.action}</span>
                      <span className="text-muted-foreground">· {a.reason ?? "—"}</span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-x-2 font-mono text-[10px] text-muted-foreground">
                      {a.keyText && <span className="truncate">{a.keyText}</span>}
                      {a.hwid && <span>HWID {a.hwid.slice(0, 10)}…</span>}
                      <span>{new Date(a.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          onClick={remove}
          disabled={pending}
          className="mt-6 inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-2 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
        >
          <Ban className="size-3.5" /> Delete application
        </button>
      </div>
    </div>
  )
}

/* -------------------- Generate keys -------------------- */

function GenerateKeysCard({
  app,
  products,
  durations,
}: {
  app: KeyAuthApp
  products: StockableProduct[]
  durations: KeyAuthDuration[] | null
}) {
  const [count, setCount] = useState(10)
  const [prefix, setPrefix] = useState(app.slug.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12) || "THEPLUG")
  const [durationId, setDurationId] = useState<string>("none")
  const [productId, setProductId] = useState<string>(products[0]?.id ?? "")
  const [tierId, setTierId] = useState<string>(products[0]?.tiers[0]?.id ?? "")
  const [pending, start] = useTransition()
  const [result, setResult] = useState<string[] | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [copiedAll, setCopiedAll] = useState(false)

  const selectedProduct = products.find((p) => p.id === productId) ?? null
  const canGenerate = !!selectedProduct && selectedProduct.tiers.length > 0 && !!tierId
  const durationDays =
    durationId === "none"
      ? null
      : (durations?.find((d) => d.id === durationId)?.isLifetime
          ? null
          : durations?.find((d) => d.id === durationId)?.durationDays ?? null)

  function generate() {
    setMsg(null)
    setResult(null)
    start(async () => {
      const res = await generateKeyAuthKeys({
        appId: app.id,
        count,
        prefix,
        durationDays,
        productId,
        tierId,
      })
      if (res.ok) {
        setResult(res.keys)
        setMsg(res.message)
      } else {
        setMsg(res.error)
      }
    })
  }

  function copyAll() {
    if (!result) return
    navigator.clipboard.writeText(result.join("\n"))
    setCopiedAll(true)
    setTimeout(() => setCopiedAll(false), 1500)
  }

  function downloadTxt() {
    if (!result) return
    const blob = new Blob([result.join("\n")], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${app.slug}-keys-${Date.now()}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mt-5 rounded-xl border border-primary/30 bg-primary/5 p-4">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold">
        <Wand2 className="size-4 text-primary" /> Generate keys
      </h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Mint license keys bound to this app and stock them into a product, so buyers receive one automatically at
        checkout.
      </p>

      {products.length === 0 && (
        <p className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          Create a product with at least one pricing plan first — every key must belong to a product.
        </p>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-muted-foreground">How many (max 500)</span>
          <input
            type="number"
            min={1}
            max={500}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(500, Number(e.target.value) || 1)))}
            className="w-full rounded-lg border border-border/60 bg-card px-3 py-2 text-sm outline-none focus:border-primary/60"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Prefix</span>
          <input
            value={prefix}
            onChange={(e) => setPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12))}
            className="w-full rounded-lg border border-border/60 bg-card px-3 py-2 font-mono text-sm outline-none focus:border-primary/60"
          />
        </label>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Duration tier</span>
          <select
            value={durationId}
            onChange={(e) => setDurationId(e.target.value)}
            className="w-full rounded-lg border border-border/60 bg-card px-3 py-2 text-sm outline-none focus:border-primary/60"
          >
            <option value="none">No expiry (set on activation)</option>
            {(durations ?? [])
              .filter((d) => d.enabled)
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Stock into product</span>
          <select
            value={productId}
            disabled={products.length === 0}
            onChange={(e) => {
              setProductId(e.target.value)
              const p = products.find((x) => x.id === e.target.value)
              setTierId(p?.tiers[0]?.id ?? "")
            }}
            className="w-full rounded-lg border border-border/60 bg-card px-3 py-2 text-sm outline-none focus:border-primary/60 disabled:opacity-50"
          >
            {products.length === 0 && <option value="">No products yet</option>}
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {selectedProduct && (
        <label className="mt-3 block">
          <span className="mb-1 flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <Package className="size-3" /> Plan for {selectedProduct.name}
          </span>
          {selectedProduct.tiers.length === 0 ? (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              This product has no pricing plans yet. Add one in the product editor first.
            </p>
          ) : (
            <select
              value={tierId}
              onChange={(e) => setTierId(e.target.value)}
              className="w-full rounded-lg border border-border/60 bg-card px-3 py-2 text-sm outline-none focus:border-primary/60"
            >
              {selectedProduct.tiers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </label>
      )}

      <button
        onClick={generate}
        disabled={pending || !canGenerate}
        className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50 glow-purple"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
        Generate {count} key{count === 1 ? "" : "s"}
      </button>

      {msg && (
        <div className="mt-3 rounded-lg border border-chart-2/30 bg-chart-2/10 px-3 py-2 text-xs text-chart-2">{msg}</div>
      )}

      {result && result.length > 0 && (
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground">{result.length} keys generated</span>
            <div className="flex items-center gap-2">
              <button onClick={copyAll} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                {copiedAll ? <Check className="size-3.5 text-chart-2" /> : <Copy className="size-3.5" />} Copy all
              </button>
              <button onClick={downloadTxt} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                <Download className="size-3.5" /> .txt
              </button>
            </div>
          </div>
          <pre className="max-h-40 overflow-y-auto rounded-lg border border-border/40 bg-background/60 p-3 font-mono text-[11px] leading-relaxed">
            {result.join("\n")}
          </pre>
        </div>
      )}
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card/60 p-3">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm font-semibold">{value}</div>
    </div>
  )
}

function Loading() {
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <Loader2 className="size-3.5 animate-spin" /> Loading…
    </div>
  )
}

/* -------------------- Create dialog -------------------- */

function CreateAppDialog({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [version, setVersion] = useState("1.0.0")
  const [hwidLock, setHwidLock] = useState(true)
  const [ttlMin, setTtlMin] = useState(60)
  const [maxSessions, setMaxSessions] = useState(1)
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function submit() {
    setError(null)
    start(async () => {
      const res = await createKeyAuthApp({
        name,
        description,
        version,
        hwidLock,
        sessionTtlSeconds: ttlMin * 60,
        maxSessions,
      })
      if (res.ok) onClose()
      else setError(res.error)
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-2xl border border-border/60 bg-background p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-black">Create ThePlugKey application</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
            <X className="size-5" />
          </button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          One app = one piece of software you license. You get an API key to embed in your client.
        </p>

        {error && <div className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</div>}

        <div className="mt-4 space-y-3">
          <Field label="Name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Cool Tool"
              maxLength={80}
              className="w-full rounded-lg border border-border/60 bg-card px-3 py-2 text-sm outline-none focus:border-primary/60"
            />
          </Field>
          <Field label="Description (optional)">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              maxLength={300}
              className="w-full resize-none rounded-lg border border-border/60 bg-card px-3 py-2 text-sm outline-none focus:border-primary/60"
            />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Version">
              <input
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-full rounded-lg border border-border/60 bg-card px-3 py-2 text-sm outline-none focus:border-primary/60"
              />
            </Field>
            <Field label="TTL (min)">
              <input
                type="number"
                min={1}
                value={ttlMin}
                onChange={(e) => setTtlMin(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-lg border border-border/60 bg-card px-3 py-2 text-sm outline-none focus:border-primary/60"
              />
            </Field>
            <Field label="Max sessions">
              <input
                type="number"
                min={1}
                value={maxSessions}
                onChange={(e) => setMaxSessions(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-lg border border-border/60 bg-card px-3 py-2 text-sm outline-none focus:border-primary/60"
              />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={hwidLock} onChange={(e) => setHwidLock(e.target.checked)} className="size-4 accent-[var(--color-primary)]" />
            Enable HWID lock (bind keys to one machine)
          </label>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={pending || !name.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50 glow-purple"
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Create app
          </button>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  )
}
