import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { Hero } from "@/components/hero"
import { Catalog } from "@/components/catalog"
import { DealsSection } from "@/components/deals-section"
import { getProducts, getCategories, getSaleProducts } from "@/lib/queries"

export const dynamic = "force-dynamic"

export default async function StorePage() {
  const [products, categories, deals] = await Promise.all([getProducts(), getCategories(), getSaleProducts()])

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <DealsSection products={deals} />
        <Catalog products={products} categories={categories} />
      </main>
      <SiteFooter />
    </div>
  )
}
