"use client";

import {
  ArrowRight, BookOpenCheck, Brain, Check,
  FlaskConical, MousePointer2, NotebookPen, ShieldCheck, X,
} from "lucide-react";
import { Reveal } from "@/components/common/Primitives";

// ── Card illustrations ────────────────────────────────────────────────────
// Each card's `iconKey` (editable in the admin) picks one of these. Unknown
// keys fall back to the checklist so a typo never breaks the carousel.

function Hesitate() {
  return (
    <div className="ts-hesitate" aria-hidden="true">
      <span className="ts-q">?</span>
      <span className="ts-btn ts-buy">BUY</span>
      <span className="ts-btn ts-sell">SELL</span>
      <MousePointer2 className="ts-cursor" />
    </div>
  );
}

function Checklist() {
  const items = [
    { label: "Setups", ok: true },
    { label: "Indicators", ok: true },
    { label: "Process", ok: false },
  ];
  return (
    <ul className="ts-pills" aria-hidden="true">
      {items.map((it, i) => (
        <li key={it.label} data-missing={it.ok ? undefined : "true"} style={{ "--i": i }}>
          {it.ok ? <Check /> : <X />} {it.label}
        </li>
      ))}
    </ul>
  );
}

function Loop() {
  return (
    <div className="ts-loop" aria-hidden="true">
      <svg viewBox="0 0 160 160">
        <circle className="ts-loopRing" cx="80" cy="80" r="58" />
        <g className="ts-loopSpin">
          <circle cx="80" cy="22" r="5" fill="#ef5350" />
        </g>
      </svg>
      {["Losses", "Revenge", "Overtrade", "Doubt"].map((l, i) => (
        <span key={l} className="ts-loopLabel" data-pos={i}>
          {l}
        </span>
      ))}
      <span className="ts-loopCenter">repeat</span>
    </div>
  );
}

function Curves() {
  return (
    <svg className="ts-curves" viewBox="0 0 300 130" aria-hidden="true">
      <path
        className="ts-curve ts-curveAm"
        pathLength="1"
        d="M10 72 L38 48 L58 92 L84 38 L106 98 L128 58 L150 106 L176 70 L200 114 L226 84 L252 120 L290 106"
      />
      <path
        className="ts-curve ts-curvePro"
        pathLength="1"
        d="M10 112 C 60 102, 82 92, 112 82 S 172 62, 202 50 S 262 24, 290 16"
      />
      <text x="290" y="8" textAnchor="end" className="ts-curveLabel" fill="#4ade80">
        System
      </text>
      <text x="10" y="128" className="ts-curveLabel" fill="#ef5350">
        Emotion
      </text>
    </svg>
  );
}

function Compare() {
  const rows = [
    ["Change rules after every loss", "Fixed, written rules"],
    ["No idea what works", "Journal-proven edge"],
  ];
  return (
    <div className="ts-compare" aria-hidden="true">
      {rows.flatMap(([bad, good], i) => [
        <p key={bad}>
          <X /> {bad}
        </p>,
        <p key={good} data-good="true" style={{ "--i": i }}>
          <Check /> {good}
        </p>,
      ])}
    </div>
  );
}

function Rule() {
  return (
    <div className="ts-rule" aria-hidden="true">
      <span style={{ "--i": 0 }}>
        <b className="ts-k1">IF</b> price taps my zone
      </span>
      <span style={{ "--i": 1 }}>
        <b className="ts-k1">AND</b> structure confirms
      </span>
      <span style={{ "--i": 2 }}>
        <b className="ts-k2">THEN</b> enter · risk 1%
      </span>
      <span style={{ "--i": 3 }}>
        <b className="ts-k3">ELSE</b> wait<i className="ts-caret" />
      </span>
    </div>
  );
}

function Stack() {
  const items = [
    { Icon: BookOpenCheck, label: "Strategy" },
    { Icon: FlaskConical, label: "Backtesting" },
    { Icon: ShieldCheck, label: "Risk rules" },
    { Icon: NotebookPen, label: "Journal" },
    { Icon: Brain, label: "Psychology" },
  ];
  return (
    <ul className="ts-stack" aria-hidden="true">
      {items.map(({ Icon, label }, i) => (
        <li key={label} style={{ "--i": i }}>
          <Icon /> {label}
        </li>
      ))}
    </ul>
  );
}

function Pulse() {
  const d = "M10 80 L70 80 L90 80 L105 40 L120 110 L135 60 L150 80 L290 80";
  return (
    <svg className="ts-pulse" viewBox="0 0 300 130" aria-hidden="true">
      <path className="ts-pulseBg" d={d} />
      <path className="ts-pulseLine" pathLength="1" d={d} />
      <circle className="ts-pulseDot" cx="290" cy="80" r="5" />
      <text x="290" y="60" textAnchor="end" className="ts-pulseLabel">
        In control
      </text>
    </svg>
  );
}

const VISUALS = {
  "visual-hesitate": { C: Hesitate },
  "visual-checklist": { C: Checklist },
  "visual-loop": { C: Loop },
  "visual-curves": { C: Curves },
  "visual-compare": { C: Compare },
  "visual-rule": { C: Rule, dark: true },
  "visual-stack": { C: Stack },
  "visual-pulse": { C: Pulse },
};

// ── Endless loop ──────────────────────────────────────────────────────────
// The cards slide right to left forever: the strip holds them twice and moves
// by exactly one set, so the loop is seamless. Hover or keyboard focus pauses
// it; with reduced motion it becomes a swipeable row instead.

function Card({ step, i, total, ctaText, ctaLink, duplicate }) {
  const v = VISUALS[step.iconKey] || VISUALS["visual-checklist"];
  const last = i === total - 1;
  const external = /^https?:\/\//.test(ctaLink || "");
  return (
    <article
      className={`ts-card${duplicate ? " ts-dup" : ""}`}
      {...(duplicate
        ? { "aria-hidden": true, inert: true }
        : { role: "group", "aria-label": `${i + 1} of ${total}: ${step.meta}` })}
    >
      <div className={`ts-visual${v.dark ? " ts-visualDark" : ""}`}>
        <v.C />
      </div>
      <p className="ts-kicker">
        <span>{String(i + 1).padStart(2, "0")}</span> {step.meta}
      </p>
      <h3 className="ts-title">{step.title}</h3>
      <p className="ts-body">{step.body}</p>
      {last && ctaText ? (
        <a
          href={ctaLink || "#"}
          className="ts-cta"
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {ctaText} <ArrowRight className="h-4 w-4" />
        </a>
      ) : null}
    </article>
  );
}

export default function TradeSystem({ section, steps }) {
  const f = section.fields || {};
  const props = { total: steps.length, ctaText: f.ctaText, ctaLink: f.ctaLink };

  return (
    <section id="system" aria-labelledby="system-title" className="relative overflow-hidden py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <p className="eyebrow">{section.eyebrow}</p>
          <h2
            id="system-title"
            className="mt-3 font-display text-3xl font-bold leading-tight text-[#f2f0eb] sm:text-4xl md:text-[44px]"
          >
            {section.title} <span className="text-gold-gradient">{section.subtitle}</span>
          </h2>
        </Reveal>
      </div>

      <div className="ts-marquee mt-8" aria-label="Why trading without a system keeps you stuck">
        <div className="ts-strip" style={{ "--ts-dur": `${Math.max(steps.length, 1) * 8}s` }}>
          {steps.map((step, i) => (
            <Card key={step.title} step={step} i={i} {...props} />
          ))}
          {steps.map((step, i) => (
            <Card key={`dup-${step.title}`} step={step} i={i} {...props} duplicate />
          ))}
        </div>
      </div>
    </section>
  );
}
