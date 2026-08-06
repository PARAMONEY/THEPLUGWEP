import "server-only"
import { createClient } from "@/lib/supabase/server"

export async function getSessionUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
}

export async function getUserRoles(userId: string): Promise<string[]> {
  const supabase = await createClient()
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId)
  return (data ?? []).map((r) => r.role as string)
}

export async function getAuthContext() {
  const user = await getSessionUser()
  if (!user) return { user: null, roles: [] as string[], isAdmin: false, isReseller: false }
  const roles = await getUserRoles(user.id)
  return {
    user,
    roles,
    isAdmin: roles.includes("admin"),
    isReseller: roles.includes("reseller"),
  }
}
