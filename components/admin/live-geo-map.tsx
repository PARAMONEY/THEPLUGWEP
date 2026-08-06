"use client"

import { useState } from "react"
import { ComposableMap, Geographies, Geography, Marker, ZoomableGroup } from "react-simple-maps"
import { Globe2 } from "lucide-react"
import type { GeoPoint, CountryCount } from "@/lib/presence"

const GEO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json"

type HoverInfo = { x: number; y: number; label: string; count: number } | null

export function LiveGeoMap({
  points,
  countries,
  totalCountries,
}: {
  points: GeoPoint[]
  countries: CountryCount[]
  totalCountries: number
}) {
  const [hover, setHover] = useState<HoverInfo>(null)
  const maxCount = Math.max(1, ...points.map((p) => p.count))

  return (
    <div className="rounded-2xl border border-border/60 bg-card/60">
      <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
        <div className="flex items-center gap-2">
          <Globe2 className="size-4 text-primary" />
          <h2 className="font-display text-lg font-bold">Live locations</h2>
        </div>
        <span className="text-xs text-muted-foreground">
          {totalCountries} {totalCountries === 1 ? "country" : "countries"} active
        </span>
      </div>

      <div className="grid gap-0 lg:grid-cols-[1fr_240px]">
        {/* Map */}
        <div className="relative min-h-[340px] overflow-hidden rounded-bl-2xl lg:rounded-bl-2xl">
          <ComposableMap
            projection="geoMercator"
            projectionConfig={{ scale: 120 }}
            width={800}
            height={400}
            style={{ width: "100%", height: "auto" }}
          >
            <ZoomableGroup center={[0, 20]} zoom={1} maxZoom={8}>
              <Geographies geography={GEO_URL}>
                {({ geographies }) =>
                  geographies.map((geo) => (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      fill="var(--muted)"
                      stroke="var(--border)"
                      strokeWidth={0.4}
                      style={{
                        default: { outline: "none" },
                        hover: { fill: "var(--muted)", outline: "none" },
                        pressed: { outline: "none" },
                      }}
                    />
                  ))
                }
              </Geographies>

              {points.map((p, i) => {
                const r = 3 + (p.count / maxCount) * 7
                const color = p.isCheckout ? "var(--accent)" : "var(--primary)"
                const label = [p.city, p.country].filter(Boolean).join(", ") || "Unknown"
                return (
                  <Marker
                    key={`${p.lat},${p.lng},${i}`}
                    coordinates={[p.lng, p.lat]}
                    onMouseEnter={(e) =>
                      setHover({ x: e.clientX, y: e.clientY, label, count: p.count })
                    }
                    onMouseMove={(e) =>
                      setHover({ x: e.clientX, y: e.clientY, label, count: p.count })
                    }
                    onMouseLeave={() => setHover(null)}
                  >
                    <circle r={r + 4} fill={color} opacity={0.18}>
                      <animate attributeName="r" from={r} to={r + 8} dur="1.6s" repeatCount="indefinite" />
                      <animate attributeName="opacity" from="0.35" to="0" dur="1.6s" repeatCount="indefinite" />
                    </circle>
                    <circle r={r} fill={color} stroke="var(--background)" strokeWidth={0.8} />
                  </Marker>
                )
              })}
            </ZoomableGroup>
          </ComposableMap>

          {points.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
              <Globe2 className="size-8 text-muted-foreground/50" />
              <p className="max-w-xs text-sm text-muted-foreground">
                No located visitors right now. Points appear as people browse.
              </p>
            </div>
          )}
        </div>

        {/* Country leaderboard */}
        <div className="border-t border-border/60 p-4 lg:border-l lg:border-t-0">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Top countries</p>
          {countries.length === 0 ? (
            <p className="text-sm text-muted-foreground">—</p>
          ) : (
            <ul className="space-y-2.5">
              {countries.map((c) => {
                const max = Math.max(1, ...countries.map((x) => x.count))
                return (
                  <li key={c.code} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="flex items-center gap-1.5 truncate">
                        <span className="font-mono text-[10px] font-bold text-muted-foreground">{c.code}</span>
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-primary">{c.count}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${(c.count / max) * 100}%` }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      {hover && (
        <div
          className="pointer-events-none fixed z-50 rounded-lg border border-border/70 bg-popover px-2.5 py-1.5 text-xs shadow-xl"
          style={{ left: hover.x + 12, top: hover.y + 12 }}
        >
          <p className="font-semibold">{hover.label}</p>
          <p className="text-muted-foreground">
            {hover.count} {hover.count === 1 ? "visitor" : "visitors"}
          </p>
        </div>
      )}
    </div>
  )
}
