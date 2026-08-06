import { notFound, redirect } from "next/navigation"
import { AdminShell } from "@/components/admin/admin-shell"
import { AdminDenied } from "@/components/admin/admin-denied"
import { ProductEditor } from "@/components/admin/product-editor"
import { getAuthContext } from "@/lib/auth"
import { getAdminCategories, getAdminProduct } from "@/lib/admin-queries"

export const dynamic = "force-dynamic"

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, isAdmin } = await getAuthContext()
  if (!user) redirect("/auth/login")
  if (!isAdmin) return <AdminDenied />

  const { id } = await params
  const [product, categories] = await Promise.all([getAdminProduct(id), getAdminCategories()])
  if (!product) notFound()

  return (
    <AdminShell email={user.email ?? ""}>
      <ProductEditor product={product} categories={categories} />
    </AdminShell>
  )
}
