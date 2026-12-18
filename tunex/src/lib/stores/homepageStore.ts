"use client";

import { create } from "zustand";
import { devtools } from "zustand/middleware";

export interface HomepageItem {
  id: string | number;
  title?: string;
  artist_name?: string;
  image_url?: string;
  cover_url?: string;
  banner_url?: string;
  avatar_url?: string;
  description?: string;
  [key: string]: unknown;
}

interface HomepageData {
  heroBanner: HomepageItem[];
  lastUpdated: string | null;
  isLoading: boolean;
  error: string | null;
  setHeroBanner: (data: HomepageItem[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setLastUpdated: (timestamp: string) => void;
  reset: () => void;
}

const initialState = {
  heroBanner: [],
  lastUpdated: null,
  isLoading: true,
  error: null,
};

export const useHomepageStore = create<HomepageData>()(
  devtools(
    (set) => ({
      ...initialState,
      setHeroBanner: (data) =>
        set((state) => ({ ...state, heroBanner: data }), false, "setHeroBanner"),
      setLoading: (loading) =>
        set((state) => ({ ...state, isLoading: loading }), false, "setLoading"),
      setError: (error) =>
        set((state) => ({ ...state, error }), false, "setError"),
      setLastUpdated: (timestamp) =>
        set((state) => ({ ...state, lastUpdated: timestamp }), false, "setLastUpdated"),
      reset: () => set((state) => ({ ...state, ...initialState }), false, "reset"),
    }),
    { name: "homepage-store" }
  )
);
