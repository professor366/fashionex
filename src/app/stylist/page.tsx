"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Sparkles, Wand2, AlertCircle } from "lucide-react";
import {
  BUDGET_TIERS,
  CATEGORY_GROUPS,
  COLOR_SWATCHES,
  FASHION_CATEGORIES,
  OCCASIONS,
  SEASONS,
  STYLE_PERSONALITIES,
} from "@/lib/constants";
import type { RecommendedOutfit } from "@/lib/ai";
import { useApp } from "@/components/AppContext";
import { OutfitCard } from "@/components/OutfitCard";

function StylistStudioInner() {
  const params = useSearchParams();
  const { user, aiStatus, openAuthModal, refreshSession } = useApp();

  const [tab, setTab] = useState<"recommend" | "generator">(
    params.get("tab") === "generator" ? "generator" : "recommend"
  );

  // Recommend form state
  const [presentation, setPresentation] = useState("Women's Fashion");
  const [ageRange, setAgeRange] = useState("22–30");
  const [bodyProportions, setBodyProportions] = useState("");
  const [favoriteColors, setFavoriteColors] = useState<string[]>(["Obsidian Black", "Alabaster White", "Soft Lavender"]);
  const [stylePreferences, setStylePreferences] = useState<string[]>(["Minimalist"]);
  const [budget, setBudget] = useState("contemporary");
  const [occasion, setOccasion] = useState(OCCASIONS[0]);
  const [weather, setWeather] = useState("Warm & Sunny");
  const [location, setLocation] = useState("Dhaka");
  const [culturalNotes, setCulturalNotes] = useState("");

  // Generator form state
  const [selectedCategories, setSelectedCategories] = useState<string[]>(["Shirts", "Pants", "Sneakers"]);
  const [genStyle, setGenStyle] = useState("Minimalist");
  const [genOccasion, setGenOccasion] = useState(OCCASIONS[0]);
  const [genSeason, setGenSeason] = useState(SEASONS[5]);
  const [genBudget, setGenBudget] = useState("contemporary");
  const [genColors, setGenColors] = useState<string[]>(["Obsidian Black", "Alabaster White"]);
  const [genNotes, setGenNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; isNotConfigured?: boolean } | null>(null);
  const [results, setResults] = useState<RecommendedOutfit[]>([]);
  const [summaryText, setSummaryText] = useState("");

  useEffect(() => {
    const styleParam = params.get("style");
    if (styleParam) {
      const found = STYLE_PERSONALITIES.find((s) => s.id === styleParam);
      if (found) {
        setStylePreferences([found.name]);
        setGenStyle(found.name);
      }
    }
    const categoryParam = params.get("category");
    if (categoryParam) {
      setTab("generator");
      setSelectedCategories((prev) => (prev.includes(categoryParam) ? prev : [...prev, categoryParam]));
    }
    const tabParam = params.get("tab");
    if (tabParam === "generator") setTab("generator");
  }, [params]);

  function toggleValue(list: string[], value: string, setter: (v: string[]) => void, max = 12) {
    if (list.includes(value)) {
      setter(list.filter((i) => i !== value));
    } else if (list.length < max) {
      setter([...list, value]);
    }
  }

  async function handleRecommend(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal("register");
      return;
    }
    setLoading(true);
    setError(null);
    setResults([]);
    setSummaryText("");

    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          presentation,
          ageRange,
          bodyProportions: bodyProportions || undefined,
          favoriteColors,
          stylePreferences: stylePreferences.length ? stylePreferences : ["Minimalist"],
          budget,
          occasion,
          weather,
          location,
          culturalNotes: culturalNotes || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError({
          message: data.error || "Could not generate recommendations.",
          isNotConfigured: data.code === "AI_NOT_CONFIGURED",
        });
        return;
      }
      setResults(data.outfits || []);
      setSummaryText(data.stylistSummary || "");
      await refreshSession();
    } catch {
      setError({ message: "Network error while contacting the AI stylist." });
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal("register");
      return;
    }
    if (selectedCategories.length === 0) {
      setError({ message: "Select at least one fashion category to generate outfits." });
      return;
    }
    setLoading(true);
    setError(null);
    setResults([]);
    setSummaryText("");

    try {
      const res = await fetch("/api/generate-outfit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedCategories,
          stylePersonality: genStyle,
          occasion: genOccasion,
          season: genSeason,
          budget: genBudget,
          colors: genColors,
          notes: genNotes || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError({
          message: data.error || "Could not generate outfit combinations.",
          isNotConfigured: data.code === "AI_NOT_CONFIGURED",
        });
        return;
      }
      setResults(data.outfits || []);
      setSummaryText(data.stylingNotes || "");
      await refreshSession();
    } catch {
      setError({ message: "Network error while generating outfit combinations." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-shell">
      <div className="container">
        <div style={{ marginBottom: 28 }}>
          <span className="eyebrow">AI Stylist Studio</span>
          <h1 className="section-title" style={{ marginTop: 8 }}>
            Curated looks tailored to your life
          </h1>
          <p className="page-lead" style={{ marginTop: 10 }}>
            Receive personal recommendations based on your presentation, weather, budget, and
            cultural context — or compose fresh outfits from all 26 fashion categories.
          </p>
        </div>

        {!aiStatus?.configured && (
          <div className="notice notice-purple" style={{ marginBottom: 24 }}>
            <AlertCircle size={18} color="var(--purple-deep)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: "0.88rem" }}>
              <strong>Live AI API key required.</strong> Add <code>GEMINI_API_KEY</code> or{" "}
              <code>OPENAI_API_KEY</code> to <code>.env.local</code> and restart the server to
              generate real AI stylist outfits and editorial visualizations. No mock outputs are
              displayed.
            </div>
          </div>
        )}

        <div className="tab-bar">
          <button
            id="stylist-tab-recommend"
            type="button"
            className={`tab-btn ${tab === "recommend" ? "active" : ""}`}
            onClick={() => {
              setTab("recommend");
              setError(null);
            }}
          >
            Personal AI Stylist
          </button>
          <button
            id="stylist-tab-generator"
            type="button"
            className={`tab-btn ${tab === "generator" ? "active" : ""}`}
            onClick={() => {
              setTab("generator");
              setError(null);
            }}
          >
            Outfit Generator (26 Categories)
          </button>
        </div>

        <div className="split-grid">
          {tab === "recommend" ? (
            <form onSubmit={handleRecommend} className="card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div className="two-col">
                <label className="field">
                  <span className="field-label">Fashion Presentation</span>
                  <select className="select" value={presentation} onChange={(e) => setPresentation(e.target.value)}>
                    <option>Women&apos;s Fashion</option>
                    <option>Men&apos;s Fashion</option>
                    <option>Unisex / Androgynous</option>
                    <option>Modest / Layered</option>
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Age Range</span>
                  <select className="select" value={ageRange} onChange={(e) => setAgeRange(e.target.value)}>
                    <option>16–21</option>
                    <option>22–30</option>
                    <option>31–42</option>
                    <option>43–55</option>
                    <option>56+</option>
                  </select>
                </label>
              </div>

              <label className="field">
                <span className="field-label">Body Proportions (Optional)</span>
                <input
                  className="input"
                  placeholder="e.g. Tall, petite, broad shoulders, balanced waist"
                  value={bodyProportions}
                  onChange={(e) => setBodyProportions(e.target.value)}
                />
                <span className="field-hint">Used respectfully for drape and silhouette balance only.</span>
              </label>

              <div className="two-col">
                <label className="field">
                  <span className="field-label">Occasion</span>
                  <select className="select" value={occasion} onChange={(e) => setOccasion(e.target.value)}>
                    {OCCASIONS.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Budget</span>
                  <select className="select" value={budget} onChange={(e) => setBudget(e.target.value)}>
                    {BUDGET_TIERS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label} · {b.range}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="two-col">
                <label className="field">
                  <span className="field-label">Weather</span>
                  <input
                    className="input"
                    value={weather}
                    onChange={(e) => setWeather(e.target.value)}
                    placeholder="e.g. Humid 31°C, Cool Evening 14°C"
                  />
                </label>
                <label className="field">
                  <span className="field-label">Location</span>
                  <input
                    className="input"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City / Country"
                  />
                </label>
              </div>

              <div className="field">
                <span className="field-label">Style Preferences</span>
                <div className="chip-group">
                  {STYLE_PERSONALITIES.map((style) => (
                    <button
                      type="button"
                      key={style.id}
                      className={`chip ${stylePreferences.includes(style.name) ? "selected" : ""}`}
                      onClick={() => toggleValue(stylePreferences, style.name, setStylePreferences, 5)}
                    >
                      {style.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">Favourite Colours</span>
                <div className="chip-group">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      type="button"
                      key={swatch.name}
                      className={`chip ${favoriteColors.includes(swatch.name) ? "selected-purple" : ""}`}
                      onClick={() => toggleValue(favoriteColors, swatch.name, setFavoriteColors, 6)}
                    >
                      <span className="color-dot" style={{ background: swatch.hex }} />
                      {swatch.name}
                    </button>
                  ))}
                </div>
              </div>

              <label className="field">
                <span className="field-label">Cultural / Fit Notes (Optional)</span>
                <textarea
                  className="textarea"
                  placeholder="e.g. Prefer breathable cottons, South Asian festive fusion, modest sleeves, silver jewelry..."
                  value={culturalNotes}
                  onChange={(e) => setCulturalNotes(e.target.value)}
                />
              </label>

              <button id="stylist-recommend-submit" type="submit" className="btn btn-primary btn-full" disabled={loading}>
                {loading ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
                {loading ? "Styling Your Looks..." : "Recommend Complete Outfits"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleGenerate} className="card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div className="field">
                <span className="field-label">Select Clothing &amp; Accessories ({selectedCategories.length}/12)</span>
                <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 4 }}>
                  {CATEGORY_GROUPS.map((group) => (
                    <div key={group}>
                      <div style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.14em", color: "var(--ink-subtle)", marginBottom: 6 }}>
                        {group}
                      </div>
                      <div className="chip-group">
                        {FASHION_CATEGORIES.filter((c) => c.group === group).map((cat) => (
                          <button
                            type="button"
                            key={cat.id}
                            className={`chip ${selectedCategories.includes(cat.label) ? "selected" : ""}`}
                            onClick={() => toggleValue(selectedCategories, cat.label, setSelectedCategories, 12)}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="two-col">
                <label className="field">
                  <span className="field-label">Style Personality</span>
                  <select className="select" value={genStyle} onChange={(e) => setGenStyle(e.target.value)}>
                    {STYLE_PERSONALITIES.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Occasion</span>
                  <select className="select" value={genOccasion} onChange={(e) => setGenOccasion(e.target.value)}>
                    {OCCASIONS.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="two-col">
                <label className="field">
                  <span className="field-label">Season</span>
                  <select className="select" value={genSeason} onChange={(e) => setGenSeason(e.target.value)}>
                    {SEASONS.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Budget</span>
                  <select className="select" value={genBudget} onChange={(e) => setGenBudget(e.target.value)}>
                    {BUDGET_TIERS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label} ({b.range})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="field">
                <span className="field-label">Color Direction</span>
                <div className="chip-group">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      type="button"
                      key={swatch.name}
                      className={`chip ${genColors.includes(swatch.name) ? "selected-purple" : ""}`}
                      onClick={() => toggleValue(genColors, swatch.name, setGenColors, 5)}
                    >
                      <span className="color-dot" style={{ background: swatch.hex }} />
                      {swatch.name}
                    </button>
                  ))}
                </div>
              </div>

              <label className="field">
                <span className="field-label">Additional Direction (Optional)</span>
                <input
                  className="input"
                  placeholder="e.g. Layered street-luxe feel, statement sunglasses"
                  value={genNotes}
                  onChange={(e) => setGenNotes(e.target.value)}
                />
              </label>

              <button id="generator-submit" type="submit" className="btn btn-primary btn-full" disabled={loading}>
                {loading ? <Loader2 size={16} className="spin" /> : <Wand2 size={16} />}
                {loading ? "Generating Combinations..." : "Generate Outfit Ideas"}
              </button>
            </form>
          )}

          {/* Output Panel */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {error && (
              <div className={`notice ${error.isNotConfigured ? "notice-purple" : "notice-danger"}`} role="alert">
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>{error.isNotConfigured ? "AI Provider Not Connected" : "Unable to complete request"}</strong>
                  <p style={{ marginTop: 4 }}>{error.message}</p>
                </div>
              </div>
            )}

            {loading && (
              <div className="card-tint" style={{ textAlign: "center", padding: "54px 24px" }}>
                <Loader2 size={28} className="spin" color="var(--purple-deep)" style={{ margin: "0 auto 14px" }} />
                <div className="font-serif" style={{ fontSize: "1.6rem" }}>
                  Consulting Fashionex Style AI
                </div>
                <p style={{ color: "var(--ink-muted)", fontSize: "0.9rem", marginTop: 6 }}>
                  Balancing color harmony, fabric weight, season, and occasion suitability...
                </p>
              </div>
            )}

            {!loading && summaryText && (
              <div className="notice notice-purple">
                <Sparkles size={16} color="var(--purple-deep)" style={{ flexShrink: 0, marginTop: 3 }} />
                <p>{summaryText}</p>
              </div>
            )}

            {!loading && results.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                {results.map((outfit, idx) => (
                  <OutfitCard
                    key={`${outfit.title}-${idx}`}
                    outfit={outfit}
                    source={tab === "recommend" ? "stylist" : "generator"}
                  />
                ))}
              </div>
            )}

            {!loading && !error && results.length === 0 && (
              <div className="card-tint" style={{ padding: "48px 28px", textAlign: "center" }}>
                <div
                  style={{
                    width: 140,
                    aspectRatio: "3/4",
                    margin: "0 auto 20px",
                    overflow: "hidden",
                    borderRadius: "var(--radius-xs)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <img
                    src="/images/style-korean.jpg"
                    alt="Minimalist editorial look"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                </div>
                <h2 className="font-serif" style={{ fontSize: "1.8rem", fontWeight: 400 }}>
                  Your styling board awaits
                </h2>
                <p style={{ color: "var(--ink-muted)", fontSize: "0.92rem", maxWidth: "40ch", margin: "8px auto 0" }}>
                  Complete the preferences on the left to generate live, tailored outfits with color
                  palettes, styling notes, and one-click saving.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StylistPage() {
  return (
    <Suspense fallback={<div className="page-shell container">Loading AI Stylist...</div>}>
      <StylistStudioInner />
    </Suspense>
  );
}
