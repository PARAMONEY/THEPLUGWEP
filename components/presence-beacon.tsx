"use client"

import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"

function getSessionId() {
  const KEY = "plug_sid"
  try {
    let id = sessionStorage.getItem(KEY)
    if (!id) {
      id = crypto.randomUUID()
      sessionStorage.setItem(KEY, id)
    }
    return id
  } catch {
    return Math.random().toString(36).slice(2)
  }
}

function detectDevice(): "mobile" | "tablet" | "desktop" {
  if (typeof navigator === "undefined") return "desktop"
  const ua = navigator.userAgent
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return "tablet"
  if (/Mobi|Android|iPhone|iPod/i.test(ua)) return "mobile"
  return "desktop"
}

/**
 * Fire-and-forget presence beacon. Every visitor's browser pings the server
 * every 12s (and on route change) so the admin can see who's online live.
 */
export function PresenceBeacon() {
  const pathname = usePathname()
  const idRef = useRef<string>("")

  useEffect(() => {
    if (!idRef.current) idRef.current = getSessionId()
    let cancelled = false

    const ping = () => {
      if (cancelled || document.visibilityState === "hidden") return
      const payload = JSON.stringify({
        id: idRef.current,
        path: pathname,
        title: document.title,
        referrer: document.referrer || null,
        device: detectDevice(),
      })
      // keepalive lets the final ping survive a page unload
      fetch("/api/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {})
    }

    ping()
    const interval = setInterval(ping, 12_000)
    const onVisible = () => document.visibilityState === "visible" && ping()
    document.addEventListener("visibilitychange", onVisible)

    return () => {
      cancelled = true
      clearInterval(interval)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [pathname])

  return null
}
