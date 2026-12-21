"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Star } from "@/components/common/icons";
import { Loader2, PenLine, X } from "lucide-react";
import { Reveal, SectionHeader, GoldButton } from "@/components/common/Primitives";
import { submitReview } from "@/app/(website)/actions";
import { cn } from "@/lib/utils";

// Up to six reviews: two 5★, three 4★ and one 3★, newest first. When a rating
// runs short, the remaining slots are filled from the other reviews.
const MIX = [
  [5, 2],
  [4, 3],
  [3, 1],
];
// Display order, so the grid reads naturally rather than sorted by stars.
const LAYOUT = [5, 4, 5, 4, 3, 4];
const LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

const rating = (t) => t.rating || 5;
const newestFirst = (a, b) => (b.id || 0) - (a.id || 0);

function pickShowcase(items) {
  const chosen = [];
  for (const [stars, count] of MIX) {
    chosen.push(...items.filter((t) => rating(t) === stars).sort(newestFirst).slice(0, count));
  }
  const rest = items
    .filter((t) => !chosen.includes(t))
    .sort((a, b) => rating(b) - rating(a) || newestFirst(a, b));
  while (chosen.length < 6 && rest.length) chosen.push(rest.shift());

  // Arrange in LAYOUT order where possible, then whatever is left.
  const pool = [...chosen];
  const ordered = [];
  for (const stars of LAYOUT) {
    const k = pool.findIndex((t) => rating(t) === stars);
    if (k !== -1) ordered.push(pool.splice(k, 1)[0]);
  }
  return [...ordered, ...pool];
}

function Stars({ value, size = "h-4 w-4" }) {
  return (
    <div className="flex gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={cn(size, s <= value ? "fill-[#f5c451] text-[#f5c451]" : "fill-transparent text-[#5b564b]")}
        />
      ))}
    </div>
  );
}

function ReviewCard({ t }) {
  return (
    <article className="glass-panel-strong flex h-full flex-col rounded-3xl border border-[rgba(212,175,55,0.18)] p-6 transition hover:border-[rgba(245,196,81,0.45)]">
      <Stars value={rating(t)} />
      <p className="mt-4 line-clamp-6 text-[15px] leading-relaxed text-[#e6e2d6]">&ldquo;{t.quote}&rdquo;</p>
      <div className="mt-auto flex items-center gap-3 pt-6">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold-gradient font-display font-bold text-[#0a0805]">
          {t.name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-[#f2f0eb]">{t.name}</div>
          {t.role ? (
            <div className="truncate text-[11px] uppercase tracking-widest text-[#a19c8f]">{t.role}</div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

const fieldClass =
  "w-full rounded-lg border border-[rgba(212,175,55,0.25)] bg-[rgba(10,8,5,0.6)] px-3 py-2.5 text-sm text-[#f2f0eb] outline-none focus:border-[#f5c451]";

function ReviewDialog({ open, onClose }) {
  const ref = useRef(null);
  const [state, formAction, pending] = useActionState(submitReview, { ok: false });
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const errors = state?.errors || {};
  const shown = hover || stars;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby="review-title"
      className="m-auto w-[min(520px,calc(100vw-24px))] max-h-[calc(100dvh-24px)] overflow-y-auto rounded-3xl border border-[rgba(212,175,55,0.3)] bg-[#100e0a] p-0 text-[#f2f0eb] shadow-[0_30px_90px_#000c] backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="relative p-6 sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-white/15 text-[#c9c4b8] hover:bg-white/10"
        >
          <X size={16} />
        </button>

        {state?.ok ? (
          <div className="py-6 text-center">
            <div className="mx-auto flex w-fit gap-1">
              <Stars value={stars || 5} size="h-7 w-7" />
            </div>
            <h3 id="review-title" className="mt-5 font-display text-2xl font-bold">Thank you for your review!</h3>
            <p className="mt-2 text-sm text-[#c9c4b8]">
              {state.published
                ? "Your review is now live on the website."
                : "Your review has been sent to the LK team and will appear after it's checked."}
            </p>
            <GoldButton type="button" onClick={onClose} className="mx-auto mt-6 justify-center">
              Done
            </GoldButton>
          </div>
        ) : (
          <form action={formAction} className="space-y-5">
            <div>
              <h3 id="review-title" className="font-display text-2xl font-bold">Rate your experience</h3>
              <p className="mt-1 text-sm text-[#a19c8f]">How has learning with LK helped your trading?</p>
            </div>

            <div>
              <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Star rating">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={stars === s}
                    aria-label={`${s} star${s > 1 ? "s" : ""}, ${LABELS[s]}`}
                    onClick={() => setStars(s)}
                    onMouseEnter={() => setHover(s)}
                    className="rounded-md p-0.5 transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-[#f5c451]"
                  >
                    <Star
                      className={cn(
                        "h-9 w-9 transition-colors",
                        s <= shown ? "fill-[#f5c451] text-[#f5c451]" : "fill-transparent text-[#5b564b]",
                      )}
                    />
                  </button>
                ))}
                <span className="ml-3 text-sm font-semibold text-[#f5c451]">{LABELS[shown]}</span>
              </div>
              <input type="hidden" name="rating" value={stars || ""} />
              {errors.rating ? <p className="mt-1 text-xs text-[#e6483c]">{errors.rating}</p> : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-widest text-[#a19c8f]">Your name</span>
                <input name="name" maxLength={60} autoComplete="name" placeholder="e.g. Rahul S." className={fieldClass} />
                {errors.name ? <span className="mt-1 block text-xs text-[#e6483c]">{errors.name}</span> : null}
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-widest text-[#a19c8f]">
                  You trade <span className="normal-case tracking-normal">(optional)</span>
                </span>
                <input name="role" maxLength={60} placeholder="e.g. Options Trader" className={fieldClass} />
                {errors.role ? <span className="mt-1 block text-xs text-[#e6483c]">{errors.role}</span> : null}
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-widest text-[#a19c8f]">Your review</span>
              <textarea
                name="quote"
                rows={4}
                maxLength={600}
                placeholder="Share what you learned and how it changed your trading…"
                className={fieldClass}
              />
              {errors.quote ? <span className="mt-1 block text-xs text-[#e6483c]">{errors.quote}</span> : null}
            </label>

            {/* Honeypot — hidden from people, irresistible to bots. */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute h-0 w-0 opacity-0" />

            <GoldButton type="submit" disabled={pending} className="w-full justify-center">
              {pending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Sending…
                </>
              ) : (
                "Post review"
              )}
            </GoldButton>
            {state?.message ? <p role="status" className="text-sm font-medium text-[#e6483c]">{state.message}</p> : null}
          </form>
        )}
      </div>
    </dialog>
  );
}

export default function Testimonials({ section, items }) {
  const [open, setOpen] = useState(false);
  const [dialogKey, setDialogKey] = useState(0);
  const showcase = pickShowcase(items);

  const openDialog = () => {
    setDialogKey((k) => k + 1); // fresh form each time
    setOpen(true);
  };

  return (
    <section className="relative py-24">
      <SectionHeader eyebrow={section.eyebrow} title={section.title} gold={section.subtitle} />

      <div className="mt-8 flex justify-center px-4">
        <GoldButton type="button" onClick={openDialog}>
          <PenLine className="h-4 w-4" /> Write a review
        </GoldButton>
      </div>

      {showcase.length ? (
        <div className="mx-auto mt-10 grid max-w-7xl grid-cols-1 gap-5 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
          {showcase.map((t, k) => (
            <Reveal key={t.id ?? `${t.name}-${k}`} delay={Math.min(k, 5) * 0.05} className="h-full">
              <ReviewCard t={t} />
            </Reveal>
          ))}
        </div>
      ) : (
        <p className="mt-10 text-center text-sm text-[#a19c8f]">Be the first to share your experience.</p>
      )}

      <ReviewDialog key={dialogKey} open={open} onClose={() => setOpen(false)} />
    </section>
  );
}
