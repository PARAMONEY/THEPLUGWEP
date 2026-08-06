import { redirect } from "next/navigation"
import { AdminShell } from "@/components/admin/admin-shell"
import { AdminDenied } from "@/components/admin/admin-denied"
import { KeysManager } from "@/components/admin/keys-manager"
import { getAuthContext } from "@/lib/auth"
import { getAdminKeys } from "@/lib/admin-queries"

export const dynamic = "force-dynamic"

export default async function AdminKeysPage() {
  const { user, isAdmin } = await getAuthContext()
  if (!user) redirect("/auth/login")
  if (!isAdmin) return <AdminDenied />

  const keys = await getAdminKeys()

  return (
    <AdminShell email={user.email ?? ""}>
      <KeysManager keys={keys} />
    </AdminShell>
  )
}
