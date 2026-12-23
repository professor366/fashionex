"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { PublicUser } from "@/lib/auth";

export interface UsageInfo {
  ratingsToday: number;
  dailyRatingsLimit: number;
  generationsToday: number;
  dailyGenerationsLimit: number;
  wardrobeCount: number;
  maxWardrobeItems: number;
  savedCount: number;
  ratingsCount: number;
}

export interface AiStatusInfo {
  configured: boolean;
  provider: "gemini" | "openai" | null;
  visionModel: string | null;
  imageModel: string | null;
  message: string;
}

interface AppContextValue {
  user: PublicUser | null;
  usage: UsageInfo | null;
  aiStatus: AiStatusInfo | null;
  loadingAuth: boolean;
  authModalOpen: boolean;
  openAuthModal: (mode?: "login" | "register") => void;
  closeAuthModal: () => void;
  authModalMode: "login" | "register";
  refreshSession: () => Promise<void>;
  setUserDirect: (user: PublicUser | null) => void;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [aiStatus, setAiStatus] = useState<AiStatusInfo | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("register");

  const refreshSession = useCallback(async () => {
    try {
      const [meRes, aiRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/ai/status", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const data = await meRes.json();
        setUser(data.user ?? null);
        setUsage(data.usage ?? null);
      }
      if (aiRes.ok) {
        setAiStatus(await aiRes.json());
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const openAuthModal = useCallback((mode: "login" | "register" = "register") => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setUsage(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        usage,
        aiStatus,
        loadingAuth,
        authModalOpen,
        openAuthModal,
        closeAuthModal,
        authModalMode,
        refreshSession,
        setUserDirect: setUser,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
