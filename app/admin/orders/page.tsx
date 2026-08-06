import { redirect } from "next/navigation"
import { AdminShell } from "@/components/admin/admin-shell"
import { AdminDenied } from "@/components/admin/admin-denied"
import { OrdersTable } from "@/components/admin/orders-table"
import { getAuthContext } from "@/lib/auth"
import { getAdminOrders } from "@/lib/admin-queries"

export const dynamic = "force-dynamic"

export default async function AdminOrdersPage() {
  const { user, isAdmin } = await getAuthContext()
  if (!user) redirect("/auth/login")
  if (!isAdmin) return <AdminDenied />

  const orders = await getAdminOrders()

  return (
    <AdminShell email={user.email ?? ""}>
      <OrdersTable orders={orders} />
    </AdminShell>
  )
}
