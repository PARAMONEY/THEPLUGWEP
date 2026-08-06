"use client"

import useSWR from "swr"
import { Users, ShoppingBag, Monitor, Smartphone, Tablet, Radio, ExternalLink, Globe2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { LiveGeoMap } from "@/components/admin/live-geo-map"
import type { PresenceSnapshot } from "@/lib/presence"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

const deviceIcon = { mobile: Smartphone, tablet: Tablet, desktop: Monitor }

function fmtDur(sec: number) {
  if (sec < 60) return `${sec}s`
  const m = Math.floor(sec / 60)
  if (m < 60) return `${m}m ${sec % 60}s`
  return `${Math.floor(m / 60)}h ${m % 60}m`
}

export function LiveVisitors() {
  const { data, isLoading } = useSWR<PresenceSnapshot>("/api/presence", fetcher, {
    refreshInterval: 4000,
    revalidateOnFocus: true,
  })

  const active = data?.active ?? 0
  const onCheckout = data?.onCheckout ?? 0
  const countries = data?.countries ?? 0
  const byDevice = data?.byDevice ?? { mobile: 0, tablet: 0, desktop: 0 }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-black tracking-tight sm:text-3xl">Live</h1>
          <p className="text-sm text-muted-foreground">Real-time visitors on your store right now.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-chart-2/40 bg-chart-2/10 px-3 py-1.5 text-xs font-medium text-chart-2">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-chart-2 opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-chart-2" />
          </span>
          Live · updates every 4s
        </span>
      </div>

      {/* hero live count */}
      <div className="grid gap-4 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/15 to-transparent p-6 lg:col-span-2">
          <div className="flex items-center gap-2 text-primary">
            <Radio className="size-4" />
            <span className="text-xs font-semibold uppercase tracking-wide">Active visitors</span>
          </div>
          <p className="mt-2 font-mono text-6xl font-black tabular-nums text-gradient">{active}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {active === 0 ? "No one browsing right now" : active === 1 ? "person on the site" : "people on the site"}
          </p>
        </div>

        <div className="grid grid-rows-2 gap-4">
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-accent/15 text-accent ring-1 ring-accent/30">
                <ShoppingBag className="size-4" />
              </span>
              <p className="font-mono text-2xl font-bold tabular-nums">{onCheckout}</p>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">In checkout now</p>
          </div>
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
                <Globe2 className="size-4" />
              </span>
              <p className="font-mono text-2xl font-bold tabular-nums">{countries}</p>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">Countries active</p>
          </div>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
            <Users className="size-4" />
          </span>
          <div className="mt-3 space-y-1.5">
            {(["desktop", "mobile", "tablet"] as const).map((d) => {
              const Icon = deviceIcon[d]
              return (
                <div key={d} className="flex items-center gap-2 text-sm">
                  <Icon className="size-3.5 text-muted-foreground" />
                  <span className="capitalize text-muted-foreground">{d}</span>
                  <span className="ml-auto font-mono font-semibold tabular-nums">{byDevice[d]}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* geo map */}
      <LiveGeoMap
        points={data?.geoPoints ?? []}
        countries={data?.topCountries ?? []}
        totalCountries={countries}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* live feed */}
        <div className="rounded-2xl border border-border/60 bg-card/60 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
            <h2 className="font-display text-lg font-bold">Live activity</h2>
            <span className="text-xs text-muted-foreground">{active} online</span>
          </div>
          <div className="max-h-[420px] divide-y divide-border/40 overflow-y-auto">
            {isLoading ? (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">Loading…</p>
            ) : !data?.visitors.length ? (
              <div className="px-5 py-14 text-center">
                <Radio className="mx-auto size-8 text-muted-foreground/50" />
                <p className="mt-3 text-sm text-muted-foreground">
                  No live visitors yet. Open the store in another tab to see it update.
                </p>
              </div>
            ) : (
              data.visitors.map((v) => {
                const Icon = deviceIcon[v.device]
                return (
                  <div key={v.id} className="flex items-center gap-3 px-5 py-3">
                    <span
                      className={cn(
                        "relative flex size-2.5 shrink-0",
                        v.isCheckout ? "text-accent" : "text-chart-2",
                      )}
                    >
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-60" />
                      <span className="relative inline-flex size-2.5 rounded-full bg-current" />
                    </span>
                    <Icon className="size-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{v.title || v.path}</p>
                      <p className="truncate font-mono text-xs text-muted-foreground">{v.path}</p>
                    </div>
                    {v.isCheckout && (
                      <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold uppercase text-accent ring-1 ring-accent/30">
                        Checkout
                      </span>
                    )}
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-xs tabular-nums text-muted-foreground">{fmtDur(v.durationSec)}</p>
                      <p className="text-[10px] text-muted-foreground/70">
                        {v.countryName || v.country ? (
                          <>
                            {[v.city, v.countryName || v.country].filter(Boolean).join(", ")} · {v.referrer}
                          </>
                        ) : (
                          <>from {v.referrer}</>
                        )}
                      </p>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* top pages + referrers */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
            <h2 className="font-display text-lg font-bold">Top active pages</h2>
            <p className="mb-3 text-xs text-muted-foreground">Where visitors are right now</p>
            {!data?.topPages.length ? (
              <p className="text-sm text-muted-foreground">—</p>
            ) : (
              <ul className="space-y-2.5">
                {data.topPages.map((p) => (
                  <li key={p.path} className="flex items-center gap-2 text-sm">
                    <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{p.title || p.path}</span>
                    <span className="ml-auto font-mono text-xs font-semibold tabular-nums text-primary">{p.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
            <h2 className="font-display text-lg font-bold">Traffic sources</h2>
            <p className="mb-3 text-xs text-muted-foreground">Live referrers</p>
            {!data?.topReferrers.length ? (
              <p className="text-sm text-muted-foreground">—</p>
            ) : (
              <ul className="space-y-2.5">
                {data.topReferrers.map((r) => (
                  <li key={r.referrer} className="flex items-center gap-2 text-sm">
                    <span className="truncate capitalize">{r.referrer}</span>
                    <span className="ml-auto font-mono text-xs font-semibold tabular-nums text-muted-foreground">
                      {r.count}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
