import { redirect } from "next/navigation"
import { AdminShell } from "@/components/admin/admin-shell"
import { AdminDenied } from "@/components/admin/admin-denied"
import { ProductsTable } from "@/components/admin/products-table"
import { getAuthContext } from "@/lib/auth"
import { getAdminProducts } from "@/lib/admin-queries"

export const dynamic = "force-dynamic"

export default async function AdminProductsPage() {
  const { user, isAdmin } = await getAuthContext()
  if (!user) redirect("/auth/login")
  if (!isAdmin) return <AdminDenied />

  const products = await getAdminProducts()

  return (
    <AdminShell email={user.email ?? ""}>
      <ProductsTable products={products} />
    </AdminShell>
  )
}
