import Link from "next/link"
import { ShieldAlert } from "lucide-react"

export function AdminDenied() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-destructive/15 text-destructive ring-1 ring-destructive/30">
        <ShieldAlert className="size-7" />
      </span>
      <h1 className="font-display text-2xl font-black">Admins only</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        Your account doesn&apos;t have admin access. If this is a mistake, ask an owner to grant you the admin role.
      </p>
      <Link
        href="/"
        className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 glow-purple"
      >
        Back to store
      </Link>
    </div>
  )
}
