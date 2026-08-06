import { redirect } from "next/navigation"
import { AdminShell } from "@/components/admin/admin-shell"
import { AdminDenied } from "@/components/admin/admin-denied"
import { CustomersTable } from "@/components/admin/customers-table"
import { getAuthContext } from "@/lib/auth"
import { getAdminCustomers } from "@/lib/admin-queries"

export const dynamic = "force-dynamic"

export default async function AdminCustomersPage() {
  const { user, isAdmin } = await getAuthContext()
  if (!user) redirect("/auth/login")
  if (!isAdmin) return <AdminDenied />

  const customers = await getAdminCustomers()

  return (
    <AdminShell email={user.email ?? ""}>
      <CustomersTable customers={customers} />
    </AdminShell>
  )
}
