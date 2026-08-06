"use server"

import { getAuthContext } from "@/lib/auth"
import { sendTestAnnouncement, isDiscordConfigured } from "@/lib/discord"

export async function testDiscordAnnouncement(): Promise<{ ok: boolean; error?: string }> {
  const { isAdmin } = await getAuthContext()
  if (!isAdmin) return { ok: false, error: "Not authorized." }
  if (!isDiscordConfigured()) return { ok: false, error: "No webhook configured." }

  const res = await sendTestAnnouncement()
  if (!res.ok) {
    const msg =
      res.error === "not_configured"
        ? "Webhook URL is missing."
        : res.error?.startsWith("http_")
          ? `Discord rejected the webhook (${res.error}). Double-check the URL.`
          : "Could not reach Discord. Check the webhook URL."
    return { ok: false, error: msg }
  }
  return { ok: true }
}
