"use client";

import { useState, useCallback } from "react";
import { DEFAULT_APPEARANCE_DRAFT, type AppearanceDraft, type ColorTokens, type GradientDefinition } from "./types";

export function useStudioDraft(initial?: AppearanceDraft) {
  const [draft, setDraft] = useState<AppearanceDraft>(initial || {
    tokens: { ...DEFAULT_APPEARANCE_DRAFT.tokens },
    gradient: null,
    blend: { mode: "normal", opacity: 1 },
    harmony: null,
  });

  const updateToken = useCallback(<K extends keyof ColorTokens>(key: K, value: string) => {
    setDraft((prev) => ({
      ...prev,
      tokens: { ...prev.tokens, [key]: value },
    }));
  }, []);

  const updateTokens = useCallback((partial: Partial<ColorTokens>) => {
    setDraft((prev) => ({
      ...prev,
      tokens: { ...prev.tokens, ...partial },
    }));
  }, []);

  const updateGradient = useCallback((gradient: GradientDefinition | null) => {
    setDraft((prev) => ({ ...prev, gradient }));
  }, []);

  const updateBlend = useCallback((blend: { mode: string; opacity: number }) => {
    setDraft((prev) => ({ ...prev, blend: blend as AppearanceDraft["blend"] }));
  }, []);

  const updateHarmony = useCallback((harmony: { name: string; colors: string[] } | null) => {
    setDraft((prev) => ({ ...prev, harmony: harmony as AppearanceDraft["harmony"] }));
  }, []);

  const reset = useCallback(() => {
    setDraft({
      tokens: { ...DEFAULT_APPEARANCE_DRAFT.tokens },
      gradient: null,
      blend: { mode: "normal", opacity: 1 },
      harmony: null,
    });
  }, []);

  const applyPreset = useCallback((preset: Partial<ColorTokens>) => {
    setDraft((prev) => ({
      ...prev,
      tokens: { ...prev.tokens, ...preset },
    }));
  }, []);

  return {
    draft,
    setDraft,
    updateToken,
    updateTokens,
    updateGradient,
    updateBlend,
    updateHarmony,
    reset,
    applyPreset,
  };
}
