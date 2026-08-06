import "server-only"

// ---------------------------------------------------------------------------
// In-memory live-visitor presence store.
// Live presence is inherently ephemeral, so an in-process store is the right
// tool: no schema/migration needed, and stale sessions self-expire.
// Persisted across hot reloads via globalThis so the dev server keeps state.
// ---------------------------------------------------------------------------

export type Visitor = {
  id: string
  path: string
  title: string | null
  referrer: string | null
  device: "mobile" | "tablet" | "desktop"
  firstSeen: number
  lastSeen: number
  isCheckout: boolean
  country: string | null
  countryName: string | null
  city: string | null
  lat: number | null
  lng: number | null
}

type Store = { visitors: Map<string, Visitor> }

const g = globalThis as unknown as { __plugPresence?: Store }
const store: Store = g.__plugPresence ?? { visitors: new Map() }
if (!g.__plugPresence) g.__plugPresence = store

// A visitor is "live" if seen within this window.
const ACTIVE_WINDOW_MS = 30_000

export function heartbeat(input: {
  id: string
  path: string
  title?: string | null
  referrer?: string | null
  device?: Visitor["device"]
  country?: string | null
  countryName?: string | null
  city?: string | null
  lat?: number | null
  lng?: number | null
}) {
  const now = Date.now()
  const existing = store.visitors.get(input.id)
  const path = input.path || "/"
  store.visitors.set(input.id, {
    id: input.id,
    path,
    title: input.title ?? existing?.title ?? null,
    referrer: input.referrer ?? existing?.referrer ?? null,
    device: input.device ?? existing?.device ?? "desktop",
    firstSeen: existing?.firstSeen ?? now,
    lastSeen: now,
    isCheckout: path.startsWith("/checkout"),
    country: input.country ?? existing?.country ?? null,
    countryName: input.countryName ?? existing?.countryName ?? null,
    city: input.city ?? existing?.city ?? null,
    lat: input.lat ?? existing?.lat ?? null,
    lng: input.lng ?? existing?.lng ?? null,
  })
  prune(now)
}

function prune(now = Date.now()) {
  for (const [id, v] of store.visitors) {
    if (now - v.lastSeen > ACTIVE_WINDOW_MS) store.visitors.delete(id)
  }
}

export type GeoPoint = {
  lat: number
  lng: number
  count: number
  isCheckout: boolean
  country: string | null
  city: string | null
}

export type CountryCount = {
  code: string
  name: string
  count: number
}

export type PresenceSnapshot = {
  active: number
  onCheckout: number
  countries: number
  byDevice: { mobile: number; tablet: number; desktop: number }
  topPages: { path: string; title: string | null; count: number }[]
  topReferrers: { referrer: string; count: number }[]
  topCountries: CountryCount[]
  geoPoints: GeoPoint[]
  visitors: {
    id: string
    path: string
    title: string | null
    referrer: string | null
    device: Visitor["device"]
    durationSec: number
    isCheckout: boolean
    country: string | null
    countryName: string | null
    city: string | null
  }[]
}

export function snapshot(): PresenceSnapshot {
  const now = Date.now()
  prune(now)
  const list = [...store.visitors.values()].sort((a, b) => b.lastSeen - a.lastSeen)

  const byDevice = { mobile: 0, tablet: 0, desktop: 0 }
  const pageMap = new Map<string, { title: string | null; count: number }>()
  const refMap = new Map<string, number>()
  const countryMap = new Map<string, { name: string; count: number }>()
  // Cluster nearby coordinates into single markers (rounded to ~1 degree).
  const geoMap = new Map<string, GeoPoint>()

  for (const v of list) {
    byDevice[v.device]++
    const pg = pageMap.get(v.path) ?? { title: v.title, count: 0 }
    pg.count++
    pageMap.set(v.path, pg)
    const ref = normalizeRef(v.referrer)
    refMap.set(ref, (refMap.get(ref) ?? 0) + 1)

    if (v.country) {
      const c = countryMap.get(v.country) ?? { name: v.countryName ?? v.country, count: 0 }
      c.count++
      countryMap.set(v.country, c)
    }

    if (v.lat != null && v.lng != null) {
      const key = `${v.lat.toFixed(1)},${v.lng.toFixed(1)}`
      const existing = geoMap.get(key)
      if (existing) {
        existing.count++
        existing.isCheckout = existing.isCheckout || v.isCheckout
      } else {
        geoMap.set(key, {
          lat: v.lat,
          lng: v.lng,
          count: 1,
          isCheckout: v.isCheckout,
          country: v.countryName ?? v.country,
          city: v.city,
        })
      }
    }
  }

  return {
    active: list.length,
    onCheckout: list.filter((v) => v.isCheckout).length,
    countries: countryMap.size,
    byDevice,
    topPages: [...pageMap.entries()]
      .map(([path, v]) => ({ path, title: v.title, count: v.count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    topReferrers: [...refMap.entries()]
      .map(([referrer, count]) => ({ referrer, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    topCountries: [...countryMap.entries()]
      .map(([code, v]) => ({ code, name: v.name, count: v.count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    geoPoints: [...geoMap.values()].sort((a, b) => b.count - a.count),
    visitors: list.slice(0, 30).map((v) => ({
      id: v.id,
      path: v.path,
      title: v.title,
      referrer: normalizeRef(v.referrer),
      device: v.device,
      durationSec: Math.round((now - v.firstSeen) / 1000),
      isCheckout: v.isCheckout,
      country: v.country,
      countryName: v.countryName,
      city: v.city,
    })),
  }
}

function normalizeRef(ref: string | null): string {
  if (!ref) return "Direct"
  try {
    const u = new URL(ref)
    return u.hostname.replace(/^www\./, "") || "Direct"
  } catch {
    return "Direct"
  }
}
