import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { LicenseChecker } from "@/components/tools/license-checker"
import { LicenseProducts } from "@/components/tools/license-products"
import { getLicenseKeyProducts } from "@/lib/queries"
import { Cpu, RefreshCw, LifeBuoy, BookOpen } from "lucide-react"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Tools — THE PLUG",
  description: "License key checker and utilities for THE PLUG customers.",
}

const utilities = [
  {
    icon: RefreshCw,
    title: "HWID Reset",
    desc: "Reset the hardware ID bound to your license once per cooldown period from your account.",
    href: "/account",
    cta: "Go to account",
  },
  {
    icon: Cpu,
    title: "Server Compatibility",
    desc: "All resources are tested against the latest FiveM artifacts and OneSync Infinity.",
    href: "/#catalog",
    cta: "Browse resources",
  },
  {
    icon: BookOpen,
    title: "Install Guides",
    desc: "Step-by-step setup docs ship with every purchase, delivered instantly on checkout.",
    href: "/#catalog",
    cta: "View catalog",
  },
  {
    icon: LifeBuoy,
    title: "Support",
    desc: "Stuck on something? Our team responds fast — open a ticket from your dashboard.",
    href: "/account",
    cta: "Get help",
  },
]

export default async function ToolsPage() {
  const licenseProducts = await getLicenseKeyProducts()

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            Utilities
          </span>
          <h1 className="mt-3 font-display text-3xl font-black uppercase tracking-tight sm:text-4xl">Tools</h1>
          <p className="mt-2 max-w-xl text-muted-foreground">
            Everything you need to manage your THE PLUG resources — verify keys, reset hardware, and get support.
          </p>
        </div>

        <LicenseChecker />

        <LicenseProducts products={licenseProducts} />

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {utilities.map((u) => (
            <a
              key={u.title}
              href={u.href}
              className="group flex flex-col rounded-2xl border border-border/60 bg-card/50 p-5 transition-all hover:border-primary/50 hover:bg-card"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30">
                <u.icon className="size-5" />
              </span>
              <h3 className="mt-3 font-display text-lg font-bold">{u.title}</h3>
              <p className="mt-1 flex-1 text-sm text-muted-foreground">{u.desc}</p>
              <span className="mt-3 text-sm font-semibold text-primary group-hover:underline">{u.cta}</span>
            </a>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
