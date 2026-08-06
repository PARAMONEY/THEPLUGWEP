import Link from "next/link"
import { ArrowRight, Crown, Gauge, Gem, ShieldCheck } from "lucide-react"

const perks = [
  { icon: Crown, label: "High Quality" },
  { icon: Gauge, label: "Optimized" },
  { icon: Gem, label: "Unique" },
  { icon: ShieldCheck, label: "Trusted" },
]

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* ambient glow field */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[-10%] h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-primary/25 blur-[130px]" />
        <div className="absolute bottom-[-20%] left-[10%] h-[360px] w-[360px] rounded-full bg-accent/20 blur-[120px]" />
        <div className="absolute inset-0 opacity-[0.05] [background-image:linear-gradient(to_right,oklch(0.62_0.24_300)_1px,transparent_1px),linear-gradient(to_bottom,oklch(0.62_0.24_300)_1px,transparent_1px)] [background-size:64px_64px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14">
        {/* THE crazy banner */}
        <div className="group relative overflow-hidden rounded-3xl border border-primary/30 shadow-2xl glow-purple">
          <img
            src="/banner.png"
            alt="THE PLUG — FiveM Resources, Built Different"
            className="h-[240px] w-full object-cover object-center transition-transform duration-[1200ms] group-hover:scale-105 sm:h-[360px] md:h-[460px] lg:h-[560px]"
          />
          {/* animated sheen */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="sheen-sweep absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/15 to-transparent" />
          </div>
          {/* gradient legibility scrim */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/10 to-transparent" />

          {/* overlaid CTA */}
          <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-8">
            <div>
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-background/60 px-3 py-1 text-xs font-medium text-primary backdrop-blur">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-primary" />
                </span>
                All systems operational
              </span>
              <h1 className="font-display text-3xl font-black uppercase leading-[0.95] tracking-tight text-balance sm:text-5xl md:text-6xl">
                Get plugged in.
              </h1>
              <p className="mt-2 max-w-md text-sm text-muted-foreground sm:text-base">
                Premium FiveM resources — <span className="text-foreground">built different.</span>{" "}
                Instant delivery, lifetime updates.
              </p>
            </div>
            <div className="flex shrink-0 gap-3">
              <Link
                href="#catalog"
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 glow-purple"
              >
                Shop resources <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/tools"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-background/60 px-5 py-3 text-sm font-semibold backdrop-blur transition-colors hover:bg-secondary"
              >
                Free tools
              </Link>
            </div>
          </div>
        </div>

        {/* perks strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {perks.map((p) => (
            <div
              key={p.label}
              className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/50 px-4 py-3"
            >
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
                <p.icon className="size-4" />
              </span>
              <div className="text-sm font-semibold uppercase tracking-wide">{p.label}</div>
            </div>
          ))}
        </div>

        {/* stat bar */}
        <div className="mt-4 grid grid-cols-2 divide-x divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60 bg-card/30 sm:grid-cols-4 sm:divide-y-0">
          {[
            { v: "26k+", l: "Resources delivered" },
            { v: "1.9k+", l: "Servers plugged in" },
            { v: "4.9/5", l: "Avg rating" },
            { v: "< 5s", l: "Delivery time" },
          ].map((s) => (
            <div key={s.l} className="flex flex-col items-center justify-center gap-0.5 px-4 py-4 text-center">
              <span className="font-mono text-2xl font-bold text-gradient tabular-nums">{s.v}</span>
              <span className="text-xs text-muted-foreground">{s.l}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
