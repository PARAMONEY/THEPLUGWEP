import Link from "next/link"
import type { ReactNode } from "react"
import { Plug } from "lucide-react"

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[-20%] h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-primary/25 blur-[130px]" />
        <div className="absolute inset-0 opacity-[0.05] [background-image:linear-gradient(to_right,oklch(0.62_0.24_300)_1px,transparent_1px),linear-gradient(to_bottom,oklch(0.62_0.24_300)_1px,transparent_1px)] [background-size:64px_64px]" />
      </div>

      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground glow-purple">
            <Plug className="size-5" />
          </span>
          <span className="font-display text-xl font-black uppercase tracking-tight">
            THE <span className="text-gradient">PLUG</span>
          </span>
        </Link>

        <div className="rounded-2xl border border-border/60 bg-card/60 p-6 backdrop-blur sm:p-8">
          <h1 className="font-display text-2xl font-black tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  )
}
