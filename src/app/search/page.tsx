"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import Link from "next/link";
import Header from "@/components/Header";
import AnimeCard from "@/components/AnimeCard";
import { Anime, animeTitle, fetchMediaList } from "@/lib/anilist";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Anime[]>([]);
  const [results, setResults] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!query.trim()) return;
    if (timer.current) clearTimeout(timer.current);
    const controller = new AbortController();
    let cancelled = false;
    timer.current = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const data = await fetchMediaList({ search: query.trim(), perPage: 12, page: 1, sort: ["SEARCH_MATCH"] }, { signal: controller.signal });
        if (!cancelled) {
          setSuggestions(data.media.slice(0, 6));
          setResults(data.media);
          setError(data.error?.message || "");
        }
      } catch (cause) {
        if (!cancelled && !controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Unable to search AniList.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 280);
    return () => { cancelled = true; controller.abort(); if (timer.current) clearTimeout(timer.current); };
  }, [query]);

  return (
    <main className="min-h-screen bg-[#08090d] pt-16">
      <Header />
      <div className="mx-auto max-w-[1500px] px-5 py-12 md:px-8">
        <div className="relative mx-auto max-w-3xl">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-500" size={21} />
          <input autoFocus value={query} onChange={event => { const value = event.target.value; setQuery(value); setResults([]); setSuggestions([]); setError(""); setLoading(Boolean(value.trim())); }} placeholder="Search anime..." className="h-16 w-full rounded-2xl border border-white/[0.09] bg-[#151720] pl-14 pr-5 text-lg outline-none transition focus:border-violet-500/60 focus:ring-4 focus:ring-violet-500/10" />
          {query.trim() && suggestions.length > 0 && (
            <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#111219] p-2 shadow-2xl">
              {suggestions.slice(0, 5).map(anime => (
                <Link href={`/anime?id=${anime.id}`} key={anime.id} className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-white/[0.06]">
                  <img src={anime.coverImage.large} alt="" className="h-12 w-9 rounded object-cover" />
                  <div className="min-w-0"><p className="truncate text-sm font-bold">{animeTitle(anime)}</p><p className="mt-1 text-xs text-zinc-500">{anime.format?.replace("_", " ")} · {anime.startDate?.year || "TBA"}</p></div>
                </Link>
              ))}
            </div>
          )}
        </div>
        {query && (
          <section className="mt-10">
            <h1 className="mb-5 text-xl font-extrabold">{loading ? "Searching..." : `Results for "${query}"`}</h1>
            {error ? <div role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-400/5 p-5 text-center text-sm text-red-200">{error}</div> : null}
            {results.length ? <div className="grid grid-cols-3 gap-x-3 gap-y-7 md:grid-cols-5 lg:grid-cols-6 md:gap-x-4">{results.map(anime => <AnimeCard key={anime.id} anime={anime} />)}</div> : !loading && !error ? <p className="py-20 text-center text-zinc-500">No titles found.</p> : null}
          </section>
        )}
      </div>
    </main>
  );
}
