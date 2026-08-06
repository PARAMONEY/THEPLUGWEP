import { redirect } from "next/navigation"
import { AdminShell } from "@/components/admin/admin-shell"
import { AdminDenied } from "@/components/admin/admin-denied"
import { DiscordSettings } from "@/components/admin/discord-settings"
import { getAuthContext } from "@/lib/auth"
import { isDiscordConfigured } from "@/lib/discord"

export const dynamic = "force-dynamic"

export default async function DiscordPage() {
  const { user, isAdmin } = await getAuthContext()
  if (!user) redirect("/auth/login")
  if (!isAdmin) return <AdminDenied />

  return (
    <AdminShell email={user.email ?? ""}>
      <DiscordSettings configured={isDiscordConfigured()} />
    </AdminShell>
  )
}
