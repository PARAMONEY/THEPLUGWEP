import { NextResponse } from "next/server"
import { getAuthContext } from "@/lib/auth"
import { getKeyAuthAppActivations, getKeyAuthAppDurations } from "@/lib/keyauth-queries"

export const dynamic = "force-dynamic"

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { isAdmin } = await getAuthContext()
  if (!isAdmin) return NextResponse.json({ error: "Not authorized" }, { status: 403 })

  const { id } = await params
  const [activations, durations] = await Promise.all([
    getKeyAuthAppActivations(id, 25),
    getKeyAuthAppDurations(id),
  ])
  return NextResponse.json({ activations, durations })
}
