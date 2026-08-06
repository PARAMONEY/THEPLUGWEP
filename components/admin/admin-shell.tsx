"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import useSWR from "swr"
import {
  LayoutDashboard,
  Radio,
  Package,
  ShoppingCart,
  Users,
  KeyRound,
  Shield,
  MessageSquare,
  Search,
  Bell,
  Menu,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"

const nav = [
  {
    group: "Dashboard",
    items: [
      { label: "Overview", icon: LayoutDashboard, href: "/admin" },
      { label: "Live", icon: Radio, href: "/admin/live" },
    ],
  },
  {
    group: "Commerce",
    items: [
      { label: "Products", icon: Package, href: "/admin/products" },
      { label: "Orders", icon: ShoppingCart, href: "/admin/orders" },
      { label: "License Keys", icon: KeyRound, href: "/admin/keys" },
    ],
  },
  {
    group: "People",
    items: [{ label: "Customers", icon: Users, href: "/admin/customers" }],
  },
  {
    group: "Platform",
    items: [
      { label: "ThePlugKey", icon: Shield, href: "/admin/plugkey" },
      { label: "Discord", icon: MessageSquare, href: "/admin/discord" },
    ],
  },
]

const presenceFetcher = (url: string) => fetch(url).then((r) => r.json())

function SidebarContent({ email, pathname }: { email: string; pathname: string }) {
  const { data } = useSWR<{ active: number }>("/api/presence", presenceFetcher, { refreshInterval: 5000 })
  const live = data?.active ?? 0
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2.5 border-b border-sidebar-border px-5">
        <Link href="/" className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/theplug-logo.png"
            alt="THE PLUG"
            className="h-7 w-auto object-contain drop-shadow-[0_0_10px_oklch(0.62_0.24_300/0.5)]"
          />
        </Link>
        <span className="ml-auto rounded-md border border-border/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          Admin
        </span>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto p-4">
        {nav.map((g) => (
          <div key={g.group}>
            <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              {g.group}
            </p>
            <ul className="space-y-1">
              {g.items.map((item) => {
                const active = pathname === item.href
                return (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-primary/15 text-primary ring-1 ring-primary/30"
                          : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                      )}
                    >
                      <item.icon className="size-4" />
                      {item.label}
                      {item.href === "/admin/live" && live > 0 && (
                        <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-chart-2/15 px-1.5 py-0.5 text-[10px] font-bold text-chart-2 ring-1 ring-chart-2/30">
                          <span className="relative flex size-1.5">
                            <span className="absolute inline-flex size-full animate-ping rounded-full bg-chart-2 opacity-75" />
                            <span className="relative inline-flex size-1.5 rounded-full bg-chart-2" />
                          </span>
                          {live}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-sidebar-border p-4">
        <div className="flex items-center gap-3 rounded-lg bg-sidebar-accent px-3 py-2.5">
          <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-xs font-bold text-primary-foreground">
            TP
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Admin</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export function AdminShell({ children, email }: { children: React.ReactNode; email: string }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  return (
    <div className="flex min-h-screen bg-background">
      {/* desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent email={email} pathname={pathname} />
        </div>
      </aside>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-64 border-r border-sidebar-border bg-sidebar">
            <SidebarContent email={email} pathname={pathname} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border/60 bg-background/70 px-4 backdrop-blur-xl sm:px-6">
          <button
            className="flex size-9 items-center justify-center rounded-lg border border-border/70 lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle sidebar"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
          <div className="relative hidden max-w-md flex-1 sm:block">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              placeholder="Search orders, customers, keys…"
              className="h-9 w-full rounded-lg border border-border/60 bg-card/50 pl-9 pr-3 text-sm outline-none focus:border-primary/60"
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button className="relative flex size-9 items-center justify-center rounded-lg border border-border/70 text-muted-foreground hover:text-foreground">
              <Bell className="size-4" />
              <span className="absolute right-2 top-2 size-1.5 rounded-full bg-primary" />
            </button>
            <Link
              href="/"
              className="rounded-lg border border-border/70 px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              View store
            </Link>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  )
}
