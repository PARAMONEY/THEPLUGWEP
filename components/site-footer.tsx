import Link from "next/link"

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-card/30">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="lg:col-span-1">
          <Link href="/" className="flex items-center" aria-label="THE PLUG home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/theplug-logo.png"
              alt="THE PLUG"
              className="h-11 w-auto object-contain drop-shadow-[0_0_14px_oklch(0.62_0.24_300/0.55)]"
            />
          </Link>
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            Premium FiveM resources. Built different. Trusted by thousands of servers worldwide.
          </p>
        </div>
        {[
          { title: "Products", links: ["Scripts", "MLOs", "Vehicles", "UI Kits", "Security"] },
          { title: "Company", links: ["About", "Discord", "Reviews", "Affiliates"] },
          { title: "Support", links: ["Docs", "Installation", "Contact", "Refunds"] },
        ].map((col) => (
          <div key={col.title}>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide">{col.title}</h4>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l}>
                  <Link href="#" className="text-sm text-muted-foreground transition-colors hover:text-primary">
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border/60 px-4 py-5 sm:px-6">
        <p className="mx-auto max-w-7xl text-xs text-muted-foreground">
          © {new Date().getFullYear()} ThePlug. Not affiliated with Rockstar Games or FiveM. Demo build.
        </p>
      </div>
    </footer>
  )
}
