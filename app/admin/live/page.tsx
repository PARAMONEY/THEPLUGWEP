import { redirect } from "next/navigation"
import { AdminShell } from "@/components/admin/admin-shell"
import { AdminDenied } from "@/components/admin/admin-denied"
import { LiveVisitors } from "@/components/admin/live-visitors"
import { getAuthContext } from "@/lib/auth"

export const dynamic = "force-dynamic"

export default async function AdminLivePage() {
  const { user, isAdmin } = await getAuthContext()
  if (!user) redirect("/auth/login")
  if (!isAdmin) return <AdminDenied />

  return (
    <AdminShell email={user.email ?? ""}>
      <LiveVisitors />
    </AdminShell>
  )
}
