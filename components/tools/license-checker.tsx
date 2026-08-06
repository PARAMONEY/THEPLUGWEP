"use client"

import { useState } from "react"
import { KeyRound, Loader2, CheckCircle2, XCircle, Clock } from "lucide-react"
import { checkLicenseKey, type KeyCheckResult } from "@/app/actions/tools"

const statusStyles: Record<string, string> = {
  available: "text-muted-foreground",
  sold: "text-primary",
  active: "text-emerald-400",
  expired: "text-amber-400",
  revoked: "text-red-400",
  banned: "text-red-400",
}

export function LicenseChecker() {
  const [key, setKey] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<KeyCheckResult | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setResult(null)
    const res = await checkLicenseKey(key)
    setResult(res)
    setLoading(false)
  }

  return (
    <div className="rounded-2xl border border-border/60 bg-card/50 p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30">
          <KeyRound className="size-5" />
        </span>
        <div>
          <h2 className="font-display text-lg font-bold">License Key Checker</h2>
          <p className="text-sm text-muted-foreground">Verify the status of any THE PLUG license key.</p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
        <input
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="THEPLUG-XXXXX-XXXXX-XXXXX-XXXXX"
          className="flex-1 rounded-xl border border-border/70 bg-background/60 px-4 py-3 font-mono text-sm uppercase tracking-wider outline-none transition-colors placeholder:normal-case placeholder:tracking-normal focus:border-primary"
        />
        <button
          type="submit"
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50 glow-purple"
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
          Check key
        </button>
      </form>

      {result && (
        <div className="mt-5 rounded-xl border border-border/60 bg-background/50 p-4">
          {result.ok ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-5 text-emerald-400" />
                <span className="font-semibold">Key found</span>
                <span
                  className={`ml-auto rounded-full bg-secondary/60 px-3 py-1 text-xs font-bold uppercase tracking-wide ${statusStyles[result.status] ?? "text-foreground"}`}
                >
                  {result.status}
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Product</dt>
                  <dd className="font-medium">{result.productName ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Plan</dt>
                  <dd className="font-medium">{result.tierName ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Activated</dt>
                  <dd className="font-medium">{result.activated ? "Yes" : "No"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Expires</dt>
                  <dd className="flex items-center gap-1 font-medium">
                    {result.expiresAt ? (
                      <>
                        <Clock className="size-3.5 text-muted-foreground" />
                        {new Date(result.expiresAt).toLocaleDateString()}
                      </>
                    ) : (
                      "Lifetime"
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm">
              <XCircle className="size-5 text-red-400" />
              <span>{result.error}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
