"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Sparkles, Camera, Shirt, User } from "lucide-react";
import { useApp } from "./AppContext";
import { AuthModal } from "./AuthModal";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/stylist", label: "AI Stylist", icon: Sparkles },
  { href: "/rate", label: "Rate Outfit", icon: Camera },
  { href: "/wardrobe", label: "Wardrobe", icon: Shirt },
  { href: "/profile", label: "Profile", icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, openAuthModal } = useApp();

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <Link href="/" className="brand-mark" id="brand-logo-link">
            <span className="brand-wordmark">Fashionex</span>
            <span className="brand-sub">Style AI</span>
          </Link>

          <nav className="desktop-nav" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                id={`nav-desktop-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                className={`desktop-nav-link ${isActive(item.href) ? "active" : ""}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            {user ? (
              <Link href="/profile" id="header-account-link" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className={`plan-chip ${user.plan === "free" ? "free" : ""}`}>
                  {user.plan === "premium" ? "Premium" : "Free"}
                </span>
              </Link>
            ) : (
              <button
                id="header-signin-btn"
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => openAuthModal("register")}
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main>{children}</main>

      <footer className="site-footer">
        <div
          className="container"
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 18,
          }}
        >
          <div>
            <div className="brand-mark" style={{ marginBottom: 6 }}>
              <span className="brand-wordmark" style={{ fontSize: "1.3rem" }}>
                Fashionex
              </span>
              <span className="brand-sub">Style AI</span>
            </div>
            <p style={{ fontSize: "0.86rem", color: "var(--ink-muted)" }}>
              Your Style. Your Confidence. Our AI.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 20, fontSize: "12px", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--ink-muted)" }}>
            {NAV_ITEMS.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
          </div>
          <p style={{ fontSize: "0.78rem", color: "var(--ink-subtle)" }}>
            Respectful styling AI · Private encrypted sessions
          </p>
        </div>
      </footer>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <div className="mobile-nav-grid">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                id={`nav-mobile-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                className={`mobile-nav-item ${active ? "active" : ""}`}
              >
                <Icon size={20} strokeWidth={active ? 1.9 : 1.35} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <AuthModal />
    </>
  );
}
