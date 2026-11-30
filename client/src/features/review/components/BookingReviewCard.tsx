import { useState, useEffect } from "react"
import { Star, MessageSquareQuote, Edit3, Sparkles } from "lucide-react"
import { reviewApi } from "@/shared/apis/review.api"
import type { ReviewDto } from "@/shared/types/review.types"
import { useReviewModalStore } from "../store/review-modal.store"

interface BookingReviewCardProps {
  bookingId: string
  stationId: string
  stationName: string
  stationImage?: string
  serviceType: string
  dateTime: string
  bookingNumber: string
  bookingStatus: string
}

const RATING_SENTIMENTS: Record<number, { label: string; color: string; desc: string }> = {
  1: {
    label: "Poor",
    color: "text-destructive bg-destructive/10 border-destructive/20",
    desc: "Needs improvement",
  },
  2: {
    label: "Fair",
    color: "text-warning bg-warning/10 border-warning/20",
    desc: "Satisfactory with caveats",
  },
  3: {
    label: "Good",
    color: "text-info bg-info/10 border-info/20",
    desc: "Solid wash experience",
  },
  4: {
    label: "Very Good",
    color: "text-info bg-info/10 border-info/20",
    desc: "Great quality & service",
  },
  5: {
    label: "Excellent",
    color: "text-success bg-success/10 border-success/20",
    desc: "Outstanding wash experience!",
  },
}

export function BookingReviewCard({
  bookingId,
  stationId,
  stationName,
  stationImage,
  serviceType,
  dateTime,
  bookingNumber,
  bookingStatus,
}: BookingReviewCardProps) {
  const [review, setReview] = useState<ReviewDto | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(bookingStatus === "COMPLETED")
  const openReviewModal = useReviewModalStore((state) => state.openReviewModal)

  useEffect(() => {
    if (bookingStatus !== "COMPLETED") {
      return
    }

    let isMounted = true
    reviewApi
      .getByBooking(bookingId)
      .then((existing) => {
        if (isMounted) {
          setReview(existing)
          setIsLoading(false)
        }
      })
      .catch(() => {
        if (isMounted) {
          setReview(null)
          setIsLoading(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [bookingId, bookingStatus])

  if (bookingStatus !== "COMPLETED") {
    return null
  }

  const handleOpenModal = () => {
    openReviewModal(
      {
        bookingId,
        stationId,
        stationName,
        stationImage,
        serviceType,
        dateTime,
        bookingNumber,
      },
      review,
      (savedReview) => {
        setReview(savedReview)
      }
    )
  }

  if (isLoading) {
    return (
      <div className="p-6 rounded-3xl border border-border bg-card/60 animate-pulse space-y-4">
        <div className="h-4 w-32 bg-muted rounded" />
        <div className="h-16 bg-muted/50 rounded-2xl" />
      </div>
    )
  }

  if (!review) {
    return (
      <div className="relative overflow-hidden p-6 sm:p-7 rounded-3xl border border-border/80 bg-gradient-to-br from-card via-card to-primary/5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-warning animate-pulse" />
              <h3 className="text-base font-bold text-foreground">How was your wash experience?</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Help us and fellow drivers know how {stationName} performed.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenModal}
            className="px-5 py-3 rounded-2xl bg-primary text-primary-foreground text-xs font-bold shadow-lg shadow-primary/25 hover:bg-primary/90 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2 shrink-0"
          >
            <Star size={15} className="fill-warning text-warning" />
            <span>Rate Experience</span>
          </button>
        </div>
      </div>
    )
  }

  const sentiment = RATING_SENTIMENTS[review.rating] || RATING_SENTIMENTS[5]
  const MAX_REVIEW_EDITS = 2
  const remainingEdits = Math.max(0, MAX_REVIEW_EDITS - (review.updateCount || 0))
  const canEdit = remainingEdits > 0

  return (
    <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl border border-border bg-card shadow-xl space-y-5 text-left">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-warning/10 text-warning border border-warning/20">
            <MessageSquareQuote size={18} />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Your Rating &amp; Review</h3>
            <span className="text-[11px] text-muted-foreground">
              {review.updatedAt
                ? `Updated ${new Date(review.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
                : review.createdAt
                  ? `Reviewed ${new Date(review.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
                  : "Verified Customer Review"}
            </span>
          </div>
        </div>

        {canEdit ? (
          <button
            type="button"
            onClick={handleOpenModal}
            className="px-3.5 py-1.5 rounded-xl border border-border bg-muted/40 hover:bg-muted text-foreground text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 group"
            title={`${remainingEdits} edit${remainingEdits === 1 ? "" : "s"} remaining`}
          >
            <Edit3 size={13} className="text-primary group-hover:scale-110 transition-transform" />
            <span>Edit Review</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                remainingEdits === 1
                  ? "bg-warning/15 text-warning border border-warning/30"
                  : "bg-primary/10 text-primary border border-primary/20"
              }`}
            >
              {remainingEdits} left
            </span>
          </button>
        ) : (
          <div
            className="px-3 py-1.5 rounded-xl border border-border/60 bg-muted/20 text-muted-foreground text-xs font-semibold flex items-center gap-1.5 cursor-not-allowed select-none opacity-75"
            title="Maximum of 2 edits reached"
          >
            <Edit3 size={13} className="text-muted-foreground/50" />
            <span>0 edits left</span>
          </div>
        )}
      </div>

      {/* Rating Stars & Sentiment */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              size={18}
              className={
                star <= review.rating
                  ? "fill-warning text-warning"
                  : "text-muted-foreground/30 fill-transparent"
              }
            />
          ))}
        </div>
        <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold border ${sentiment.color}`}>
          {sentiment.label} ({review.rating}/5)
        </span>
        {review.updateCount > 0 && (
          <span className="text-[10px] text-muted-foreground font-mono">
            (edited {review.updateCount}/{MAX_REVIEW_EDITS})
          </span>
        )}
      </div>

      {/* Review Comment Body */}
      {review.comment ? (
        <div className="p-4 rounded-2xl bg-muted/40 border border-border/80">
          <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed italic">
            "{review.comment}"
          </p>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground italic">No detailed comments added.</p>
      )}
    </div>
  )
}
