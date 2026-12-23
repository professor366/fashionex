"use client";

import React, { useState } from "react";
import { X, Loader2, ShieldCheck } from "lucide-react";
import { useApp } from "./AppContext";

export function AuthModal() {
  const { authModalOpen, closeAuthModal, authModalMode, refreshSession } = useApp();
  const [mode, setMode] = useState<"login" | "register">(authModalMode);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    setMode(authModalMode);
    setError("");
  }, [authModalMode, authModalOpen]);

  if (!authModalOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register" ? { username, email, password } : { email, password };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }
      await refreshSession();
      closeAuthModal();
      setUsername("");
      setEmail("");
      setPassword("");
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={closeAuthModal}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <button
          id="auth-modal-close"
          type="button"
          onClick={closeAuthModal}
          aria-label="Close sign in dialog"
          style={{
            position: "absolute",
            top: 18,
            right: 18,
            background: "none",
            border: "none",
            color: "var(--ink-subtle)",
            padding: 4,
          }}
        >
          <X size={20} strokeWidth={1.5} />
        </button>

        <div className="eyebrow" style={{ marginBottom: 8 }}>
          Fashionex Private Access
        </div>
        <h2
          id="auth-modal-title"
          className="font-serif"
          style={{ fontSize: "2.1rem", fontWeight: 400, marginBottom: 6 }}
        >
          {mode === "register" ? "Create your style account" : "Welcome back"}
        </h2>
        <p style={{ color: "var(--ink-muted)", fontSize: "0.9rem", marginBottom: 22 }}>
          Your wardrobe photos, outfit ratings, and saved looks stay strictly private to your account.
        </p>

        <div className="tab-bar" style={{ width: "100%", marginBottom: 20 }}>
          <button
            id="auth-tab-register"
            type="button"
            className={`tab-btn ${mode === "register" ? "active" : ""}`}
            onClick={() => {
              setMode("register");
              setError("");
            }}
          >
            Create Account
          </button>
          <button
            id="auth-tab-login"
            type="button"
            className={`tab-btn ${mode === "login" ? "active" : ""}`}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Sign In
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 15 }}>
          {mode === "register" && (
            <label className="field">
              <span className="field-label">Username</span>
              <input
                id="auth-username"
                className="input"
                type="text"
                required
                minLength={2}
                placeholder="e.g. Nadia Rahman"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </label>
          )}
          <label className="field">
            <span className="field-label">Email</span>
            <input
              id="auth-email"
              className="input"
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Password</span>
            <input
              id="auth-password"
              className="input"
              type="password"
              required
              minLength={8}
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && (
            <div className="notice notice-danger" role="alert">
              {error}
            </div>
          )}

          <button
            id="auth-submit-btn"
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
            style={{ marginTop: 4 }}
          >
            {submitting && <Loader2 size={15} className="spin" />}
            {mode === "register" ? "Create Fashionex Account" : "Sign In"}
          </button>
        </form>

        <div
          style={{
            marginTop: 18,
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontSize: "0.78rem",
            color: "var(--ink-subtle)",
          }}
        >
          <ShieldCheck size={15} strokeWidth={1.5} color="var(--purple-deep)" />
          <span>Secured with bcrypt password hashing &amp; HttpOnly session cookies.</span>
        </div>
      </div>
    </div>
  );
}
