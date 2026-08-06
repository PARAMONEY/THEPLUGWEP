"use client"

import { useState, useTransition } from "react"
import { Loader2, CheckCircle2, XCircle, Send, Bell, Tag, Radio } from "lucide-react"
import { testDiscordAnnouncement } from "@/app/actions/discord"

const DiscordLogo = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden="true">
    <path d="M20.317 4.369A19.79 19.79 0 0016.558 3.2a.074.074 0 00-.079.037c-.34.6-.717 1.386-.98 2.003a18.27 18.27 0 00-5.487 0 12.6 12.6 0 00-.997-2.003.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.369a.07.07 0 00-.032.027C1.533 7.55.943 10.65 1.233 13.71a.082.082 0 00.031.056 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 00-.041-.106 13.1 13.1 0 01-1.872-.892.077.077 0 01-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 01.077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 01.078.009c.12.099.246.198.373.292a.077.077 0 01-.006.127 12.3 12.3 0 01-1.873.891.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.84 19.84 0 006.002-3.03.077.077 0 00.032-.055c.5-3.487-.838-6.56-2.549-9.317a.061.061 0 00-.031-.028zM8.02 11.848c-1.183 0-2.157-1.086-2.157-2.42 0-1.333.955-2.42 2.157-2.42 1.211 0 2.176 1.096 2.157 2.42 0 1.334-.955 2.42-2.157 2.42zm7.975 0c-1.183 0-2.157-1.086-2.157-2.42 0-1.333.955-2.42 2.157-2.42 1.21 0 2.176 1.096 2.157 2.42 0 1.334-.946 2.42-2.157 2.42z" />
  </svg>
)

export function DiscordSettings({ configured }: { configured: boolean }) {
  const [pending, startTransition] = useTransition()
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null)

  function runTest() {
    setResult(null)
    startTransition(async () => {
      const res = await testDiscordAnnouncement()
      setResult(res)
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-[#5865F2] text-white">
            <DiscordLogo />
          </span>
          <div>
            <h1 className="font-display text-2xl font-black tracking-tight sm:text-3xl">Discord</h1>
            <p className="text-sm text-muted-foreground">Announcements &amp; social login for THE PLUG.</p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${
            configured
              ? "bg-chart-2/15 text-chart-2 ring-chart-2/30"
              : "bg-destructive/15 text-destructive ring-destructive/30"
          }`}
        >
          <span className="relative flex size-2">
            {configured && (
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-chart-2 opacity-75" />
            )}
            <span className={`relative inline-flex size-2 rounded-full ${configured ? "bg-chart-2" : "bg-destructive"}`} />
          </span>
          {configured ? "Webhook connected" : "Not configured"}
        </span>
      </div>

      {/* Announcement webhook */}
      <section className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <div className="flex items-center gap-2">
          <Bell className="size-4 text-primary" />
          <h2 className="font-semibold">Channel announcements</h2>
        </div>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Rich embeds with the product image post automatically to your chosen channel. The target channel is whichever
          channel you created the webhook on.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl border border-border/50 bg-background/40 p-3">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
              <Radio className="size-4" />
            </span>
            <div>
              <p className="text-sm font-medium">New product published</p>
              <p className="text-xs text-muted-foreground">
                Fires when a product goes from draft/archived to active.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-border/50 bg-background/40 p-3">
            <span className="flex size-8 items-center justify-center rounded-lg bg-accent/15 text-accent ring-1 ring-accent/30">
              <Tag className="size-4" />
            </span>
            <div>
              <p className="text-sm font-medium">Sale started</p>
              <p className="text-xs text-muted-foreground">Fires when a plan gets a new (lower) sale price.</p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={runTest}
            disabled={pending || !configured}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50"
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            Send test announcement
          </button>
          {result?.ok && (
            <span className="inline-flex items-center gap-1.5 text-sm text-chart-2">
              <CheckCircle2 className="size-4" /> Sent — check your channel.
            </span>
          )}
          {result && !result.ok && (
            <span className="inline-flex items-center gap-1.5 text-sm text-destructive">
              <XCircle className="size-4" /> {result.error}
            </span>
          )}
        </div>

        {!configured && (
          <div className="mt-4 rounded-xl border border-border/50 bg-background/40 p-4 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">How to connect a channel</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>In Discord, open the target channel → Edit Channel → Integrations → Webhooks.</li>
              <li>Create a webhook, then Copy Webhook URL.</li>
              <li>
                Add it as the <code className="rounded bg-muted px-1 py-0.5 text-xs">DISCORD_ANNOUNCE_WEBHOOK_URL</code>{" "}
                environment variable in project settings.
              </li>
            </ol>
          </div>
        )}
      </section>

      {/* Social login */}
      <section className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <div className="flex items-center gap-2">
          <DiscordLogo />
          <h2 className="font-semibold">Discord login</h2>
        </div>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Customers (and admins) can sign in with Discord on the login and sign-up pages. Admin access is still granted by
          your <code className="rounded bg-muted px-1 py-0.5 text-xs">user_roles</code> table — a Discord account with an
          admin role reaches the admin console.
        </p>
        <div className="mt-3 rounded-xl border border-border/50 bg-background/40 p-4 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">One-time setup in Supabase</p>
          <p className="mt-1">
            Enable the Discord provider in Supabase → Authentication → Providers, and paste your Discord app&apos;s Client
            ID and Secret. Until then the button shows a friendly &quot;not enabled&quot; message.
          </p>
        </div>
      </section>
    </div>
  )
}
