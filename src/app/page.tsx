"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Camera, Sparkles, Shirt, Check, ShieldCheck, Info } from "lucide-react";
import {
  CATEGORY_GROUPS,
  FASHION_CATEGORIES,
  PLAN_LIMITS,
  STYLE_PERSONALITIES,
} from "@/lib/constants";
import { useApp } from "@/components/AppContext";

export default function HomePage() {
  const { aiStatus } = useApp();

  return (
    <div className="page-shell" style={{ paddingTop: "var(--header-h)" }}>
      {/* Editorial Hero */}
      <section className="container">
        <div className="hero-editorial">
          <div className="hero-copy fade-up">
            <span className="eyebrow">Fashionex · Style AI</span>
            <h1 className="hero-headline">
              Your Style.<br />
              Your Confidence.<br />
              <em>Our AI.</em>
            </h1>
            <p className="hero-tagline">
              An editorial fashion assistant crafted for men and women. Receive honest outfit
              critiques powered by real vision AI, discover culturally mindful looks, and curate
              a digital wardrobe that moves effortlessly across every occasion.
            </p>
            <div className="hero-actions">
              <Link href="/rate" className="btn btn-primary" id="hero-cta-rate">
                <Camera size={16} strokeWidth={1.6} />
                Rate My Outfit
              </Link>
              <Link href="/stylist" className="btn btn-outline" id="hero-cta-stylist">
                <Sparkles size={16} strokeWidth={1.6} />
                Open AI Stylist
              </Link>
            </div>

            <div className="hero-stats">
              <div>
                <div className="hero-stat-num">26</div>
                <div className="hero-stat-label">Fashion Categories</div>
              </div>
              <div>
                <div className="hero-stat-num">10</div>
                <div className="hero-stat-label">Style Personalities</div>
              </div>
              <div>
                <div className="hero-stat-num">Live</div>
                <div className="hero-stat-label">Vision &amp; Imagen AI</div>
              </div>
            </div>
          </div>

          <div className="hero-visual fade-up">
            <img
              src="/images/hero-editorial.jpg"
              alt="Fashionex editorial lookbook showing tailored black suits, ivory shirts, and soft lavender accents"
            />
            <div className="hero-caption-bar">
              <div>
                <div style={{ fontSize: "10px", letterSpacing: "0.2em", textTransform: "uppercase", opacity: 0.8 }}>
                  Edit 01 · Monochrome Atelier
                </div>
                <div className="font-serif" style={{ fontSize: "1.35rem", marginTop: 2 }}>
                  Tailored Minimalism
                </div>
              </div>
              <Link
                href="/stylist?style=minimalist"
                style={{
                  fontSize: "11px",
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  borderBottom: "1px solid rgba(255,255,255,0.6)",
                  paddingBottom: 2,
                }}
              >
                Explore <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Transparent AI Engine Status */}
      {aiStatus && (
        <section className="container" style={{ marginBottom: 32 }}>
          <div className={`notice ${aiStatus.configured ? "notice-success" : "notice-purple"}`}>
            {aiStatus.configured ? (
              <ShieldCheck size={18} strokeWidth={1.6} style={{ flexShrink: 0, marginTop: 2 }} />
            ) : (
              <Info size={18} strokeWidth={1.6} style={{ flexShrink: 0, marginTop: 2, color: "var(--purple-deep)" }} />
            )}
            <div style={{ fontSize: "0.86rem" }}>
              <strong>
                {aiStatus.configured
                  ? `Connected AI Engine: ${aiStatus.provider?.toUpperCase()} (${aiStatus.visionModel})`
                  : "Live AI Mode Ready — Connect Your API Key"}
              </strong>{" "}
              <span style={{ color: aiStatus.configured ? "inherit" : "var(--ink-muted)" }}>
                {aiStatus.configured
                  ? "Outfit photo ratings, stylist recommendations, and outfit visualization run live."
                  : "Set GEMINI_API_KEY or OPENAI_API_KEY in .env.local to activate real outfit analysis and visualization. Zero fake scores are used."}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Core Capabilities */}
      <section className="editorial-section">
        <div className="container">
          <div className="section-header-row">
            <div>
              <span className="eyebrow">The Suite</span>
              <h2 className="section-title" style={{ marginTop: 8 }}>
                Refined styling, engineered around you
              </h2>
            </div>
            <Link href="/wardrobe" className="btn btn-outline btn-sm">
              Open Wardrobe <ArrowRight size={14} />
            </Link>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 20,
            }}
          >
            <Link href="/rate" className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <Camera size={22} strokeWidth={1.35} color="var(--purple-deep)" />
              <h3 className="font-serif" style={{ fontSize: "1.6rem", fontWeight: 500 }}>
                AI Outfit Rating
              </h3>
              <p style={{ fontSize: "0.9rem", color: "var(--ink-muted)" }}>
                Upload or photograph your look. Receive a respectful score out of 10 with top, bottom,
                shoes, accessories, color harmony, and alternative styling advice.
              </p>
            </Link>
            <Link href="/stylist" className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <Sparkles size={22} strokeWidth={1.35} color="var(--purple-deep)" />
              <h3 className="font-serif" style={{ fontSize: "1.6rem", fontWeight: 500 }}>
                AI Stylist &amp; Generator
              </h3>
              <p style={{ fontSize: "0.9rem", color: "var(--ink-muted)" }}>
                Build complete outfits from your profile, climate, budget, and occasion — or mix and
                match across 26 fashion categories with AI look visualization.
              </p>
            </Link>
            <Link href="/wardrobe" className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <Shirt size={22} strokeWidth={1.35} color="var(--purple-deep)" />
              <h3 className="font-serif" style={{ fontSize: "1.6rem", fontWeight: 500 }}>
                Virtual Wardrobe
              </h3>
              <p style={{ fontSize: "0.9rem", color: "var(--ink-muted)" }}>
                Archive private photos of the garments you already own. Let Fashionex combine your
                existing pieces into fresh daily and occasion outfits.
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* 10 Style Personalities */}
      <section className="editorial-section" style={{ background: "var(--bg-porcelain)" }}>
        <div className="container">
          <div className="section-header-row">
            <div>
              <span className="eyebrow">Identity</span>
              <h2 className="section-title" style={{ marginTop: 8 }}>
                Ten style personalities
              </h2>
            </div>
            <p className="page-lead" style={{ maxWidth: 420 }}>
              Select an aesthetic to calibrate your recommendations across tailoring, proportions,
              and color theory.
            </p>
          </div>

          <div className="style-grid">
            {STYLE_PERSONALITIES.map((style) => (
              <Link
                key={style.id}
                href={`/stylist?style=${encodeURIComponent(style.id)}`}
                className="style-card"
                id={`style-card-${style.id}`}
              >
                <div className="style-card-media">
                  <img src={style.image} alt={`${style.name} fashion lookbook`} />
                </div>
                <div className="style-card-body">
                  <span style={{ fontSize: "10px", letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--purple-deep)", fontWeight: 600 }}>
                    {style.mood}
                  </span>
                  <div className="style-card-title">{style.name}</div>
                  <p className="style-card-sub">{style.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Complete 26 Fashion Categories */}
      <section className="editorial-section">
        <div className="container">
          <div className="split-grid" style={{ alignItems: "center" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              <div>
                <span className="eyebrow">Complete Index · 26 Categories</span>
                <h2 className="section-title" style={{ marginTop: 8 }}>
                  Every garment, jewel, and occasion edit
                </h2>
                <p className="page-lead" style={{ marginTop: 10 }}>
                  From crisp shirts and hoodies to nose rings, watches, swimwear, traditional attire,
                  and formalwear — style across the entire wardrobe spectrum.
                </p>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                {CATEGORY_GROUPS.map((group) => (
                  <div key={group}>
                    <div
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        letterSpacing: "0.16em",
                        textTransform: "uppercase",
                        color: "var(--ink-subtle)",
                        marginBottom: 8,
                      }}
                    >
                      {group}
                    </div>
                    <div className="chip-group">
                      {FASHION_CATEGORIES.filter((c) => c.group === group).map((cat) => (
                        <Link
                          key={cat.id}
                          href={`/stylist?tab=generator&category=${encodeURIComponent(cat.label)}`}
                          className="chip"
                        >
                          {cat.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                borderRadius: "var(--radius-xs)",
                overflow: "hidden",
                border: "1px solid var(--border)",
                boxShadow: "var(--shadow-sm)",
                background: "var(--bg-porcelain)",
              }}
            >
              <img
                src="/images/accessories-flatlay.jpg"
                alt="Curated fashion accessories flatlay featuring black leather bag, watch, sunglasses, pearl necklace, hoop earrings, nose ring, boot, and soft lavender scarf"
                style={{ width: "100%", height: "auto", objectFit: "cover" }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Free vs Premium Plans */}
      <section className="editorial-section" style={{ background: "var(--bg-porcelain)" }}>
        <div className="container">
          <div className="section-header-row">
            <div>
              <span className="eyebrow">Membership</span>
              <h2 className="section-title" style={{ marginTop: 8 }}>
                Free &amp; Premium plans
              </h2>
            </div>
            <Link href="/profile?tab=plan" className="btn btn-outline btn-sm">
              Manage Membership
            </Link>
          </div>

          <div className="two-col" style={{ gap: 24 }}>
            <div className="card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div>
                <span className="eyebrow" style={{ color: "var(--ink-subtle)" }}>
                  Essential
                </span>
                <h3 className="font-serif" style={{ fontSize: "2.2rem", fontWeight: 400, marginTop: 4 }}>
                  {PLAN_LIMITS.free.name}
                </h3>
                <div style={{ marginTop: 6 }}>
                  <span style={{ fontSize: "1.9rem", fontWeight: 600 }}>{PLAN_LIMITS.free.price}</span>{" "}
                  <span style={{ color: "var(--ink-subtle)", fontSize: "0.88rem" }}>
                    / {PLAN_LIMITS.free.period}
                  </span>
                </div>
              </div>
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
                {PLAN_LIMITS.free.features.map((feat) => (
                  <li key={feat} style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: "0.92rem", color: "var(--ink-soft)" }}>
                    <Check size={16} color="var(--ink)" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <Link href="/profile?tab=plan" className="btn btn-outline" style={{ marginTop: "auto" }}>
                Start Free
              </Link>
            </div>

            <div className="card-obsidian" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div>
                <span className="eyebrow" style={{ color: "#c9b8f5" }}>
                  Atelier Access
                </span>
                <h3 className="font-serif" style={{ fontSize: "2.2rem", fontWeight: 400, marginTop: 4, color: "#fff" }}>
                  {PLAN_LIMITS.premium.name}
                </h3>
                <div style={{ marginTop: 6 }}>
                  <span style={{ fontSize: "1.9rem", fontWeight: 600 }}>{PLAN_LIMITS.premium.price}</span>{" "}
                  <span style={{ color: "rgba(255,255,255,0.68)", fontSize: "0.88rem" }}>
                    / {PLAN_LIMITS.premium.period}
                  </span>
                </div>
              </div>
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
                {PLAN_LIMITS.premium.features.map((feat) => (
                  <li key={feat} style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: "0.92rem", color: "rgba(255,255,255,0.88)" }}>
                    <Check size={16} color="#c9b8f5" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <Link href="/profile?tab=plan" className="btn btn-purple" style={{ marginTop: "auto" }}>
                Explore Premium
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
