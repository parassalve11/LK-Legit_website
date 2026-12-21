"use server";

import { LeadSchema, fieldErrors } from "@/lib/validations";
import { after } from "next/server";
import { createLead } from "@/services/leads";
import { notifyNewLead } from "@/services/telegram";

// Very small in-memory throttle. Enough to stop casual form spam; a real
// deployment behind a proxy should also rate limit at the edge.
const hits = new Map();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 5;

function throttled(key) {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || now - entry.start > WINDOW_MS) {
    hits.set(key, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_PER_WINDOW;
}

export async function submitContact(prevState, formData) {
  const raw = Object.fromEntries(formData);

  // Honeypot — bots fill hidden fields, humans don't. Pretend success.
  if (raw.website) {
    return { ok: true, message: "Thanks — we'll be in touch shortly." };
  }

  const parsed = LeadSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error) };
  }

  if (throttled(parsed.data.email)) {
    return {
      ok: false,
      message: "You've sent several messages already. Please try again in a minute.",
    };
  }

  const alert = { ...parsed.data, title: "New contact form message" };
  try {
    await createLead({ ...parsed.data, type: "contact" });
    // Telegram alert runs after the response is sent, so it never slows the
    // form down and a Telegram outage can't make the submission fail.
    after(() => notifyNewLead(alert));
    return { ok: true, message: "Thanks — we'll be in touch shortly." };
  } catch (error) {
    console.error("[contact] save failed:", error?.message);
  }

  // Database unreachable: still deliver the message through Telegram.
  if (await notifyNewLead({ ...alert, title: "New contact form message (not saved in admin, database was down)" })) {
    return { ok: true, message: "Thanks — we'll be in touch shortly." };
  }
  return {
    ok: false,
    message: "We couldn't send your message right now. Please try again shortly or call us.",
  };
}

// ---------- visitor reviews ----------
// Reviews are stored as testimonials. 4★ and 5★ go live straight away; 1–3★
// wait hidden until an admin switches on "Show on website". Every review is
// also sent to Telegram.

const reviewHits = new Map();
const REVIEW_WINDOW_MS = 60 * 60_000;
const REVIEWS_PER_WINDOW = 3;
const AUTO_PUBLISH_FROM = 4;
const STARS = (n) => "★".repeat(n) + "☆".repeat(5 - n);

function reviewThrottled(key) {
  const now = Date.now();
  const entry = reviewHits.get(key);
  if (!entry || now - entry.start > REVIEW_WINDOW_MS) {
    reviewHits.set(key, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > REVIEWS_PER_WINDOW;
}

export async function submitReview(prevState, formData) {
  // Honeypot — pretend success so bots learn nothing.
  if (formData.get("website")) return { ok: true, published: true };

  const rating = Number(formData.get("rating"));
  const name = String(formData.get("name") || "").replace(/\s+/g, " ").trim();
  const role = String(formData.get("role") || "").replace(/\s+/g, " ").trim();
  const quote = String(formData.get("quote") || "").trim();

  const errors = {};
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = "Please choose a star rating.";
  if (name.length < 2 || name.length > 60) errors.name = "Please enter your name.";
  if (role.length > 60) errors.role = "Keep this short (60 characters).";
  if (quote.length < 20) errors.quote = "Please write at least 20 characters.";
  else if (quote.length > 600) errors.quote = "Please keep your review under 600 characters.";
  else if (/(https?:\/\/|www\.|\.(com|in|net|org|io)\b)/i.test(quote)) errors.quote = "Links aren't allowed in reviews.";
  if (Object.keys(errors).length) return { ok: false, errors };

  const { headers } = await import("next/headers");
  const ip = ((await headers()).get("x-forwarded-for") || "").split(",")[0].trim() || "local";
  if (reviewThrottled(ip)) {
    return { ok: false, message: "You've already sent a few reviews. Please try again later." };
  }

  const published = rating >= AUTO_PUBLISH_FROM;
  const alert = {
    name,
    phone: "",
    email: "",
    subject: `${STARS(rating)} (${rating}/5)${role ? ` · ${role}` : ""}`,
    subjectLabel: "Rating",
    message: quote,
    messageLabel: "Review",
  };

  try {
    const { prisma } = await import("@/lib/db");
    const count = await prisma.testimonial.count();
    await prisma.testimonial.create({
      data: { name, role, quote, rating, visible: published, order: count },
    });
    const { revalidatePath } = await import("next/cache");
    revalidatePath("/", "layout");
    after(() =>
      notifyNewLead({
        ...alert,
        title: published ? "New website review (live on the site)" : "New website review (hidden, approve it in Admin → Testimonials)",
      }),
    );
    return { ok: true, published };
  } catch (error) {
    console.error("[review] save failed:", error?.message);
  }

  // Database unreachable: at least deliver the review through Telegram.
  if (await notifyNewLead({ ...alert, title: "New website review (NOT saved, database was down)" })) {
    return { ok: true, published: false };
  }
  return { ok: false, message: "We couldn't send your review right now. Please try again shortly." };
}
