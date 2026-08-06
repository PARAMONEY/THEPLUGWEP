"use client"

import { useRouter } from "next/navigation"
import { LogOut } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

export function LogoutButton() {
  const router = useRouter()
  async function logout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
  }
  return (
    <button
      onClick={logout}
      className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-border/70 bg-card/50 px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-secondary"
    >
      <LogOut className="size-4" />
      Sign out
    </button>
  )
}
