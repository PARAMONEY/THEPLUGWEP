import { type NextRequest, NextResponse } from "next/server"
import { getAuthContext } from "@/lib/auth"
import { isR2Configured, r2SignedUploadUrl } from "@/lib/r2"

export const dynamic = "force-dynamic"

// Presign a direct-to-R2 PUT URL so the browser can stream large files
// without hitting the server body-size limit. Admin only.
export async function POST(req: NextRequest) {
  const { isAdmin } = await getAuthContext()
  if (!isAdmin) return NextResponse.json({ ok: false, error: "Not authorized." }, { status: 403 })

  if (!isR2Configured()) {
    // No R2 — tell the client to fall back to the server action (Supabase).
    return NextResponse.json({ ok: true, provider: "supabase" as const })
  }

  try {
    const body = await req.json()
    const productId = String(body.productId ?? "")
    const fileName = String(body.fileName ?? "file")
    const contentType = String(body.contentType ?? "application/octet-stream")
    if (!productId) return NextResponse.json({ ok: false, error: "Missing product." }, { status: 400 })

    const safeName = fileName.replace(/[^\w.\-]/g, "_")
    const key = `${productId}/${crypto.randomUUID()}-${safeName}`
    const uploadUrl = await r2SignedUploadUrl(key, contentType)
    return NextResponse.json({ ok: true, provider: "r2" as const, key, uploadUrl })
  } catch (err) {
    return NextResponse.json({ ok: false, error: (err as Error).message }, { status: 500 })
  }
}
