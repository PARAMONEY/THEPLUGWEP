import { redirect } from "next/navigation"
import { AdminShell } from "@/components/admin/admin-shell"
import { AdminDenied } from "@/components/admin/admin-denied"
import { ProductEditor } from "@/components/admin/product-editor"
import { getAuthContext } from "@/lib/auth"
import { getAdminCategories } from "@/lib/admin-queries"

export const dynamic = "force-dynamic"

export default async function NewProductPage() {
  const { user, isAdmin } = await getAuthContext()
  if (!user) redirect("/auth/login")
  if (!isAdmin) return <AdminDenied />

  const categories = await getAdminCategories()

  return (
    <AdminShell email={user.email ?? ""}>
      <ProductEditor categories={categories} />
    </AdminShell>
  )
}
