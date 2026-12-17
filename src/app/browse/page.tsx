"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import Header from "@/components/Header";
import AnimeCard from "@/components/AnimeCard";
import { Anime, fetchMediaList } from "@/lib/anilist";

function BrowseContent() {
  const searchParams = useSearchParams();
  const [items, setItems] = useState<Anime[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [genre, setGenre] = useState(searchParams.get("genre") || "");
  const [format, setFormat] = useState(searchParams.get("format") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [year, setYear] = useState(searchParams.get("year") || "");
  const [season, setSeason] = useState(searchParams.get("season") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "POPULARITY_DESC");
  const [studio, setStudio] = useState("");
  const [minScore, setMinScore] = useState("");
  const pageRef = useRef(1);

  const load = useCallback(async (reset = false) => {
    setLoading(true);
    setError("");
    const targetPage = reset ? 1 : pageRef.current;
    try {
      const data = await fetchMediaList({
        page: targetPage,
        perPage: 24,
        search: search || undefined,
        genre: genre || undefined,
        format: format || undefined,
        status: status || undefined,
        season: season || undefined,
        seasonYear: year ? Number(year) : undefined,
        sort: [sort],
        studio: studio ? [Number(studio)] : undefined,
        minScore: minScore ? Number(minScore) : undefined,
      });
      if (data.error) {
        setError(data.error);
        if (reset) setItems([]);
        setHasMore(false);
        return;
      }
      setItems(current => reset ? data.media : [...new Map([...current, ...data.media].map(item => [item.id, item])).values()]);
      pageRef.current = reset ? 2 : targetPage + 1;
      setHasMore(data.pageInfo.hasNextPage);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load anime.");
    } finally {
      setLoading(false);
    }
  }, [format, genre, minScore, search, season, sort, status, studio, year]);

  useEffect(() => {
    const timeout = setTimeout(() => { void load(true); }, 250);
    return () => clearTimeout(timeout);
  }, [load]);

  return (
    <main className="min-h-screen bg-[#08090d] pt-16">
      <Header />
      <div className="mx-auto max-w-[1500px] px-5 py-10 md:px-8">
        <div className="mb-8">
          <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-violet-400">Catalog</p>
          <h1 className="text-3xl font-black md:text-5xl">Browse Anime</h1>
        </div>

        <div className="mb-8 grid gap-3 rounded-2xl border border-white/[0.07] bg-[#101117] p-3 md:grid-cols-4 lg:grid-cols-5">
          <label className="flex h-11 items-center gap-2 rounded-lg border border-white/[0.07] bg-black/20 px-3">
            <Search size={16} className="text-zinc-500" />
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search titles..." className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
          </label>
          <select value={genre} onChange={event => setGenre(event.target.value)} className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none"><option value="">All genres</option>{["Action","Adventure","Comedy","Drama","Fantasy","Mystery","Romance","Sci-Fi","Slice of Life","Sports","Supernatural","Thriller"].map(value => <option key={value} value={value}>{value}</option>)}</select>
          <select value={format} onChange={event => setFormat(event.target.value)} className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none"><option value="">All formats</option>{["TV","MOVIE","OVA","ONA","SPECIAL"].map(value => <option key={value} value={value}>{value}</option>)}</select>
          <select value={status} onChange={event => setStatus(event.target.value)} className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none"><option value="">Any status</option><option value="RELEASING">Airing</option><option value="FINISHED">Finished</option><option value="NOT_YET_RELEASED">Upcoming</option></select>
          <input value={year} onChange={event => setYear(event.target.value)} type="number" min="1960" max="2030" placeholder="Year" className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none" />
          <select value={season} onChange={event => setSeason(event.target.value)} className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none"><option value="">All seasons</option><option value="WINTER">Winter</option><option value="SPRING">Spring</option><option value="SUMMER">Summer</option><option value="FALL">Fall</option></select>
          <select value={sort} onChange={event => setSort(event.target.value)} className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none"><option value="POPULARITY_DESC">Popular</option><option value="TRENDING_DESC">Trending</option><option value="SCORE_DESC">Top rated</option><option value="START_DATE_DESC">Newest</option></select>
          <select value={studio} onChange={event => setStudio(event.target.value)} className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none"><option value="">All studios</option><option value="569">MAPPA</option><option value="2">Kyoto Animation</option><option value="4">Bones</option><option value="43">ufotable</option><option value="11">Madhouse</option><option value="858">Wit Studio</option><option value="56">A-1 Pictures</option><option value="1835">CloverWorks</option></select>
          <select value={minScore} onChange={event => setMinScore(event.target.value)} className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none"><option value="">Any rating</option><option value="60">6.0+</option><option value="70">7.0+</option><option value="80">8.0+</option><option value="90">9.0+</option></select>
        </div>

        {loading && items.length === 0 ? (
          <div className="grid grid-cols-3 gap-3 md:grid-cols-5 lg:grid-cols-6">{Array.from({ length: 18 }).map((_, i) => <div key={i} className="skeleton aspect-[2/3] rounded-xl" />)}</div>
        ) : (
          <div className="grid grid-cols-3 gap-x-3 gap-y-7 md:grid-cols-5 lg:grid-cols-6 md:gap-x-4">
            {items.map(anime => <AnimeCard key={anime.id} anime={anime} />)}
          </div>
        )}
        {error ? <div role="alert" className="my-8 rounded-xl border border-red-400/20 bg-red-400/5 p-5 text-center text-sm text-red-200">{error} Try again in a moment. <button onClick={() => void load(true)} className="ml-1 underline">Retry</button></div> : null}
        {items.length === 0 && !loading && !error ? <div className="py-24 text-center text-zinc-500"><SlidersHorizontal className="mx-auto mb-3" /><p>No anime matched these filters.</p></div> : null}
        {hasMore && items.length > 0 ? (
          <button onClick={() => load(false)} disabled={loading} className="mx-auto mt-12 block h-11 rounded-lg border border-white/10 bg-white/[0.04] px-6 text-sm font-bold transition hover:bg-white/[0.09] disabled:opacity-50">
            {loading ? "Loading..." : "Load More"}
          </button>
        ) : null}
      </div>
    </main>
  );
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#08090d] pt-16"><Header /><div className="mx-auto max-w-[1500px] px-5 py-10"><div className="skeleton h-12 w-64 rounded-lg" /></div></main>}>
      <BrowseContent />
    </Suspense>
  );
}
