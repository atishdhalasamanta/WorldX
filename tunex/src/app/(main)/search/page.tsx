"use client";

import { useEffect, useState, Suspense, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { SearchHeader } from "@/components/search/SearchHeader";
import { SearchResults } from "@/components/search/SearchResults";
import { searchContent } from "@/app/actions/search";
import type { SearchResults as SearchResultsData } from "@/lib/search/utils";

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Derive URL-driven state directly from searchParams — no mirror state,
  // no effect-time setState, refresh/back/forward always re-runs the search.
  const query = searchParams.get("q") ?? "";
  const type = searchParams.get("type") ?? undefined;
  const language = searchParams.get("lang") ?? undefined;
  const genre = searchParams.get("genre") ?? undefined;

  const [results, setResults] = useState<SearchResultsData>({
    songs: [],
    artists: [],
    albums: [],
    playlists: [],
    movies: [],
    videos: [],
  });
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!query.trim()) {
      // No query → clear results, no DB call. Use microtask to avoid
      // synchronous setState cascading renders inside the effect body.
      queueMicrotask(() => {
        setResults({
          songs: [],
          artists: [],
          albums: [],
          playlists: [],
          movies: [],
          videos: [],
        });
        setTotal(0);
        setError(null);
        setLoading(false);
      });
      return;
    }

    let cancelled = false;
    queueMicrotask(() => {
      setLoading(true);
      setError(null);
      setResults({
        songs: [],
        artists: [],
        albums: [],
        playlists: [],
        movies: [],
        videos: [],
      });
      setTotal(0);
    });

    (async () => {
      try {
        const data = await searchContent(query, type, { language, genre });
        if (cancelled) return;
        setResults(data.results);
        setTotal(data.total);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Search failed");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [query, type, language, genre]);

  const updateSearchUrl = useCallback(
    (updates: { q?: string; type?: string; lang?: string; genre?: string }) => {
      const params = new URLSearchParams();
      const currentQ = updates.q !== undefined ? updates.q : query;
      const currentType = updates.type !== undefined ? updates.type : type;
      const currentLang = updates.lang !== undefined ? updates.lang : language;
      const currentGenre = updates.genre !== undefined ? updates.genre : genre;

      if (currentQ) params.set("q", currentQ);
      if (currentType) params.set("type", currentType);
      if (currentLang && currentLang.toLowerCase() !== "all") params.set("lang", currentLang);
      if (currentGenre && currentGenre.toLowerCase() !== "all") params.set("genre", currentGenre);

      const url = params.toString() ? `/search?${params.toString()}` : "/search";
      router.replace(url, { scroll: false });
    },
    [router, query, type, language, genre],
  );

  const onQueryChange = useCallback(
    (next: string) => updateSearchUrl({ q: next }),
    [updateSearchUrl],
  );

  const onTypeChange = useCallback(
    (next: string | undefined) => updateSearchUrl({ type: next }),
    [updateSearchUrl],
  );

  const onLanguageChange = useCallback(
    (next: string | undefined) => updateSearchUrl({ lang: next }),
    [updateSearchUrl],
  );

  const onGenreChange = useCallback(
    (next: string | undefined) => updateSearchUrl({ genre: next }),
    [updateSearchUrl],
  );

  return (
    <div className="min-h-screen bg-[#030712] text-tx-primary bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-950/20 via-[#030712] to-[#090b18]">
      <SearchHeader
        query={query}
        type={type}
        language={language}
        genre={genre}
        total={total}
        loading={loading}
        onQueryChange={onQueryChange}
        onTypeChange={onTypeChange}
        onLanguageChange={onLanguageChange}
        onGenreChange={onGenreChange}
        error={error}
      />
      <SearchResults results={results} loading={loading} total={total} />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#030712] flex items-center justify-center">
          <div className="size-10 rounded-full border-2 border-cyan-500 border-t-transparent animate-spin" />
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
