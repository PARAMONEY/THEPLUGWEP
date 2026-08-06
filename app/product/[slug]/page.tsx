import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { ProductDetail } from "@/components/product-detail"
import { ProductReviews } from "@/components/reviews/product-reviews"
import { getProductBySlug } from "@/lib/queries"
import { getProductReviews } from "@/lib/reviews"
import { getAuthContext } from "@/lib/auth"

export const dynamic = "force-dynamic"

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const product = await getProductBySlug(slug)
  if (!product) notFound()

  const [summary, { user }] = await Promise.all([getProductReviews(product.id), getAuthContext()])

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/#catalog"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back to catalog
        </Link>
        <ProductDetail product={product} />
        <div className="mt-14 border-t border-border/60 pt-10">
          <ProductReviews productId={product.id} slug={product.slug} summary={summary} isLoggedIn={!!user} />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
