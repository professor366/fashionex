"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Shirt, Upload, Trash2, Sparkles, Loader2, AlertCircle, Lock } from "lucide-react";
import { FASHION_CATEGORIES, OCCASIONS, SEASONS, STYLE_PERSONALITIES } from "@/lib/constants";
import type { RecommendedOutfit } from "@/lib/ai";
import { useApp } from "@/components/AppContext";
import { OutfitCard } from "@/components/OutfitCard";

interface WardrobeItem {
  id: string;
  name: string;
  category: string;
  color: string;
  season: string;
  notes: string | null;
  imageUrl: string | null;
  createdAt: string;
}

export default function WardrobePage() {
  const { user, usage, aiStatus, openAuthModal, refreshSession } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);

  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [filterCat, setFilterCat] = useState("All");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Shirts");
  const [color, setColor] = useState("Black");
  const [season, setSeason] = useState("All-Season");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // AI styling from wardrobe
  const [occasion, setOccasion] = useState(OCCASIONS[0]);
  const [targetSeason, setTargetSeason] = useState("All-Season");
  const [targetStyle, setTargetStyle] = useState("Minimalist");
  const [suggesting, setSuggesting] = useState(false);
  const [suggestError, setSuggestError] = useState<{ message: string; isNotConfigured?: boolean } | null>(null);
  const [suggestions, setSuggestions] = useState<RecommendedOutfit[]>([]);
  const [missingAdvice, setMissingAdvice] = useState("");

  const loadWardrobe = useCallback(async () => {
    if (!user) {
      setItems([]);
      return;
    }
    const res = await fetch("/api/wardrobe", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
    }
  }, [user]);

  useEffect(() => {
    loadWardrobe();
  }, [loadWardrobe]);

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal("register");
      return;
    }
    setUploading(true);
    setFormError(null);
    try {
      const form = new FormData();
      form.append("name", name);
      form.append("category", category);
      form.append("color", color);
      form.append("season", season);
      form.append("notes", notes);
      if (file) form.append("file", file);

      const res = await fetch("/api/wardrobe", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not add item.");
        return;
      }
      setName("");
      setNotes("");
      setFile(null);
      setPreview(null);
      if (fileRef.current) fileRef.current.value = "";
      await Promise.all([loadWardrobe(), refreshSession()]);
    } catch {
      setFormError("Network error while saving wardrobe item.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/wardrobe/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.id !== id));
      await refreshSession();
    }
  }

  async function handleSuggest() {
    if (!user) {
      openAuthModal("register");
      return;
    }
    setSuggesting(true);
    setSuggestError(null);
    setSuggestions([]);
    setMissingAdvice("");
    try {
      const res = await fetch("/api/wardrobe/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          occasion,
          season: targetSeason,
          stylePersonality: targetStyle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSuggestError({
          message: data.error || "Unable to style wardrobe right now.",
          isNotConfigured: data.code === "AI_NOT_CONFIGURED",
        });
        return;
      }
      setSuggestions(data.outfits || []);
      setMissingAdvice(data.missingPiecesAdvice || "");
    } catch {
      setSuggestError({ message: "Network error while styling wardrobe." });
    } finally {
      setSuggesting(false);
    }
  }

  const visibleItems = filterCat === "All" ? items : items.filter((i) => i.category === filterCat);
  const usedCategories = Array.from(new Set(items.map((i) => i.category)));

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-header-row" style={{ marginBottom: 24 }}>
          <div>
            <span className="eyebrow">Virtual Wardrobe</span>
            <h1 className="section-title" style={{ marginTop: 8 }}>
              Digitize &amp; style what you own
            </h1>
            <p className="page-lead" style={{ marginTop: 10 }}>
              Upload private photos of your clothes, shoes, and accessories. Fashionex builds
              fresh outfits exclusively from your existing closet.
            </p>
          </div>
          {usage && (
            <div className="plan-chip free">
              {usage.wardrobeCount} / {usage.maxWardrobeItems} pieces
            </div>
          )}
        </div>

        {!user && (
          <div className="card-tint" style={{ marginBottom: 28, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Lock size={18} color="var(--purple-deep)" />
              <div>
                <strong>Your closet stays private.</strong> Sign in or create a free account to
                upload and save wardrobe items securely.
              </div>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openAuthModal("register")}>
              Sign In / Create Account
            </button>
          </div>
        )}

        <div className="split-grid">
          {/* Add Item Form */}
          <form onSubmit={handleAddItem} className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h2 className="font-serif" style={{ fontSize: "1.65rem", fontWeight: 500 }}>
              Add a garment
            </h2>

            <div
              className="dropzone"
              style={{ minHeight: 190, cursor: "pointer", padding: 20 }}
              onClick={() => fileRef.current?.click()}
            >
              {preview ? (
                <img src={preview} alt="Garment preview" style={{ maxHeight: 220, objectFit: "cover", borderRadius: "var(--radius-xs)" }} />
              ) : (
                <>
                  <Upload size={22} strokeWidth={1.4} color="var(--purple-deep)" />
                  <span style={{ fontSize: "0.86rem", color: "var(--ink-muted)" }}>
                    Upload garment photo (JPEG, PNG, WebP)
                  </span>
                </>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(e) => {
                const picked = e.target.files?.[0] || null;
                setFile(picked);
                setPreview(picked ? URL.createObjectURL(picked) : null);
              }}
            />

            <label className="field">
              <span className="field-label">Garment Name</span>
              <input
                id="wardrobe-name-input"
                className="input"
                required
                placeholder="e.g. Tailored Black Wool Blazer"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <div className="two-col">
              <label className="field">
                <span className="field-label">Category</span>
                <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {FASHION_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.label}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="field-label">Primary Colour</span>
                <input
                  className="input"
                  required
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="e.g. Soft Lavender"
                />
              </label>
            </div>

            <label className="field">
              <span className="field-label">Season</span>
              <select className="select" value={season} onChange={(e) => setSeason(e.target.value)}>
                {SEASONS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>

            <label className="field">
              <span className="field-label">Fit / Fabric Notes (Optional)</span>
              <input
                className="input"
                placeholder="e.g. Oversized linen, gold buttons"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>

            {formError && <div className="notice notice-danger">{formError}</div>}

            <button id="wardrobe-add-btn" type="submit" className="btn btn-primary btn-full" disabled={uploading}>
              {uploading ? <Loader2 size={15} className="spin" /> : <Shirt size={15} />}
              Add to Virtual Wardrobe
            </button>
          </form>

          {/* Right side: Digital Closet + AI Pairing */}
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div className="card-obsidian" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <span className="eyebrow" style={{ color: "#c9b8f5" }}>
                  AI Closet Matcher
                </span>
                <h2 className="font-serif" style={{ fontSize: "1.85rem", fontWeight: 400, color: "#fff", marginTop: 4 }}>
                  Style outfits from your wardrobe
                </h2>
              </div>

              {!aiStatus?.configured && (
                <p style={{ fontSize: "0.84rem", color: "rgba(255,255,255,0.72)" }}>
                  Requires a live GEMINI_API_KEY or OPENAI_API_KEY in .env.local to run AI matching.
                </p>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: 12 }}>
                <label className="field">
                  <span className="field-label" style={{ color: "rgba(255,255,255,0.72)" }}>Occasion</span>
                  <select className="select" value={occasion} onChange={(e) => setOccasion(e.target.value)}>
                    {OCCASIONS.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label" style={{ color: "rgba(255,255,255,0.72)" }}>Season</span>
                  <select className="select" value={targetSeason} onChange={(e) => setTargetSeason(e.target.value)}>
                    {SEASONS.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label" style={{ color: "rgba(255,255,255,0.72)" }}>Vibe</span>
                  <select className="select" value={targetStyle} onChange={(e) => setTargetStyle(e.target.value)}>
                    {STYLE_PERSONALITIES.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <button
                id="wardrobe-suggest-btn"
                type="button"
                className="btn btn-purple"
                onClick={handleSuggest}
                disabled={suggesting}
              >
                {suggesting ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                {suggesting ? "Matching Your Pieces..." : "Suggest Outfits From My Closet"}
              </button>
            </div>

            {suggestError && (
              <div className={`notice ${suggestError.isNotConfigured ? "notice-purple" : "notice-danger"}`}>
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{suggestError.message}</span>
              </div>
            )}

            {missingAdvice && (
              <div className="notice notice-purple">
                <Sparkles size={16} color="var(--purple-deep)" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{missingAdvice}</span>
              </div>
            )}

            {suggestions.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                {suggestions.map((outfit, idx) => (
                  <OutfitCard key={`${outfit.title}-${idx}`} outfit={outfit} source="wardrobe" />
                ))}
              </div>
            )}

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
                <h2 className="font-serif" style={{ fontSize: "1.7rem", fontWeight: 500 }}>
                  Your Collection ({items.length})
                </h2>
                {usedCategories.length > 0 && (
                  <div className="chip-group">
                    <button
                      type="button"
                      className={`chip ${filterCat === "All" ? "selected" : ""}`}
                      onClick={() => setFilterCat("All")}
                    >
                      All
                    </button>
                    {usedCategories.map((cat) => (
                      <button
                        type="button"
                        key={cat}
                        className={`chip ${filterCat === cat ? "selected" : ""}`}
                        onClick={() => setFilterCat(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {visibleItems.length === 0 ? (
                <div className="card-tint" style={{ textAlign: "center", padding: "48px 20px" }}>
                  <Shirt size={28} strokeWidth={1.3} color="var(--ink-subtle)" style={{ margin: "0 auto 10px" }} />
                  <p style={{ color: "var(--ink-muted)", fontSize: "0.92rem" }}>
                    {user
                      ? "Your digital wardrobe is empty. Add your first garment to start building outfits."
                      : "Sign in to curate and view your private wardrobe collection."}
                  </p>
                </div>
              ) : (
                <div className="wardrobe-grid">
                  {visibleItems.map((item) => (
                    <div key={item.id} className="wardrobe-card">
                      <div className="wardrobe-card-img">
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt={item.name} />
                        ) : (
                          <Shirt size={36} strokeWidth={1} />
                        )}
                      </div>
                      <div className="wardrobe-card-info">
                        <span style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.14em", color: "var(--purple-deep)", fontWeight: 600 }}>
                          {item.category}
                        </span>
                        <div style={{ fontWeight: 600, fontSize: "0.94rem" }}>{item.name}</div>
                        <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                          {item.color} · {item.season}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          aria-label={`Remove ${item.name}`}
                          style={{
                            marginTop: "auto",
                            paddingTop: 8,
                            background: "none",
                            border: "none",
                            color: "var(--ink-subtle)",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            fontSize: "0.78rem",
                            alignSelf: "flex-start",
                          }}
                        >
                          <Trash2 size={13} /> Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
