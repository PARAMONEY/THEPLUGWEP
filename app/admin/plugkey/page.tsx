import { redirect } from "next/navigation"
import { AdminShell } from "@/components/admin/admin-shell"
import { AdminDenied } from "@/components/admin/admin-denied"
import { KeyAuthAdmin } from "@/components/admin/keyauth-admin"
import { getAuthContext } from "@/lib/auth"
import { getKeyAuthApps, getKeyAuthOverview, getStockableProducts } from "@/lib/keyauth-queries"

export const dynamic = "force-dynamic"

export default async function PlugKeyPage() {
  const { user, isAdmin } = await getAuthContext()
  if (!user) redirect("/auth/login")
  if (!isAdmin) return <AdminDenied />

  const [apps, overview, products] = await Promise.all([
    getKeyAuthApps(),
    getKeyAuthOverview(),
    getStockableProducts(),
  ])

  return (
    <AdminShell email={user.email ?? ""}>
      <KeyAuthAdmin apps={apps} overview={overview} products={products} />
    </AdminShell>
  )
}
