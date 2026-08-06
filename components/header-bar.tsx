"use client"

import Link from "next/link"
import { User, Menu, X, ShieldCheck, LogIn } from "lucide-react"
import { useState } from "react"
import { cn } from "@/lib/utils"

export function HeaderBar({ isLoggedIn, isAdmin }: { isLoggedIn: boolean; isAdmin: boolean }) {
  const [open, setOpen] = useState(false)

  const nav = [
    { label: "Store", href: "/" },
    { label: "Catalog", href: "/#catalog" },
    { label: "Deals", href: "/#deals" },
    { label: "Tools", href: "/tools" },
    ...(isLoggedIn ? [{ label: "Account", href: "/account" }] : []),
    ...(isAdmin ? [{ label: "Admin", href: "/admin" }] : []),
  ]

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center" aria-label="THE PLUG home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/theplug-logo.png"
            alt="THE PLUG"
            className="h-10 w-auto object-contain drop-shadow-[0_0_14px_oklch(0.62_0.24_300/0.6)] sm:h-11"
          />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {nav.map((n) => (
            <Link
              key={n.label}
              href={n.href}
              className={cn(
                "rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary hover:text-foreground",
                n.label === "Admin" ? "text-primary" : "text-muted-foreground",
              )}
            >
              {n.label === "Admin" ? (
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5" />
                  {n.label}
                </span>
              ) : (
                n.label
              )}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {isLoggedIn ? (
            <Link
              href="/account"
              aria-label="Account"
              className="hidden size-9 items-center justify-center rounded-lg border border-border/70 text-muted-foreground transition-colors hover:text-foreground sm:flex"
            >
              <User className="size-4" />
            </Link>
          ) : (
            <Link
              href="/auth/login"
              className="hidden items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 glow-purple sm:flex"
            >
              <LogIn className="size-4" />
              Sign In
            </Link>
          )}
          <button
            className="flex size-9 items-center justify-center rounded-lg border border-border/70 md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <div className={cn("border-t border-border/60 md:hidden", open ? "block" : "hidden")}>
        <nav className="flex flex-col gap-1 px-4 py-3">
          {nav.map((n) => (
            <Link
              key={n.label}
              href={n.href}
              onClick={() => setOpen(false)}
              className={cn(
                "rounded-md px-3 py-2.5 text-sm font-medium hover:bg-secondary hover:text-foreground",
                n.label === "Admin" ? "text-primary" : "text-muted-foreground",
              )}
            >
              {n.label}
            </Link>
          ))}
          {!isLoggedIn && (
            <Link
              href="/auth/login"
              onClick={() => setOpen(false)}
              className="mt-1 rounded-md bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Sign In
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}
