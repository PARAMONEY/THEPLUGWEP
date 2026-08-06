import { redirect } from "next/navigation"
import { AdminShell } from "@/components/admin/admin-shell"
import { AdminDenied } from "@/components/admin/admin-denied"
import { AdminDashboard } from "@/components/admin/dashboard"
import { getAuthContext } from "@/lib/auth"
import { getAdminStats } from "@/lib/admin-queries"

export const dynamic = "force-dynamic"

export default async function AdminPage() {
  const { user, isAdmin } = await getAuthContext()

  if (!user) redirect("/auth/login")
  if (!isAdmin) return <AdminDenied />

  const stats = await getAdminStats()

  return (
    <AdminShell email={user.email ?? ""}>
      <AdminDashboard stats={stats} />
    </AdminShell>
  )
}
