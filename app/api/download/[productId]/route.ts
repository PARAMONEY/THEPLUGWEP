import { type NextRequest, NextResponse } from "next/server"
import { getAuthContext } from "@/lib/auth"
import { createAdminClient } from "@/lib/supabase/admin"
import { isR2Configured, r2SignedDownloadUrl } from "@/lib/r2"

export const dynamic = "force-dynamic"

// Secure download: verify the signed-in user purchased this product, then
// hand back a short-lived signed URL (Cloudflare R2 or Supabase Storage).
export async function GET(req: NextRequest, { params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params
  const { user, isAdmin } = await getAuthContext()
  if (!user) return NextResponse.json({ error: "Sign in to download." }, { status: 401 })

  const supabase = createAdminClient()

  // Admins can always download; buyers need a completed order.
  if (!isAdmin) {
    const { data: order } = await supabase
      .from("orders")
      .select("id")
      .eq("user_id", user.id)
      .eq("product_id", productId)
      .eq("status", "completed")
      .limit(1)
      .maybeSingle()
    if (!order) return NextResponse.json({ error: "You don't own this product." }, { status: 403 })
  }

  const { data: product } = await supabase
    .from("products")
    .select("digital_file_path, digital_file_name, digital_file_storage_provider")
    .eq("id", productId)
    .maybeSingle()

  const key = product?.digital_file_path
  if (!key) return NextResponse.json({ error: "No file attached to this product." }, { status: 404 })

  const downloadName = product?.digital_file_name ?? "download"

  try {
    if (product?.digital_file_storage_provider === "r2") {
      if (!isR2Configured()) {
        return NextResponse.json({ error: "R2 is not configured on the server." }, { status: 500 })
      }
      const url = await r2SignedDownloadUrl(key, { expiresIn: 300, downloadName })
      return NextResponse.redirect(url)
    }

    // Supabase Storage fallback
    const { data, error } = await supabase.storage.from("digital-products").createSignedUrl(key, 300, {
      download: downloadName,
    })
    if (error || !data) return NextResponse.json({ error: "Could not create download link." }, { status: 500 })
    return NextResponse.redirect(data.signedUrl)
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 })
  }
}
