import { redirect } from "next/navigation"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { AccountDashboard } from "@/components/account-dashboard"
import { getSessionUser } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export default async function AccountPage() {
  const user = await getSessionUser()
  if (!user) redirect("/auth/login")

  const supabase = await createClient()
  const [keysRes, ordersRes, profileRes] = await Promise.all([
    supabase
      .from("license_keys")
      .select("id,key,status,expires_at,activated_at,hwid,products(name,slug)")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("id,amount_cents,status,created_at,products(name),pricing_tiers(name)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("display_name").eq("user_id", user.id).maybeSingle(),
  ])

  const keys = (keysRes.data ?? []).map((k: any) => ({
    id: k.id,
    key: k.key,
    status: k.status,
    expires_at: k.expires_at,
    activated_at: k.activated_at,
    hwid: k.hwid,
    productName: k.products?.name ?? null,
  }))
  const orders = (ordersRes.data ?? []).map((o: any) => ({
    id: o.id,
    amount_cents: o.amount_cents,
    status: o.status,
    created_at: o.created_at,
    productName: o.products?.name ?? null,
    tierName: o.pricing_tiers?.name ?? null,
  }))

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <AccountDashboard
          name={profileRes.data?.display_name ?? user.email ?? "Player"}
          email={user.email ?? ""}
          keys={keys}
          orders={orders}
        />
      </main>
      <SiteFooter />
    </div>
  )
}
