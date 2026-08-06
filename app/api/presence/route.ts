import { type NextRequest, NextResponse } from "next/server"
import { heartbeat, snapshot } from "@/lib/presence"
import { getAuthContext } from "@/lib/auth"
import { countryName, countryCentroid, devGeoForId } from "@/lib/geo"

export const dynamic = "force-dynamic"

// Public heartbeat — any visitor's browser pings this so we can count them live.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const id = String(body.id ?? "").slice(0, 64)
    if (!id) return NextResponse.json({ ok: false }, { status: 400 })

    // Geo from Vercel's edge IP headers (present in production).
    const h = req.headers
    const code = h.get("x-vercel-ip-country")
    const city = h.get("x-vercel-ip-city")
    const latHdr = h.get("x-vercel-ip-latitude")
    const lngHdr = h.get("x-vercel-ip-longitude")

    let country: string | null = code ? code.toUpperCase() : null
    let cName: string | null = code ? countryName(code) : null
    let cityName: string | null = city ? decodeURIComponent(city) : null
    let lat: number | null = latHdr ? Number.parseFloat(latHdr) : null
    let lng: number | null = lngHdr ? Number.parseFloat(lngHdr) : null

    // Fall back to a country centroid when only the country code is known.
    if (country && (lat == null || lng == null)) {
      const centroid = countryCentroid(country)
      if (centroid) [lng, lat] = centroid
    }

    // Local/preview has no edge geo headers — seed demo geo so the map renders.
    if (!country && process.env.NODE_ENV !== "production") {
      const demo = devGeoForId(id)
      country = demo.country
      cName = demo.countryName
      cityName = demo.city
      lat = demo.lat
      lng = demo.lng
    }

    heartbeat({
      id,
      path: String(body.path ?? "/").slice(0, 256),
      title: body.title ? String(body.title).slice(0, 200) : null,
      referrer: body.referrer ? String(body.referrer).slice(0, 300) : null,
      device: ["mobile", "tablet", "desktop"].includes(body.device) ? body.device : "desktop",
      country,
      countryName: cName,
      city: cityName,
      lat,
      lng,
    })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 })
  }
}

// Admin-only live snapshot.
export async function GET() {
  const { isAdmin } = await getAuthContext()
  if (!isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  return NextResponse.json(snapshot())
}
