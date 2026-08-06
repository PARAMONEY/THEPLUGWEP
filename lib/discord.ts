import "server-only"

/**
 * Discord announcement helper.
 *
 * Posts rich embeds to a Discord channel via an incoming webhook. The target
 * channel is whichever channel the webhook was created on, so no channel ID is
 * needed here. The webhook URL is stored as DISCORD_ANNOUNCE_WEBHOOK_URL.
 */

const BRAND_COLOR = 0x7c3aed // purple
const SALE_COLOR = 0xec4899 // pink/accent

export function isDiscordConfigured() {
  return Boolean(process.env.DISCORD_ANNOUNCE_WEBHOOK_URL)
}

type EmbedField = { name: string; value: string; inline?: boolean }

type Embed = {
  title?: string
  description?: string
  url?: string
  color?: number
  image?: { url: string }
  thumbnail?: { url: string }
  fields?: EmbedField[]
  footer?: { text: string }
  timestamp?: string
}

async function send(payload: { content?: string; embeds?: Embed[]; username?: string }) {
  const url = process.env.DISCORD_ANNOUNCE_WEBHOOK_URL
  if (!url) {
    console.log("[v0] Discord webhook not configured; skipping announcement")
    return { ok: false, error: "not_configured" as const }
  }
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "THE PLUG", ...payload }),
    })
    if (!res.ok) {
      const text = await res.text().catch(() => "")
      console.log("[v0] Discord webhook error:", res.status, text.slice(0, 200))
      return { ok: false, error: `http_${res.status}` as const }
    }
    return { ok: true as const }
  } catch (err) {
    console.log("[v0] Discord webhook fetch failed:", (err as Error).message)
    return { ok: false, error: "fetch_failed" as const }
  }
}

function fmtPrice(cents: number | null | undefined) {
  if (cents == null) return null
  return `$${(cents / 100).toFixed(2)}`
}

function absoluteUrl(path: string) {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "")
  if (!base) return path
  return `${base.replace(/\/$/, "")}${path}`
}

export type ProductAnnouncement = {
  name: string
  slug: string
  description?: string | null
  imageUrl?: string | null
  categoryName?: string | null
  priceCents?: number | null
  productType?: string | null
}

/** Announce a newly published product. */
export async function announceNewProduct(p: ProductAnnouncement) {
  const productUrl = absoluteUrl(`/product/${p.slug}`)
  const price = fmtPrice(p.priceCents)
  const fields: EmbedField[] = []
  if (p.categoryName) fields.push({ name: "Category", value: p.categoryName, inline: true })
  if (price) fields.push({ name: "Price", value: `from ${price}`, inline: true })
  if (p.productType) {
    const label =
      p.productType === "license_key" ? "License key" : p.productType === "digital_file" ? "Digital download" : "Digital"
    fields.push({ name: "Type", value: label, inline: true })
  }

  const embed: Embed = {
    title: p.name,
    url: productUrl,
    description: p.description?.slice(0, 300) || "A fresh drop just landed in the store.",
    color: BRAND_COLOR,
    fields,
    footer: { text: "THE PLUG · New release" },
    timestamp: new Date().toISOString(),
  }
  if (p.imageUrl) embed.image = { url: p.imageUrl }

  return send({
    content: "**NEW DROP** is live — plug in now.",
    embeds: [embed],
  })
}

export type SaleAnnouncement = {
  name: string
  slug: string
  imageUrl?: string | null
  originalCents: number
  saleCents: number
}

/** Announce a product going on sale. */
export async function announceSale(p: SaleAnnouncement) {
  const productUrl = absoluteUrl(`/product/${p.slug}`)
  const pct = Math.round((1 - p.saleCents / p.originalCents) * 100)
  const embed: Embed = {
    title: `${p.name} — ${pct}% OFF`,
    url: productUrl,
    description: `~~${fmtPrice(p.originalCents)}~~ → **${fmtPrice(p.saleCents)}**\nLimited-time flash sale. Grab it before prices snap back.`,
    color: SALE_COLOR,
    footer: { text: "THE PLUG · Flash sale" },
    timestamp: new Date().toISOString(),
  }
  if (p.imageUrl) embed.image = { url: p.imageUrl }

  return send({
    content: `**FLASH SALE** — save ${pct}% on ${p.name}!`,
    embeds: [embed],
  })
}

/** Simple connectivity test used by the admin settings page. */
export async function sendTestAnnouncement() {
  return send({
    content: "Test message from THE PLUG admin — Discord announcements are wired up correctly.",
    embeds: [
      {
        title: "Connection test",
        description: "If you can see this, product and sale announcements will post to this channel.",
        color: BRAND_COLOR,
        footer: { text: "THE PLUG" },
        timestamp: new Date().toISOString(),
      },
    ],
  })
}
