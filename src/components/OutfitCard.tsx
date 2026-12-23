"use client";

import React, { useState } from "react";
import { Bookmark, Check, Loader2, Sparkles, Image as ImageIcon } from "lucide-react";
import type { RecommendedOutfit } from "@/lib/ai";
import { useApp } from "./AppContext";

interface OutfitCardProps {
  outfit: RecommendedOutfit;
  source: "stylist" | "generator" | "wardrobe";
  onSaved?: () => void;
}

export function OutfitCard({ outfit, source, onSaved }: OutfitCardProps) {
  const { user, openAuthModal } = useApp();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [visualizing, setVisualizing] = useState(false);
  const [visualUrl, setVisualUrl] = useState<string | null>(null);
  const [visualMediaId, setVisualMediaId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    if (!user) {
      openAuthModal("register");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/outfits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: outfit.title,
          source,
          occasion: outfit.occasion,
          stylePersonality: outfit.stylePersonality,
          items: outfit.pieces.map((p) => `${p.category}: ${p.item}`),
          mediaId: visualMediaId,
          rationale: outfit.whyItWorks,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save outfit.");
      setSaved(true);
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save outfit.");
    } finally {
      setSaving(false);
    }
  }

  async function handleVisualize() {
    if (!user) {
      openAuthModal("register");
      return;
    }
    setVisualizing(true);
    setError(null);
    try {
      const res = await fetch("/api/visualize-outfit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: outfit.visualizationPrompt || outfit.title }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Visualization failed.");
      setVisualUrl(data.imageUrl);
      setVisualMediaId(data.mediaId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Visualization failed.");
    } finally {
      setVisualizing(false);
    }
  }

  return (
    <article className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {visualUrl && (
        <div style={{ borderRadius: "var(--radius-xs)", overflow: "hidden", aspectRatio: "3/4", background: "var(--bg-porcelain)" }}>
          <img src={visualUrl} alt={outfit.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div>
          <span className="eyebrow">{outfit.stylePersonality}</span>
          <h3 className="font-serif" style={{ fontSize: "1.65rem", fontWeight: 500, marginTop: 4, lineHeight: 1.12 }}>
            {outfit.title}
          </h3>
        </div>
        <span className="plan-chip free">{outfit.occasion}</span>
      </div>

      {outfit.colorPalette?.length > 0 && (
        <div className="chip-group">
          {outfit.colorPalette.map((color) => (
            <span key={color} className="chip" style={{ padding: "4px 10px", fontSize: "11px" }}>
              {color}
            </span>
          ))}
        </div>
      )}

      <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
        {outfit.pieces?.map((piece, idx) => (
          <li
            key={idx}
            style={{
              paddingBottom: 10,
              borderBottom: idx === outfit.pieces.length - 1 ? "none" : "1px solid var(--border)",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--purple-deep)" }}>
              {piece.category}
            </div>
            <div style={{ fontSize: "0.94rem", fontWeight: 500, marginTop: 2 }}>{piece.item}</div>
            {piece.note && (
              <div style={{ fontSize: "0.82rem", color: "var(--ink-muted)", marginTop: 2 }}>{piece.note}</div>
            )}
          </li>
        ))}
      </ul>

      <div style={{ background: "var(--bg-porcelain)", padding: "12px 14px", borderRadius: "var(--radius-xs)", fontSize: "0.86rem", color: "var(--ink-soft)" }}>
        <strong style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
          <Sparkles size={13} color="var(--purple-deep)" /> Why it works
        </strong>
        <p>{outfit.whyItWorks}</p>
        {outfit.budgetTip && (
          <p style={{ marginTop: 6, color: "var(--ink-muted)", fontSize: "0.82rem" }}>
            Budget note: {outfit.budgetTip}
          </p>
        )}
      </div>

      {error && <div className="notice notice-warning">{error}</div>}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: "auto" }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving || saved}>
          {saving ? <Loader2 size={14} className="spin" /> : saved ? <Check size={14} /> : <Bookmark size={14} />}
          {saved ? "Saved" : "Save Outfit"}
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={handleVisualize} disabled={visualizing}>
          {visualizing ? <Loader2 size={14} className="spin" /> : <ImageIcon size={14} />}
          {visualUrl ? "Regenerate Look" : "Visualize with AI"}
        </button>
      </div>
    </article>
  );
}
