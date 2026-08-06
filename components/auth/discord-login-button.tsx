"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

/** Discord OAuth sign-in. Works for both login and sign-up (same flow). */
export function DiscordLoginButton({ next = "/account" }: { next?: string }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function signInWithDiscord() {
    setLoading(true)
    setError(null)
    const supabase = createClient()
    // Route the callback through the v0 redirect proxy so it reaches the preview.
    const base =
      process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${window.location.origin}/auth/callback`
    const redirectTo = `${base}${base.includes("?") ? "&" : "?"}next=${encodeURIComponent(next)}`

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo, scopes: "identify email" },
    })
    if (error) {
      setError(error.message)
      setLoading(false)
    }
    // On success the browser is redirected to Discord, so no further UI needed.
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={signInWithDiscord}
        disabled={loading}
        className="flex h-11 items-center justify-center gap-2.5 rounded-xl border border-[#5865F2]/50 bg-[#5865F2] text-sm font-bold text-white transition-all hover:brightness-110 disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden="true">
            <path d="M20.317 4.369A19.79 19.79 0 0016.558 3.2a.074.074 0 00-.079.037c-.34.6-.717 1.386-.98 2.003a18.27 18.27 0 00-5.487 0 12.6 12.6 0 00-.997-2.003.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.369a.07.07 0 00-.032.027C1.533 7.55.943 10.65 1.233 13.71a.082.082 0 00.031.056 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 00-.041-.106 13.1 13.1 0 01-1.872-.892.077.077 0 01-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 01.077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 01.078.009c.12.099.246.198.373.292a.077.077 0 01-.006.127 12.3 12.3 0 01-1.873.891.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.84 19.84 0 006.002-3.03.077.077 0 00.032-.055c.5-3.487-.838-6.56-2.549-9.317a.061.061 0 00-.031-.028zM8.02 11.848c-1.183 0-2.157-1.086-2.157-2.42 0-1.333.955-2.42 2.157-2.42 1.211 0 2.176 1.096 2.157 2.42 0 1.334-.955 2.42-2.157 2.42zm7.975 0c-1.183 0-2.157-1.086-2.157-2.42 0-1.333.955-2.42 2.157-2.42 1.21 0 2.176 1.096 2.157 2.42 0 1.334-.946 2.42-2.157 2.42z" />
          </svg>
        )}
        Continue with Discord
      </button>
      {error && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error.toLowerCase().includes("provider is not enabled")
            ? "Discord login isn't enabled yet. Enable the Discord provider in Supabase Auth settings."
            : error}
        </p>
      )}
    </div>
  )
}

/** Small "or" divider used between OAuth and email forms. */
export function AuthDivider() {
  return (
    <div className="flex items-center gap-3 py-1">
      <span className="h-px flex-1 bg-border/60" />
      <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">or</span>
      <span className="h-px flex-1 bg-border/60" />
    </div>
  )
}
