"use client"

import { useMemo, useState, useTransition } from "react"
import Link from "next/link"
import { Star, ShieldCheck, ThumbsUp, ChevronDown, MessageSquare, PenLine } from "lucide-react"
import { cn } from "@/lib/utils"
import { submitReview, markHelpful } from "@/app/actions/reviews"
import type { Review, ReviewSummary } from "@/lib/reviews"

function Stars({ value, size = "size-4" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn(size, i <= Math.round(value) ? "fill-accent text-accent" : "fill-transparent text-muted-foreground/40")}
        />
      ))}
    </span>
  )
}

function timeAgo(iso: string) {
  const d = new Date(iso).getTime()
  const diff = Date.now() - d
  const day = 86400000
  if (diff < day) return "today"
  if (diff < 2 * day) return "yesterday"
  if (diff < 30 * day) return `${Math.floor(diff / day)}d ago`
  if (diff < 365 * day) return `${Math.floor(diff / (30 * day))}mo ago`
  return `${Math.floor(diff / (365 * day))}y ago`
}

type SortKey = "recent" | "helpful" | "highest" | "lowest"

export function ProductReviews({
  productId,
  slug,
  summary,
  isLoggedIn,
}: {
  productId: string
  slug: string
  summary: ReviewSummary
  isLoggedIn: boolean
}) {
  const [starFilter, setStarFilter] = useState<number | null>(null)
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [sort, setSort] = useState<SortKey>("recent")
  const [showForm, setShowForm] = useState(false)

  const filtered = useMemo(() => {
    let list = [...summary.reviews]
    if (starFilter) list = list.filter((r) => Math.round(r.rating) === starFilter)
    if (verifiedOnly) list = list.filter((r) => r.verifiedPurchase)
    switch (sort) {
      case "helpful":
        list.sort((a, b) => b.helpfulCount - a.helpfulCount)
        break
      case "highest":
        list.sort((a, b) => b.rating - a.rating)
        break
      case "lowest":
        list.sort((a, b) => a.rating - b.rating)
        break
      default:
        list.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    }
    return list
  }, [summary.reviews, starFilter, verifiedOnly, sort])

  const maxBar = Math.max(1, ...Object.values(summary.distribution))

  return (
    <section id="reviews" className="scroll-mt-24">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-display text-2xl font-black tracking-tight">
          Reviews {summary.total > 0 && <span className="text-muted-foreground">({summary.total})</span>}
        </h2>
        {summary.canReview && !showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition-all hover:brightness-110 glow-purple"
          >
            <PenLine className="size-4" />
            Write a review
          </button>
        )}
      </div>

      {/* summary panel */}
      <div className="grid gap-6 rounded-3xl border border-border/60 bg-card/40 p-6 sm:grid-cols-[220px_1fr]">
        <div className="flex flex-col items-center justify-center gap-1 border-border/60 sm:border-r sm:pr-6">
          <div className="font-mono text-6xl font-black leading-none text-gradient">
            {summary.average > 0 ? summary.average.toFixed(1) : "—"}
          </div>
          <Stars value={summary.average} size="size-5" />
          <p className="mt-1 text-xs text-muted-foreground">
            {summary.total} rating{summary.total === 1 ? "" : "s"}
          </p>
          {summary.verifiedCount > 0 && (
            <span className="mt-2 flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary ring-1 ring-primary/30">
              <ShieldCheck className="size-3" />
              {summary.verifiedCount} verified
            </span>
          )}
        </div>

        <div className="flex flex-col justify-center gap-2">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = summary.distribution[star] ?? 0
            const active = starFilter === star
            return (
              <button
                key={star}
                onClick={() => setStarFilter(active ? null : star)}
                className={cn(
                  "group flex items-center gap-3 rounded-lg px-2 py-1 transition-colors hover:bg-secondary/60",
                  active && "bg-secondary",
                )}
              >
                <span className="flex w-10 items-center gap-1 text-xs font-medium text-muted-foreground">
                  {star} <Star className="size-3 fill-accent text-accent" />
                </span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all"
                    style={{ width: `${(count / maxBar) * 100}%` }}
                  />
                </span>
                <span className="w-8 text-right text-xs tabular-nums text-muted-foreground">{count}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* write form */}
      {showForm && summary.canReview && (
        <ReviewForm productId={productId} slug={slug} onClose={() => setShowForm(false)} />
      )}

      {/* eligibility hints */}
      {!summary.canReview && (
        <div className="mt-4 rounded-2xl border border-dashed border-border/60 bg-card/30 p-4 text-sm text-muted-foreground">
          {!isLoggedIn ? (
            <>
              <Link href="/auth/login" className="font-semibold text-primary hover:underline">
                Sign in
              </Link>{" "}
              and purchase this resource to leave a verified review.
            </>
          ) : summary.hasReviewed ? (
            "Thanks — you've already reviewed this resource."
          ) : (
            "Only verified buyers can review this resource. Purchase it to share your experience."
          )}
        </div>
      )}

      {/* toolbar */}
      {summary.total > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            onClick={() => setVerifiedOnly((v) => !v)}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
              verifiedOnly ? "border-primary bg-primary/10 text-primary" : "border-border/60 text-muted-foreground hover:text-foreground",
            )}
          >
            <ShieldCheck className="size-3.5" />
            Verified only
          </button>
          {starFilter && (
            <button
              onClick={() => setStarFilter(null)}
              className="rounded-full border border-border/60 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              {starFilter}★ · clear
            </button>
          )}
          <div className="relative ml-auto">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="appearance-none rounded-full border border-border/60 bg-card/60 py-1.5 pl-3 pr-8 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
            >
              <option value="recent">Most recent</option>
              <option value="helpful">Most helpful</option>
              <option value="highest">Highest rated</option>
              <option value="lowest">Lowest rated</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          </div>
        </div>
      )}

      {/* list */}
      <div className="mt-5 flex flex-col gap-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-border/60 bg-card/30 py-14 text-center text-sm text-muted-foreground">
            {summary.total === 0 ? "No reviews yet. Be the first to plug in your thoughts." : "No reviews match your filters."}
          </div>
        ) : (
          filtered.map((r) => <ReviewCard key={r.id} review={r} slug={slug} />)
        )}
      </div>
    </section>
  )
}

function ReviewCard({ review, slug }: { review: Review; slug: string }) {
  const [helpful, setHelpful] = useState(review.helpfulCount)
  const [voted, setVoted] = useState(false)
  const [pending, start] = useTransition()
  const initials = review.authorName.slice(0, 2).toUpperCase()

  function vote() {
    if (voted) return
    setVoted(true)
    setHelpful((h) => h + 1)
    start(async () => {
      await markHelpful(review.id, slug)
    })
  }

  return (
    <article className="rounded-2xl border border-border/60 bg-card/40 p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 font-display text-sm font-black text-primary ring-1 ring-primary/30">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{review.authorName}</span>
            {review.verifiedPurchase && (
              <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase text-primary ring-1 ring-primary/30">
                <ShieldCheck className="size-3" />
                Verified
              </span>
            )}
            <span className="text-xs text-muted-foreground">· {timeAgo(review.createdAt)}</span>
          </div>
          <div className="mt-1">
            <Stars value={review.rating} />
          </div>
        </div>
      </div>

      {review.title && <h4 className="mt-3 font-display text-base font-bold">{review.title}</h4>}
      {review.body && <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{review.body}</p>}

      <div className="mt-4 flex items-center gap-3">
        <button
          onClick={vote}
          disabled={voted || pending}
          className={cn(
            "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
            voted ? "border-primary bg-primary/10 text-primary" : "border-border/60 text-muted-foreground hover:text-foreground",
          )}
        >
          <ThumbsUp className="size-3.5" />
          Helpful {helpful > 0 && <span className="tabular-nums">({helpful})</span>}
        </button>
      </div>

      {review.sellerReply && (
        <div className="mt-4 rounded-xl border border-primary/30 bg-primary/5 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
            <MessageSquare className="size-3.5" />
            THE PLUG replied
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{review.sellerReply}</p>
        </div>
      )}
    </article>
  )
}

function ReviewForm({ productId, slug, onClose }: { productId: string; slug: string; onClose: () => void }) {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  function submit() {
    setError(null)
    if (!rating) return setError("Please pick a star rating.")
    if (body.trim().length < 10) return setError("Reviews need at least 10 characters.")
    start(async () => {
      const res = await submitReview({ productId, slug, rating, title, body })
      if (res.ok) {
        onClose()
      } else {
        setError(res.error ?? "Something went wrong.")
      }
    })
  }

  return (
    <div className="mt-5 rounded-3xl border border-primary/40 bg-card/60 p-6">
      <h3 className="font-display text-lg font-bold">Share your experience</h3>
      <div className="mt-4 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(0)}
            onClick={() => setRating(i)}
            aria-label={`${i} star${i > 1 ? "s" : ""}`}
          >
            <Star
              className={cn(
                "size-8 transition-transform hover:scale-110",
                i <= (hover || rating) ? "fill-accent text-accent" : "fill-transparent text-muted-foreground/40",
              )}
            />
          </button>
        ))}
      </div>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={80}
        placeholder="Sum it up (optional)"
        className="mt-4 w-full rounded-xl border border-border/60 bg-background/60 px-4 py-3 text-sm focus:border-primary focus:outline-none"
      />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={4}
        maxLength={1000}
        placeholder="What did you think? Performance, support, quality..."
        className="mt-3 w-full resize-none rounded-xl border border-border/60 bg-background/60 px-4 py-3 text-sm leading-relaxed focus:border-primary focus:outline-none"
      />
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      <div className="mt-4 flex items-center gap-3">
        <button
          onClick={submit}
          disabled={pending}
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-60 glow-purple"
        >
          {pending ? "Posting..." : "Post review"}
        </button>
        <button onClick={onClose} className="text-sm font-medium text-muted-foreground hover:text-foreground">
          Cancel
        </button>
      </div>
    </div>
  )
}
