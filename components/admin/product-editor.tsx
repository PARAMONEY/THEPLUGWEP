"use client"

import { useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  Save,
  Trash2,
  Upload,
  Plus,
  KeyRound,
  FileDown,
  Package,
  Eye,
  Star,
  Repeat,
  Loader2,
  ExternalLink,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { centsToMoney, imageUrl } from "@/lib/data"
import type { AdminProductDetail, AdminTier, AdminCategory } from "@/lib/admin-queries"
import {
  createProduct,
  updateProduct,
  deleteProduct,
  setProductStatus,
  saveTier,
  deleteTier,
  uploadProductImage,
  uploadDigitalFile,
  finalizeDigitalFile,
  addLicenseKeys,
  type ProductInput,
} from "@/app/actions/products"

const TYPES = [
  { value: "license_key", label: "License key", icon: KeyRound, desc: "Sells a unique activation key per order" },
  { value: "digital_file", label: "Download file", icon: FileDown, desc: "Delivers a downloadable file after purchase" },
  { value: "digital", label: "Digital / info", icon: Package, desc: "Made-to-order or manually delivered" },
] as const

function Toast({ msg, error }: { msg: string; error?: boolean }) {
  return (
    <div
      className={cn(
        "fixed bottom-5 right-5 z-50 rounded-xl px-4 py-3 text-sm font-semibold shadow-xl ring-1",
        error ? "bg-destructive text-destructive-foreground ring-destructive/50" : "bg-primary text-primary-foreground ring-primary/50",
      )}
    >
      {msg}
    </div>
  )
}

export function ProductEditor({
  product,
  categories,
}: {
  product?: AdminProductDetail
  categories: AdminCategory[]
}) {
  const router = useRouter()
  const isNew = !product
  const [pending, start] = useTransition()
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null)
  const flash = (msg: string, error?: boolean) => {
    setToast({ msg, error })
    setTimeout(() => setToast(null), 2600)
  }

  const [form, setForm] = useState<ProductInput>({
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    description: product?.description ?? "",
    categoryId: product?.categoryId ?? null,
    productType: product?.productType ?? "license_key",
    imageUrl: product?.imageUrl ?? null,
    isFeatured: product?.isFeatured ?? false,
    resellable: product?.resellable ?? true,
    keyPrefix: product?.keyPrefix ?? "THEPLUG",
    keyLength: product?.keyLength ?? 20,
    hwidResetCooldownDays: product?.hwidResetCooldownDays ?? 7,
  })
  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setForm((f) => ({ ...f, [k]: v }))

  const imgInput = useRef<HTMLInputElement>(null)
  const [uploadingImg, setUploadingImg] = useState(false)

  function handleImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingImg(true)
    const fd = new FormData()
    fd.append("file", file)
    start(async () => {
      const res = await uploadProductImage(fd)
      setUploadingImg(false)
      if (res.ok) {
        set("imageUrl", res.path)
        flash("Image uploaded.")
      } else flash(res.error, true)
    })
  }

  function handleSave() {
    start(async () => {
      if (isNew) {
        const res = await createProduct(form)
        if (res.ok) {
          flash("Product created. Loading editor…")
          router.push(`/admin/products/${res.id}`)
        } else flash(res.error, true)
      } else {
        const res = await updateProduct(product!.id, form)
        flash(res.ok ? "Saved." : res.error, !res.ok)
      }
    })
  }

  function publish(status: "active" | "draft" | "archived") {
    if (!product) return
    start(async () => {
      const res = await setProductStatus(product.id, status)
      flash(res.ok ? res.message! : res.error, !res.ok)
      router.refresh()
    })
  }

  function remove() {
    if (!product) return
    if (!confirm("Delete this product permanently? This cannot be undone.")) return
    start(async () => {
      const res = await deleteProduct(product.id)
      if (res.ok) {
        flash("Deleted.")
        router.push("/admin/products")
      } else flash(res.error, true)
    })
  }

  const img = imageUrl(form.imageUrl)

  return (
    <div className="pb-16">
      {toast && <Toast msg={toast.msg} error={toast.error} />}

      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/products" className="text-sm text-muted-foreground hover:text-foreground">
            ← Products
          </Link>
          <h1 className="font-display text-2xl font-black">{isNew ? "New product" : form.name || "Untitled"}</h1>
          {product && (
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-bold uppercase",
                product.status === "active"
                  ? "bg-primary/15 text-primary"
                  : product.status === "draft"
                    ? "bg-muted text-muted-foreground"
                    : "bg-destructive/15 text-destructive",
              )}
            >
              {product.status}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {product && (
            <Link
              href={`/product/${form.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              <ExternalLink className="size-4" /> View
            </Link>
          )}
          <button
            onClick={handleSave}
            disabled={pending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-60"
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {isNew ? "Create product" : "Save"}
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* main column */}
        <div className="flex flex-col gap-6">
          {/* basics */}
          <Card title="Basics">
            <Field label="Name">
              <input
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Advanced Garage System"
                className="input"
              />
            </Field>
            <Field label="Slug" hint="URL: /product/your-slug">
              <input
                value={form.slug}
                onChange={(e) => set("slug", e.target.value)}
                placeholder="auto-generated from name"
                className="input"
              />
            </Field>
            <Field label="Description">
              <textarea
                value={form.description ?? ""}
                onChange={(e) => set("description", e.target.value)}
                rows={6}
                placeholder="Describe the product, features, requirements…"
                className="input resize-y"
              />
            </Field>
            <Field label="Category">
              <select
                value={form.categoryId ?? ""}
                onChange={(e) => set("categoryId", e.target.value || null)}
                className="input"
              >
                <option value="">— Select category —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          </Card>

          {/* type */}
          <Card title="Delivery type">
            <div className="grid gap-3 sm:grid-cols-3">
              {TYPES.map((t) => (
                <button
                  key={t.value}
                  onClick={() => set("productType", t.value)}
                  className={cn(
                    "flex flex-col gap-1.5 rounded-xl border p-3 text-left transition-all",
                    form.productType === t.value
                      ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                      : "border-border/60 hover:border-primary/40",
                  )}
                >
                  <t.icon className={cn("size-5", form.productType === t.value ? "text-primary" : "text-muted-foreground")} />
                  <span className="text-sm font-bold">{t.label}</span>
                  <span className="text-xs text-muted-foreground">{t.desc}</span>
                </button>
              ))}
            </div>
          </Card>

          {/* pricing plans */}
          {product ? (
            <TiersCard productId={product.id} tiers={product.tiers} flash={flash} />
          ) : (
            <div className="rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 p-6 text-center">
              <Upload className="mx-auto size-8 text-primary" />
              <p className="mt-3 font-display text-lg font-black">Save this product to upload files</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                File uploads, license keys, and pricing plans appear here right after you create the
                product. Click <span className="font-bold text-primary">“Create product”</span> at the
                top-right first.
              </p>
              <button
                onClick={handleSave}
                disabled={pending}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-60"
              >
                {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                Create product &amp; enable uploads
              </button>
            </div>
          )}

          {/* type specific */}
          {product && form.productType === "license_key" && (
            <LicenseCard product={product} keyPrefix={form.keyPrefix} flash={flash} />
          )}
          {/* File upload is available for every product type so you can attach a
              loader / installer / assets alongside a key or info product. */}
          {product && <DigitalFileCard product={product} flash={flash} />}
        </div>

        {/* sidebar */}
        <div className="flex flex-col gap-6">
          <Card title="Image">
            <div className="overflow-hidden rounded-xl border border-border/60 bg-secondary/40">
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img || "/placeholder.svg"} alt="Product" className="aspect-video w-full object-cover" />
              ) : (
                <div className="flex aspect-video items-center justify-center text-muted-foreground">
                  <Package className="size-8" />
                </div>
              )}
            </div>
            <input ref={imgInput} type="file" accept="image/*" onChange={handleImage} className="hidden" />
            <button
              onClick={() => imgInput.current?.click()}
              disabled={uploadingImg}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-border/60 px-3 py-2 text-sm font-semibold hover:bg-secondary disabled:opacity-60"
            >
              {uploadingImg ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
              {form.imageUrl ? "Replace image" : "Upload image"}
            </button>
          </Card>

          <Card title="Visibility">
            <Toggle
              icon={Star}
              label="Featured"
              desc="Show in featured spots"
              on={form.isFeatured}
              onChange={(v) => set("isFeatured", v)}
            />
            <Toggle
              icon={Repeat}
              label="Resellable"
              desc="Allow resale by resellers"
              on={form.resellable}
              onChange={(v) => set("resellable", v)}
            />
          </Card>

          {product && (
            <Card title="Status">
              <div className="flex flex-col gap-2">
                {product.status !== "active" && (
                  <button onClick={() => publish("active")} disabled={pending} className="btn-primary">
                    <Eye className="size-4" /> Publish (go live)
                  </button>
                )}
                {product.status === "active" && (
                  <button onClick={() => publish("draft")} disabled={pending} className="btn-ghost">
                    Unpublish (draft)
                  </button>
                )}
                {product.status !== "archived" && (
                  <button onClick={() => publish("archived")} disabled={pending} className="btn-ghost">
                    Archive
                  </button>
                )}
                <button onClick={remove} disabled={pending} className="btn-danger">
                  <Trash2 className="size-4" /> Delete
                </button>
              </div>
            </Card>
          )}
        </div>
      </div>

      <style jsx global>{`
        .input {
          width: 100%;
          border-radius: 0.6rem;
          border: 1px solid var(--color-border);
          background: var(--color-secondary);
          padding: 0.55rem 0.75rem;
          font-size: 0.875rem;
          color: var(--color-foreground);
          outline: none;
        }
        .input:focus {
          border-color: var(--color-primary);
        }
        .btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.375rem;
          border-radius: 0.6rem;
          background: var(--color-primary);
          padding: 0.55rem 0.75rem;
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--color-primary-foreground);
        }
        .btn-ghost {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.375rem;
          border-radius: 0.6rem;
          border: 1px solid var(--color-border);
          padding: 0.55rem 0.75rem;
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--color-muted-foreground);
        }
        .btn-danger {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.375rem;
          border-radius: 0.6rem;
          border: 1px solid color-mix(in oklch, var(--color-destructive) 40%, transparent);
          padding: 0.55rem 0.75rem;
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--color-destructive);
        }
      `}</style>
    </div>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border/60 bg-card/50 p-5">
      <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wide text-muted-foreground">{title}</h2>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-foreground">
        {label}
        {hint && <span className="ml-2 font-normal text-muted-foreground">{hint}</span>}
      </span>
      {children}
    </label>
  )
}

function Toggle({
  icon: Icon,
  label,
  desc,
  on,
  onChange,
}: {
  icon: any
  label: string
  desc: string
  on: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button onClick={() => onChange(!on)} className="flex items-center justify-between gap-3 text-left">
      <span className="flex items-center gap-2.5">
        <Icon className={cn("size-4", on ? "text-primary" : "text-muted-foreground")} />
        <span>
          <span className="block text-sm font-semibold">{label}</span>
          <span className="block text-xs text-muted-foreground">{desc}</span>
        </span>
      </span>
      <span
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full transition-colors",
          on ? "bg-primary" : "bg-muted",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-4 rounded-full bg-background transition-all",
            on ? "left-4" : "left-0.5",
          )}
        />
      </span>
    </button>
  )
}

// -------------------- Tiers --------------------

function TiersCard({
  productId,
  tiers,
  flash,
}: {
  productId: string
  tiers: AdminTier[]
  flash: (m: string, e?: boolean) => void
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [editing, setEditing] = useState<AdminTier | "new" | null>(null)

  function save(t: {
    id?: string
    name: string
    price: string
    sale: string
    lifetime: boolean
    days: string
  }) {
    start(async () => {
      const res = await saveTier(productId, {
        id: t.id,
        name: t.name,
        priceCents: Math.round(parseFloat(t.price || "0") * 100),
        salePriceCents: t.sale ? Math.round(parseFloat(t.sale) * 100) : null,
        durationDays: t.lifetime ? null : t.days ? parseInt(t.days) : null,
        isLifetime: t.lifetime,
        sortOrder: tiers.length,
      })
      flash(res.ok ? "Plan saved." : res.error, !res.ok)
      if (res.ok) {
        setEditing(null)
        router.refresh()
      }
    })
  }

  function remove(id: string) {
    if (!confirm("Remove this plan?")) return
    start(async () => {
      const res = await deleteTier(productId, id)
      flash(res.ok ? "Plan removed." : res.error, !res.ok)
      router.refresh()
    })
  }

  return (
    <Card title="Pricing plans">
      <div className="flex flex-col gap-2">
        {tiers.length === 0 && <p className="text-sm text-muted-foreground">No plans yet. Add one below.</p>}
        {tiers.map((t) => (
          <div
            key={t.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-secondary/30 p-3"
          >
            <div>
              <span className="text-sm font-bold">{t.name}</span>
              <span className="ml-2 text-xs text-muted-foreground">
                {t.isLifetime ? "Lifetime" : t.durationDays ? `${t.durationDays} days` : "One-time"}
                {" · "}
                {t.keysAvailable}/{t.keysTotal} keys
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm font-bold">
                {t.salePriceCents != null && (
                  <span className="mr-1.5 text-xs text-muted-foreground line-through">
                    {centsToMoney(t.priceCents)}
                  </span>
                )}
                {centsToMoney(t.salePriceCents ?? t.priceCents)}
              </span>
              <button onClick={() => setEditing(t)} className="text-xs font-semibold text-primary hover:underline">
                Edit
              </button>
              <button onClick={() => remove(t.id)} className="text-muted-foreground hover:text-destructive">
                <X className="size-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing ? (
        <TierForm
          tier={editing === "new" ? undefined : editing}
          pending={pending}
          onCancel={() => setEditing(null)}
          onSave={save}
        />
      ) : (
        <button
          onClick={() => setEditing("new")}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-border/60 px-3 py-2 text-sm font-semibold hover:bg-secondary"
        >
          <Plus className="size-4" /> Add plan
        </button>
      )}
    </Card>
  )
}

function TierForm({
  tier,
  pending,
  onCancel,
  onSave,
}: {
  tier?: AdminTier
  pending: boolean
  onCancel: () => void
  onSave: (t: { id?: string; name: string; price: string; sale: string; lifetime: boolean; days: string }) => void
}) {
  const [name, setName] = useState(tier?.name ?? "")
  const [price, setPrice] = useState(tier ? (tier.priceCents / 100).toString() : "")
  const [sale, setSale] = useState(tier?.salePriceCents != null ? (tier.salePriceCents / 100).toString() : "")
  const [lifetime, setLifetime] = useState(tier?.isLifetime ?? false)
  const [days, setDays] = useState(tier?.durationDays?.toString() ?? "")

  return (
    <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Plan name">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Lifetime" className="input" />
        </Field>
        <Field label="Duration (days)" hint={lifetime ? "disabled" : ""}>
          <input
            value={days}
            onChange={(e) => setDays(e.target.value)}
            disabled={lifetime}
            placeholder="30"
            className="input disabled:opacity-50"
          />
        </Field>
        <Field label="Price (USD)">
          <input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="19.99" className="input" />
        </Field>
        <Field label="Sale price (optional)">
          <input value={sale} onChange={(e) => setSale(e.target.value)} placeholder="14.99" className="input" />
        </Field>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={lifetime} onChange={(e) => setLifetime(e.target.checked)} />
        Lifetime license (no expiry)
      </label>
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => onSave({ id: tier?.id, name, price, sale, lifetime, days })}
          disabled={pending}
          className="btn-primary"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save plan
        </button>
        <button onClick={onCancel} className="btn-ghost">
          Cancel
        </button>
      </div>
    </div>
  )
}

// -------------------- License keys --------------------

function LicenseCard({
  product,
  keyPrefix,
  flash,
}: {
  product: AdminProductDetail
  keyPrefix: string | null
  flash: (m: string, e?: boolean) => void
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [tierId, setTierId] = useState(product.tiers[0]?.id ?? "")
  const [mode, setMode] = useState<"generate" | "import">("generate")
  const [count, setCount] = useState("10")
  const [pasted, setPasted] = useState("")

  function submit() {
    if (!tierId) return flash("Add a pricing plan first.", true)
    start(async () => {
      const res =
        mode === "generate"
          ? await addLicenseKeys(product.id, tierId, { count: parseInt(count || "0"), prefix: keyPrefix })
          : await addLicenseKeys(product.id, tierId, { customKeys: pasted.split(/[\n,]/) })
      flash(res.ok ? res.message! : res.error, !res.ok)
      if (res.ok) {
        setPasted("")
        router.refresh()
      }
    })
  }

  return (
    <Card title="License keys">
      <p className="text-sm text-muted-foreground">
        Keys are handed out automatically on each purchase. Stock per plan is shown above.
      </p>
      <Field label="Add keys to plan">
        <select value={tierId} onChange={(e) => setTierId(e.target.value)} className="input">
          {product.tiers.length === 0 && <option value="">No plans yet</option>}
          {product.tiers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} — {t.keysAvailable} available
            </option>
          ))}
        </select>
      </Field>
      <div className="flex gap-2">
        <button
          onClick={() => setMode("generate")}
          className={cn("rounded-lg px-3 py-1.5 text-xs font-bold", mode === "generate" ? "bg-primary text-primary-foreground" : "border border-border/60")}
        >
          Auto-generate
        </button>
        <button
          onClick={() => setMode("import")}
          className={cn("rounded-lg px-3 py-1.5 text-xs font-bold", mode === "import" ? "bg-primary text-primary-foreground" : "border border-border/60")}
        >
          Import / paste
        </button>
      </div>
      {mode === "generate" ? (
        <Field label="How many keys?">
          <input value={count} onChange={(e) => setCount(e.target.value)} className="input" placeholder="10" />
        </Field>
      ) : (
        <Field label="Paste keys (one per line)">
          <textarea
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            rows={5}
            placeholder={"KEY-AAAA-BBBB\nKEY-CCCC-DDDD"}
            className="input resize-y font-mono text-xs"
          />
        </Field>
      )}
      <button onClick={submit} disabled={pending} className="btn-primary self-start">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
        {mode === "generate" ? "Generate keys" : "Import keys"}
      </button>
    </Card>
  )
}

// -------------------- Digital file --------------------

function DigitalFileCard({
  product,
  flash,
}: {
  product: AdminProductDetail
  flash: (m: string, e?: boolean) => void
}) {
  const router = useRouter()
  const fileInput = useRef<HTMLInputElement>(null)
  const [pending, start] = useTransition()

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const fd = new FormData()
    fd.append("file", file)
    start(async () => {
      const res = await uploadDigitalFile(product.id, fd)
      flash(res.ok ? "File uploaded." : res.error, !res.ok)
      if (res.ok) router.refresh()
    })
  }

  return (
    <Card title="Download file">
      <p className="text-sm text-muted-foreground">
        Buyers get a secure, time-limited download link after purchase. Files are stored privately.
      </p>
      {product.digitalFileName ? (
        <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
          <FileDown className="size-4 text-primary" />
          <span className="font-medium">{product.digitalFileName}</span>
          <span className="ml-auto text-xs text-primary">Uploaded</span>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No file uploaded yet.</p>
      )}
      <input ref={fileInput} type="file" onChange={handleFile} className="hidden" />
      <button onClick={() => fileInput.current?.click()} disabled={pending} className="btn-primary self-start">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
        {product.digitalFileName ? "Replace file" : "Upload file"}
      </button>
    </Card>
  )
}
