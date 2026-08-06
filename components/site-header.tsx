import { HeaderBar } from "@/components/header-bar"
import { getAuthContext } from "@/lib/auth"

export async function SiteHeader() {
  const { user, isAdmin } = await getAuthContext()
  return <HeaderBar isLoggedIn={!!user} isAdmin={isAdmin} />
}
