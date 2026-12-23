"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Camera,
  Check,
  Crown,
  Loader2,
  LogOut,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { BUDGET_TIERS, COLOR_SWATCHES, PLAN_LIMITS, STYLE_PERSONALITIES } from "@/lib/constants";
import { useApp } from "@/components/AppContext";

interface SavedOutfit {
  id: string;
  title: string;
  source: string;
  occasion: string | null;
  stylePersonality: string | null;
  items: string[];
  imageUrl: string | null;
  rationale: string | null;
  createdAt: string;
}

interface RatingHistoryRow {
  id: string;
  imageUrl: string;
  overallScore: number;
  occasion: string | null;
  confidenceLevel: string;
  createdAt: string;
}

function ProfileInner() {
  const params = useSearchParams();
  const avatarRef = useRef<HTMLInputElement>(null);
  const { user, usage, loadingAuth, openAuthModal, refreshSession, logout } = useApp();

  const [tab, setTab] = useState<"overview" | "saved" | "history" | "plan">(
    params.get("tab") === "plan" ? "plan" : "overview"
  );

  const [username, setUsername] = useState("");
  const [favoriteStyles, setFavoriteStyles] = useState<string[]>([]);
  const [presentation, setPresentation] = useState("");
  const [ageRange, setAgeRange] = useState("");
  const [budget, setBudget] = useState("contemporary");
  const [location, setLocation] = useState("");
  const [favoriteColors, setFavoriteColors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [savedOutfits, setSavedOutfits] = useState<SavedOutfit[]>([]);
  const [history, setHistory] = useState<RatingHistoryRow[]>([]);
  const [planUpdating, setPlanUpdating] = useState(false);

  useEffect(() => {
    if (params.get("tab") === "plan") setTab("plan");
  }, [params]);

  useEffect(() => {
    if (user) {
      setUsername(user.username);
      setFavoriteStyles(user.favoriteStyles || []);
      setPresentation(user.preferences?.presentation || "");
      setAgeRange(user.preferences?.ageRange || "");
      setBudget(user.preferences?.budget || "contemporary");
      setLocation(user.preferences?.location || "");
      setFavoriteColors(user.preferences?.favoriteColors || []);
    }
  }, [user]);

  const loadArchive = useCallback(async () => {
    if (!user) return;
    const [oRes, rRes] = await Promise.all([
      fetch("/api/outfits", { cache: "no-store" }),
      fetch("/api/rate-outfit", { cache: "no-store" }),
    ]);
    if (oRes.ok) {
      const data = await oRes.json();
      setSavedOutfits(data.outfits || []);
    }
    if (rRes.ok) {
      const data = await rRes.json();
      setHistory(data.history || []);
    }
  }, [user]);

  useEffect(() => {
    loadArchive();
  }, [loadArchive]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        favoriteStyles,
        preferences: { presentation, ageRange, budget, location, favoriteColors },
      }),
    });
    if (res.ok) {
      await refreshSession();
      setStatusMsg("Profile and style preferences saved.");
    }
    setSaving(false);
  }

  async function handleAvatarUpload(file: File | null) {
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/profile/avatar", { method: "POST", body: form });
    if (res.ok) {
      await refreshSession();
      setStatusMsg("Profile picture updated.");
    }
  }

  async function handleDeleteSaved(id: string) {
    const res = await fetch(`/api/outfits/${id}`, { method: "DELETE" });
    if (res.ok) {
      setSavedOutfits((prev) => prev.filter((o) => o.id !== id));
      await refreshSession();
    }
  }

  async function handleSwitchPlan(plan: "free" | "premium") {
    setPlanUpdating(true);
    setStatusMsg(null);
    const res = await fetch("/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan }),
    });
    const data = await res.json();
    if (res.ok) {
      await refreshSession();
      setStatusMsg(data.message);
    }
    setPlanUpdating(false);
  }

  function toggleItem(list: string[], value: string, setter: (v: string[]) => void) {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  }

  if (loadingAuth) {
    return (
      <div className="page-shell container" style={{ textAlign: "center", paddingTop: 140 }}>
        <Loader2 size={24} className="spin" color="var(--purple-deep)" style={{ margin: "0 auto" }} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="page-shell container">
        <div className="card" style={{ maxWidth: 560, margin: "40px auto", textAlign: "center", padding: "48px 32px" }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "var(--purple-wash)", border: "1px solid var(--purple-border)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 18px" }}>
            <UserIcon size={26} color="var(--purple-deep)" strokeWidth={1.4} />
          </div>
          <span className="eyebrow">Fashionex Profile</span>
          <h1 className="font-serif" style={{ fontSize: "2.3rem", fontWeight: 400, margin: "8px 0 10px" }}>
            Sign in to your private atelier
          </h1>
          <p style={{ color: "var(--ink-muted)", fontSize: "0.94rem", marginBottom: 24 }}>
            Save outfits, track your AI outfit ratings over time, store your wardrobe photos
            privately, and manage your Free or Premium membership.
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
            <button id="profile-create-account-btn" type="button" className="btn btn-primary" onClick={() => openAuthModal("register")}>
              Create Free Account
            </button>
            <button id="profile-signin-btn" type="button" className="btn btn-outline" onClick={() => openAuthModal("login")}>
              Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="container">
        {/* Profile Header */}
        <div
          className="card"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 24,
            marginBottom: 28,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
            <div style={{ position: "relative" }}>
              <div
                style={{
                  width: 82,
                  height: 82,
                  borderRadius: "50%",
                  overflow: "hidden",
                  background: "var(--purple-wash)",
                  border: "1px solid var(--purple-border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.username} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <UserIcon size={32} color="var(--purple-deep)" strokeWidth={1.3} />
                )}
              </div>
              <button
                type="button"
                aria-label="Upload profile photo"
                onClick={() => avatarRef.current?.click()}
                style={{
                  position: "absolute",
                  bottom: 0,
                  right: 0,
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  background: "var(--ink)",
                  color: "#fff",
                  border: "2px solid #fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Camera size={13} />
              </button>
              <input
                ref={avatarRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={(e) => handleAvatarUpload(e.target.files?.[0] || null)}
              />
            </div>

            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h1 className="font-serif" style={{ fontSize: "2.1rem", fontWeight: 400, lineHeight: 1.05 }}>
                  {user.username}
                </h1>
                <span className={`plan-chip ${user.plan === "free" ? "free" : ""}`}>
                  {user.plan === "premium" ? "Premium" : "Free Plan"}
                </span>
              </div>
              <div style={{ fontSize: "0.86rem", color: "var(--ink-muted)", marginTop: 4 }}>
                {user.email}
              </div>
              {usage && (
                <div style={{ display: "flex", gap: 18, marginTop: 10, fontSize: "0.8rem", color: "var(--ink-subtle)", flexWrap: "wrap" }}>
                  <span>{usage.savedCount} saved outfits</span>
                  <span>{usage.ratingsCount} outfit ratings</span>
                  <span>{usage.wardrobeCount} wardrobe items</span>
                </div>
              )}
            </div>
          </div>

          <button type="button" className="btn btn-outline btn-sm" onClick={logout}>
            <LogOut size={14} /> Sign Out
          </button>
        </div>

        {statusMsg && (
          <div className="notice notice-success" style={{ marginBottom: 20 }}>
            <Check size={16} /> <span>{statusMsg}</span>
          </div>
        )}

        <div className="tab-bar">
          <button type="button" className={`tab-btn ${tab === "overview" ? "active" : ""}`} onClick={() => setTab("overview")}>
            Preferences &amp; Style
          </button>
          <button type="button" className={`tab-btn ${tab === "saved" ? "active" : ""}`} onClick={() => setTab("saved")}>
            Saved Outfits ({savedOutfits.length})
          </button>
          <button type="button" className={`tab-btn ${tab === "history" ? "active" : ""}`} onClick={() => setTab("history")}>
            Rating History ({history.length})
          </button>
          <button type="button" className={`tab-btn ${tab === "plan" ? "active" : ""}`} onClick={() => setTab("plan")}>
            Subscription
          </button>
        </div>

        {tab === "overview" && (
          <form onSubmit={handleSaveProfile} className="card" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div className="two-col">
              <label className="field">
                <span className="field-label">Username</span>
                <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} required />
              </label>
              <label className="field">
                <span className="field-label">Location</span>
                <input className="input" placeholder="e.g. Dhaka, London, Seoul" value={location} onChange={(e) => setLocation(e.target.value)} />
              </label>
            </div>

            <div className="two-col">
              <label className="field">
                <span className="field-label">Preferred Presentation</span>
                <select className="select" value={presentation} onChange={(e) => setPresentation(e.target.value)}>
                  <option value="">Not specified</option>
                  <option>Women&apos;s Fashion</option>
                  <option>Men&apos;s Fashion</option>
                  <option>Unisex / Androgynous</option>
                  <option>Modest / Layered</option>
                </select>
              </label>
              <label className="field">
                <span className="field-label">Default Budget</span>
                <select className="select" value={budget} onChange={(e) => setBudget(e.target.value)}>
                  {BUDGET_TIERS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label} ({b.range})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="field" style={{ maxWidth: 280 }}>
              <span className="field-label">Age Range</span>
              <select className="select" value={ageRange} onChange={(e) => setAgeRange(e.target.value)}>
                <option value="">Prefer not to say</option>
                <option>16–21</option>
                <option>22–30</option>
                <option>31–42</option>
                <option>43–55</option>
                <option>56+</option>
              </select>
            </label>

            <div className="field">
              <span className="field-label">Favourite Style Personalities</span>
              <div className="chip-group">
                {STYLE_PERSONALITIES.map((style) => (
                  <button
                    type="button"
                    key={style.id}
                    className={`chip ${favoriteStyles.includes(style.id) ? "selected" : ""}`}
                    onClick={() => toggleItem(favoriteStyles, style.id, setFavoriteStyles)}
                  >
                    {style.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">Signature Colours</span>
              <div className="chip-group">
                {COLOR_SWATCHES.map((swatch) => (
                  <button
                    type="button"
                    key={swatch.name}
                    className={`chip ${favoriteColors.includes(swatch.name) ? "selected-purple" : ""}`}
                    onClick={() => toggleItem(favoriteColors, swatch.name, setFavoriteColors)}
                  >
                    <span className="color-dot" style={{ background: swatch.hex }} />
                    {swatch.name}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving} style={{ alignSelf: "flex-start" }}>
              {saving && <Loader2 size={14} className="spin" />}
              Save Preferences
            </button>
          </form>
        )}

        {tab === "saved" && (
          savedOutfits.length === 0 ? (
            <div className="card-tint" style={{ textAlign: "center", padding: "48px 20px", color: "var(--ink-muted)" }}>
              No saved outfits yet. Bookmark looks from AI Stylist, Outfit Generator, or Rate Outfit.
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 20 }}>
              {savedOutfits.map((outfit) => (
                <article key={outfit.id} className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {outfit.imageUrl && (
                    <div style={{ aspectRatio: "3/4", overflow: "hidden", borderRadius: "var(--radius-xs)" }}>
                      <img src={outfit.imageUrl} alt={outfit.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                  )}
                  <span className="eyebrow">{outfit.stylePersonality || outfit.source}</span>
                  <h3 className="font-serif" style={{ fontSize: "1.55rem", fontWeight: 500 }}>{outfit.title}</h3>
                  <ul style={{ paddingLeft: 18, fontSize: "0.86rem", color: "var(--ink-soft)", display: "flex", flexDirection: "column", gap: 4 }}>
                    {outfit.items.map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                  {outfit.rationale && (
                    <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>{outfit.rationale}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteSaved(outfit.id)}
                    className="btn btn-ghost btn-sm"
                    style={{ alignSelf: "flex-start", marginTop: "auto", paddingLeft: 0 }}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                </article>
              ))}
            </div>
          )
        )}

        {tab === "history" && (
          history.length === 0 ? (
            <div className="card-tint" style={{ textAlign: "center", padding: "48px 20px", color: "var(--ink-muted)" }}>
              No outfit ratings recorded yet. Upload an outfit in Rate Outfit to start your style history.
            </div>
          ) : (
            <div className="wardrobe-grid">
              {history.map((row) => (
                <div key={row.id} className="wardrobe-card">
                  <div className="wardrobe-card-img">
                    <img src={row.imageUrl} alt={row.occasion || "Rated outfit"} />
                  </div>
                  <div className="wardrobe-card-info">
                    <div className="font-serif" style={{ fontSize: "1.6rem" }}>{row.overallScore.toFixed(1)}/10</div>
                    <div style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>{row.occasion || "Outfit Critique"}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--ink-subtle)" }}>
                      Confidence: {row.confidenceLevel}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {tab === "plan" && (
          <div className="two-col" style={{ gap: 24 }}>
            <div className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <span className="eyebrow" style={{ color: "var(--ink-subtle)" }}>Current Access</span>
              <h2 className="font-serif" style={{ fontSize: "2.1rem", fontWeight: 400 }}>{PLAN_LIMITS.free.name}</h2>
              <div>
                <strong style={{ fontSize: "1.8rem" }}>{PLAN_LIMITS.free.price}</strong>{" "}
                <span style={{ color: "var(--ink-subtle)", fontSize: "0.86rem" }}>/ {PLAN_LIMITS.free.period}</span>
              </div>
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 9 }}>
                {PLAN_LIMITS.free.features.map((f) => (
                  <li key={f} style={{ display: "flex", gap: 8, fontSize: "0.9rem" }}>
                    <Check size={16} /> <span>{f}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn btn-outline"
                disabled={user.plan === "free" || planUpdating}
                onClick={() => handleSwitchPlan("free")}
                style={{ marginTop: "auto" }}
              >
                {user.plan === "free" ? "Active Plan" : "Switch to Free"}
              </button>
            </div>

            <div className="card-obsidian" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <span className="eyebrow" style={{ color: "#c9b8f5", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Crown size={14} /> Atelier Membership
              </span>
              <h2 className="font-serif" style={{ fontSize: "2.1rem", fontWeight: 400, color: "#fff" }}>
                {PLAN_LIMITS.premium.name}
              </h2>
              <div>
                <strong style={{ fontSize: "1.8rem" }}>{PLAN_LIMITS.premium.price}</strong>{" "}
                <span style={{ color: "rgba(255,255,255,0.68)", fontSize: "0.86rem" }}>/ {PLAN_LIMITS.premium.period}</span>
              </div>
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 9 }}>
                {PLAN_LIMITS.premium.features.map((f) => (
                  <li key={f} style={{ display: "flex", gap: 8, fontSize: "0.9rem", color: "rgba(255,255,255,0.9)" }}>
                    <Check size={16} color="#c9b8f5" /> <span>{f}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn btn-purple"
                disabled={user.plan === "premium" || planUpdating}
                onClick={() => handleSwitchPlan("premium")}
                style={{ marginTop: "auto" }}
              >
                {planUpdating && <Loader2 size={14} className="spin" />}
                {user.plan === "premium" ? "Premium Active" : "Activate Premium Preview"}
              </button>
              <span style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.6)" }}>
                Connect Stripe Checkout webhooks in /api/plan before accepting live payments.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="page-shell container">Loading profile...</div>}>
      <ProfileInner />
    </Suspense>
  );
}
