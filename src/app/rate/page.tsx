"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  Upload,
  Loader2,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Bookmark,
  Check,
} from "lucide-react";
import { OCCASIONS } from "@/lib/constants";
import type { OutfitRatingAnalysis } from "@/lib/ai";
import { useApp } from "@/components/AppContext";

interface RatingRecord {
  id: string;
  imageUrl: string;
  mediaId: string;
  overallScore: number;
  confidenceLevel: string;
  occasion: string | null;
  provider: string;
  model: string;
  analysis: OutfitRatingAnalysis;
  createdAt: string;
}

export default function RateOutfitPage() {
  const { user, usage, aiStatus, openAuthModal, refreshSession } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [occasion, setOccasion] = useState(OCCASIONS[0]);
  const [notes, setNotes] = useState("");
  const [dragActive, setDragActive] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; isNotConfigured?: boolean } | null>(null);
  const [result, setResult] = useState<RatingRecord | null>(null);
  const [history, setHistory] = useState<RatingRecord[]>([]);
  const [savedFlag, setSavedFlag] = useState(false);

  const loadHistory = useCallback(async () => {
    if (!user) {
      setHistory([]);
      return;
    }
    try {
      const res = await fetch("/api/rate-outfit", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history || []);
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  function handleSelectFile(next: File | null) {
    if (!next) return;
    setFile(next);
    setError(null);
    setSavedFlag(false);
    const readerUrl = URL.createObjectURL(next);
    setPreviewUrl(readerUrl);
  }

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal("register");
      return;
    }
    if (!file) {
      setError({ message: "Please upload or capture a photo of your outfit first." });
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setSavedFlag(false);

    try {
      const form = new FormData();
      form.append("file", file);
      form.append("occasion", occasion);
      form.append("notes", notes);

      const res = await fetch("/api/rate-outfit", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        setError({
          message: data.error || "Unable to rate outfit right now.",
          isNotConfigured: data.code === "AI_NOT_CONFIGURED",
        });
        return;
      }
      setResult(data.rating);
      await Promise.all([loadHistory(), refreshSession()]);
    } catch {
      setError({ message: "Network error while analyzing your outfit." });
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveLook(rating: RatingRecord) {
    const res = await fetch("/api/outfits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `${rating.occasion || "Rated"} Look (${rating.overallScore.toFixed(1)}/10)`,
        source: "rating",
        occasion: rating.occasion || undefined,
        mediaId: rating.mediaId,
        items: [
          `Top: ${rating.analysis.breakdown.top.item}`,
          `Bottom: ${rating.analysis.breakdown.bottom.item}`,
          `Shoes: ${rating.analysis.breakdown.shoes.item}`,
          `Accessories: ${rating.analysis.breakdown.accessories.item}`,
        ],
        rationale: rating.analysis.stylistNote,
      }),
    });
    if (res.ok) setSavedFlag(true);
  }

  const breakdownItems = result
    ? [
        { label: "Shirt / Top", value: result.analysis.breakdown.top },
        { label: "Pants / Skirt", value: result.analysis.breakdown.bottom },
        { label: "Shoes", value: result.analysis.breakdown.shoes },
        { label: "Accessories", value: result.analysis.breakdown.accessories },
        { label: "Colour Combination", value: { item: "Palette harmony", ...result.analysis.breakdown.colorCombination } },
        { label: "Outfit Coordination", value: { item: "Silhouette & balance", ...result.analysis.breakdown.overallCoordination } },
        { label: "Occasion Suitability", value: { item: result.occasion || "Target setting", ...result.analysis.breakdown.occasionSuitability } },
      ]
    : [];

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-header-row" style={{ marginBottom: 24 }}>
          <div>
            <span className="eyebrow">Vision AI Critique</span>
            <h1 className="section-title" style={{ marginTop: 8 }}>
              Rate your outfit honestly
            </h1>
            <p className="page-lead" style={{ marginTop: 10 }}>
              Upload a full-body photo or capture one live. Fashionex evaluates garments, palette,
              coordination, and occasion fit — respectfully, never judging your body or appearance.
            </p>
          </div>
          {usage && (
            <div className="plan-chip free">
              Ratings today: {usage.ratingsToday} / {usage.dailyRatingsLimit}
            </div>
          )}
        </div>

        {!aiStatus?.configured && (
          <div className="notice notice-purple" style={{ marginBottom: 24 }}>
            <AlertCircle size={18} color="var(--purple-deep)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: "0.88rem" }}>
              <strong>Live AI Vision key required.</strong> Configure <code>GEMINI_API_KEY</code> or{" "}
              <code>OPENAI_API_KEY</code> in <code>.env.local</code> to activate genuine photo
              analysis. Fashionex never fabricates scores or returns hardcoded critiques.
            </div>
          </div>
        )}

        <div className="split-grid">
          <form onSubmit={handleAnalyze} className="card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div
              className={`dropzone ${dragActive ? "active" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleSelectFile(e.dataTransfer.files?.[0] || null);
              }}
              onClick={() => fileInputRef.current?.click()}
              style={{ cursor: "pointer" }}
            >
              {previewUrl ? (
                <img src={previewUrl} alt="Selected outfit preview" className="dropzone-preview" />
              ) : (
                <>
                  <Upload size={28} strokeWidth={1.35} color="var(--purple-deep)" />
                  <div className="font-serif" style={{ fontSize: "1.55rem" }}>
                    Drop your outfit photo here
                  </div>
                  <p style={{ fontSize: "0.85rem", color: "var(--ink-muted)", maxWidth: "34ch" }}>
                    JPEG, PNG, or WebP up to 8 MB. Photos are stored privately and visible only to
                    your account.
                  </p>
                </>
              )}
            </div>

            <input
              ref={fileInputRef}
              id="rate-file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
            />
            <input
              ref={cameraInputRef}
              id="rate-camera-input"
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
            />

            <div className="two-col">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={14} /> Upload Photo
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => cameraInputRef.current?.click()}
              >
                <Camera size={14} /> Take Picture
              </button>
            </div>

            <label className="field">
              <span className="field-label">Occasion</span>
              <select className="select" value={occasion} onChange={(e) => setOccasion(e.target.value)}>
                {OCCASIONS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>

            <label className="field">
              <span className="field-label">Optional Context Note</span>
              <input
                className="input"
                placeholder="e.g. Outdoor evening wedding, warm weather"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>

            <button id="rate-analyze-btn" type="submit" className="btn btn-primary btn-full" disabled={loading}>
              {loading ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
              {loading ? "Analyzing with Vision AI..." : "Analyze Outfit"}
            </button>
          </form>

          {/* Analysis Results */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {error && (
              <div className={`notice ${error.isNotConfigured ? "notice-purple" : "notice-danger"}`} role="alert">
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>{error.isNotConfigured ? "Vision AI Not Connected" : "Analysis Error"}</strong>
                  <p style={{ marginTop: 4 }}>{error.message}</p>
                </div>
              </div>
            )}

            {loading && (
              <div className="card-tint" style={{ textAlign: "center", padding: "60px 24px" }}>
                <Loader2 size={28} className="spin" color="var(--purple-deep)" style={{ margin: "0 auto 14px" }} />
                <div className="font-serif" style={{ fontSize: "1.65rem" }}>
                  Inspecting garments &amp; harmony
                </div>
                <p style={{ color: "var(--ink-muted)", fontSize: "0.9rem", marginTop: 6 }}>
                  Checking tops, bottoms, footwear, accessories, color coordination, and fit...
                </p>
              </div>
            )}

            {!loading && result && (
              <div className="card" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                <div className="score-banner">
                  <div className="score-circle">
                    <span className="score-value">{result.overallScore.toFixed(1)}</span>
                    <span className="score-denom">/ 10</span>
                  </div>
                  <div style={{ flex: 1 }}>
                    <span className="eyebrow">
                      {result.provider.toUpperCase()} · {result.model}
                    </span>
                    <h2 className="font-serif" style={{ fontSize: "1.9rem", marginTop: 2 }}>
                      {result.occasion || "Outfit"} Critique
                    </h2>
                    <p style={{ fontSize: "0.86rem", color: "var(--ink-muted)", marginTop: 4 }}>
                      Detection confidence:{" "}
                      <strong style={{ textTransform: "capitalize", color: "var(--ink)" }}>
                        {result.confidenceLevel}
                      </strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => handleSaveLook(result)}
                    disabled={savedFlag}
                  >
                    {savedFlag ? <Check size={14} /> : <Bookmark size={14} />}
                    {savedFlag ? "Saved" : "Save"}
                  </button>
                </div>

                {result.analysis.unidentifiedItems?.length > 0 && (
                  <div className="notice notice-warning">
                    <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Limited Visibility Note:</strong> Our AI could not confidently identify:{" "}
                      {result.analysis.unidentifiedItems.join(", ")}. Upload a full-length well-lit
                      photo for complete scoring.
                    </div>
                  </div>
                )}

                <div style={{ background: "var(--purple-wash)", padding: 16, borderRadius: "var(--radius-xs)", border: "1px solid var(--purple-border)" }}>
                  <div className="eyebrow" style={{ marginBottom: 6 }}>Stylist Note</div>
                  <p style={{ fontSize: "0.94rem", color: "var(--ink-soft)" }}>{result.analysis.stylistNote}</p>
                </div>

                <div>
                  <div className="eyebrow" style={{ marginBottom: 10 }}>Item-by-Item Breakdown</div>
                  {breakdownItems.map((m) => (
                    <div key={m.label} className="metric-row">
                      <div className="metric-head">
                        <div>
                          <span style={{ fontWeight: 600, fontSize: "0.92rem" }}>{m.label}</span>
                          {m.value.item && (
                            <span style={{ color: "var(--ink-subtle)", fontSize: "0.84rem", marginLeft: 8 }}>
                              · {m.value.item}
                            </span>
                          )}
                        </div>
                        <span style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--purple-deep)" }}>
                          {Number(m.value.score).toFixed(1)}/10
                        </span>
                      </div>
                      <div className="metric-bar">
                        <div className="metric-fill" style={{ width: `${Math.min(100, Math.max(0, Number(m.value.score) * 10))}%` }} />
                      </div>
                      <p style={{ fontSize: "0.86rem", color: "var(--ink-muted)" }}>{m.value.feedback}</p>
                    </div>
                  ))}
                </div>

                <div className="two-col">
                  <div className="card-tint" style={{ padding: 18 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600, fontSize: "0.86rem", color: "var(--success)", marginBottom: 8 }}>
                      <CheckCircle2 size={15} /> What looks good
                    </div>
                    <ul style={{ paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6, fontSize: "0.86rem" }}>
                      {result.analysis.whatLooksGood?.map((t, i) => <li key={i}>{t}</li>)}
                    </ul>
                  </div>
                  <div className="card-tint" style={{ padding: 18 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600, fontSize: "0.86rem", color: "var(--warning)", marginBottom: 8 }}>
                      <AlertTriangle size={15} /> What doesn&apos;t match
                    </div>
                    <ul style={{ paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6, fontSize: "0.86rem" }}>
                      {result.analysis.whatDoesntMatch?.map((t, i) => <li key={i}>{t}</li>)}
                    </ul>
                  </div>
                </div>

                <div className="two-col">
                  <div>
                    <div className="eyebrow" style={{ marginBottom: 8 }}>What to change</div>
                    <ul style={{ paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6, fontSize: "0.88rem", color: "var(--ink-soft)" }}>
                      {result.analysis.whatShouldBeChanged?.map((t, i) => <li key={i}>{t}</li>)}
                    </ul>
                  </div>
                  <div>
                    <div className="eyebrow" style={{ marginBottom: 8 }}>How to improve</div>
                    <ul style={{ paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6, fontSize: "0.88rem", color: "var(--ink-soft)" }}>
                      {result.analysis.howToImprove?.map((t, i) => <li key={i}>{t}</li>)}
                    </ul>
                  </div>
                </div>

                {result.analysis.alternativeCombinations?.length > 0 && (
                  <div>
                    <div className="eyebrow" style={{ marginBottom: 10 }}>Recommended Alternatives</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {result.analysis.alternativeCombinations.map((alt, i) => (
                        <div key={i} className="card-tint" style={{ padding: 16 }}>
                          <div style={{ fontWeight: 600, marginBottom: 4 }}>{alt.title}</div>
                          <div style={{ fontSize: "0.85rem", color: "var(--purple-deep)", marginBottom: 6 }}>
                            {alt.items.join(" · ")}
                          </div>
                          <p style={{ fontSize: "0.86rem", color: "var(--ink-muted)" }}>{alt.whyItWorks}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!loading && !result && !error && (
              <div className="card-tint" style={{ padding: "48px 28px", textAlign: "center" }}>
                <div
                  style={{
                    width: 150,
                    aspectRatio: "3/4",
                    margin: "0 auto 20px",
                    overflow: "hidden",
                    borderRadius: "var(--radius-xs)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <img
                    src="/images/style-old-money.jpg"
                    alt="Editorial outfit reference"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                </div>
                <h2 className="font-serif" style={{ fontSize: "1.8rem", fontWeight: 400 }}>
                  Honest feedback, zero guesswork
                </h2>
                <p style={{ color: "var(--ink-muted)", fontSize: "0.9rem", maxWidth: "42ch", margin: "8px auto 0" }}>
                  For best results, photograph your entire outfit in natural light from head to toe.
                  If shoes or accessories are out of frame, Fashionex explicitly flags them.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Rating History */}
        {history.length > 0 && (
          <section className="editorial-section" style={{ marginTop: 48 }}>
            <div className="section-header-row">
              <div>
                <span className="eyebrow">Archive</span>
                <h2 className="section-title" style={{ fontSize: "2.1rem", marginTop: 6 }}>
                  Recent outfit ratings
                </h2>
              </div>
            </div>
            <div className="wardrobe-grid">
              {history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="wardrobe-card"
                  style={{ textAlign: "left" }}
                  onClick={() => setResult(item)}
                >
                  <div className="wardrobe-card-img">
                    <img src={item.imageUrl} alt={`${item.occasion || "Rated"} outfit`} />
                  </div>
                  <div className="wardrobe-card-info">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <strong className="font-serif" style={{ fontSize: "1.45rem" }}>
                        {item.overallScore.toFixed(1)}/10
                      </strong>
                      <span className="plan-chip free" style={{ fontSize: "9px", padding: "3px 7px" }}>
                        {item.confidenceLevel}
                      </span>
                    </div>
                    <span style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                      {item.occasion || "Outfit Critique"}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
