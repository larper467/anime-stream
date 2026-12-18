"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import Header from "@/components/Header";
import AnimeCard from "@/components/AnimeCard";
import { Anime, fetchMediaList, fetchStudios, Studio } from "@/lib/anilist";

function BrowseContent({ queryString }: { queryString: string }) {
  const searchParams = new URLSearchParams(queryString);
  const router = useRouter();
  const [items, setItems] = useState<Anime[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [genre, setGenre] = useState(searchParams.get("genre") || "");
  const [format, setFormat] = useState(searchParams.get("format") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [year, setYear] = useState(searchParams.get("year") || "");
  const [season, setSeason] = useState(searchParams.get("season") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "POPULARITY_DESC");
  const [studioId, setStudioId] = useState("");
  const [studioName, setStudioName] = useState("");
  const [studioMatches, setStudioMatches] = useState<Studio[]>([]);
  const [studioError, setStudioError] = useState("");
  const [minScore, setMinScore] = useState("");
  const pageRef = useRef(1);
  const requestVersion = useRef(0);
  const activeRequest = useRef<AbortController | null>(null);
  const [rateLimitUntil, setRateLimitUntil] = useState(0);
  const [now, setNow] = useState(0);

  const load = useCallback(async (reset = false, signal?: AbortSignal) => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError("");
    setRateLimitUntil(0);
    const targetPage = reset ? 1 : pageRef.current;
    const validYear = !year || (/^\d{4}$/.test(year) && Number(year) >= 1917 && Number(year) <= 2100);
    if (!validYear) {
      setItems([]);
      setHasMore(false);
      setError("Enter a valid release year between 1917 and 2100.");
      setLoading(false);
      return;
    }
    if (reset) {
      pageRef.current = 1;
      setItems([]);
      setHasMore(true);
    }
    try {
      const data = await fetchMediaList({
        page: targetPage,
        perPage: 24,
        search: search || undefined,
        genre: genre || undefined,
        format: format || undefined,
        status: status || undefined,
        season: season || undefined,
        year: year || undefined,
        sort: [sort],
        studios: studioId ? [Number(studioId)] : undefined,
        minScore: minScore ? Number(minScore) : undefined,
      }, { signal });
      if (signal?.aborted || version !== requestVersion.current) return;
      if (data.error) {
        setError(data.error.message);
        if (data.error.code === "RATE_LIMITED") {
          const until = Date.now() + (data.error.retryAfterMs ?? 60_000);
          setRateLimitUntil(until);
          setNow(Date.now());
        }
        return;
      }
      setItems(current => reset ? data.media : [...new Map([...current, ...data.media].map(item => [item.id, item])).values()]);
      pageRef.current = reset ? 2 : targetPage + 1;
      setHasMore(data.pageInfo.hasNextPage);
    } catch (cause) {
      if (!signal?.aborted && version === requestVersion.current) {
        setError(cause instanceof Error ? cause.message : "Unable to load anime.");
      }
    } finally {
      if (!signal?.aborted && version === requestVersion.current) setLoading(false);
    }
  }, [
    format,
    genre,
    minScore,
    search,
    season,
    setError,
    setHasMore,
    setItems,
    setLoading,
    setNow,
    setRateLimitUntil,
    sort,
    status,
    studioId,
    year,
  ]);

  useEffect(() => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    const timeout = setTimeout(() => { void load(true, controller.signal); }, 250);
    return () => {
      clearTimeout(timeout);
      controller.abort();
      if (activeRequest.current === controller) activeRequest.current = null;
    };
  }, [load]);

  useEffect(() => {
    const searchTerm = studioName.trim();
    if (studioId || searchTerm.length < 2) {
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      fetchStudios(searchTerm, controller.signal)
        .then(setStudioMatches)
        .catch(cause => {
          if (!controller.signal.aborted) {
            setStudioError(cause instanceof Error ? cause.message : "Could not search studios.");
          }
        });
    }, 250);
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [studioId, studioName]);

  useEffect(() => {
    if (!rateLimitUntil) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [rateLimitUntil]);

  const hasFilters = Boolean(search || genre || format || status || year || season || studioId || minScore || sort !== "POPULARITY_DESC");
  const resetFilters = () => {
    setSearch("");
    setGenre("");
    setFormat("");
    setStatus("");
    setYear("");
    setSeason("");
    setSort("POPULARITY_DESC");
    setStudioId("");
    setStudioName("");
    setMinScore("");
    router.replace("/browse", { scroll: false });
  };
  const waitSeconds = Math.max(0, Math.ceil((rateLimitUntil - now) / 1000));
  const retryLoad = () => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    void load(items.length === 0, controller.signal);
  };
  const loadMore = () => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    void load(false, controller.signal);
  };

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
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search titles..." className="min-w-0 flex-1 bg-transparent text-sm outline-none" aria-label="Search anime titles" />
          </label>
          <select value={genre} onChange={event => setGenre(event.target.value)} className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none"><option value="">All genres</option>{["Action","Adventure","Comedy","Drama","Fantasy","Mystery","Romance","Sci-Fi","Slice of Life","Sports","Supernatural","Thriller"].map(value => <option key={value} value={value}>{value}</option>)}</select>
          <select value={format} onChange={event => setFormat(event.target.value)} className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none"><option value="">All formats</option>{["TV","MOVIE","OVA","ONA","SPECIAL"].map(value => <option key={value} value={value}>{value}</option>)}</select>
          <select value={status} onChange={event => setStatus(event.target.value)} className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none"><option value="">Any status</option><option value="RELEASING">Airing</option><option value="FINISHED">Finished</option><option value="NOT_YET_RELEASED">Upcoming</option></select>
          <input value={year} onChange={event => setYear(event.target.value)} type="text" inputMode="numeric" placeholder="Year" className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none" aria-label="Release year" />
          <select value={season} onChange={event => setSeason(event.target.value)} className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none"><option value="">All seasons</option><option value="WINTER">Winter</option><option value="SPRING">Spring</option><option value="SUMMER">Summer</option><option value="FALL">Fall</option></select>
          <select value={sort} onChange={event => setSort(event.target.value)} className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none"><option value="POPULARITY_DESC">Popular</option><option value="TRENDING_DESC">Trending</option><option value="SCORE_DESC">Top rated</option><option value="START_DATE_DESC">Newest</option></select>
          <div className="relative">
            <input value={studioName} onChange={event => { setStudioName(event.target.value); setStudioId(""); setStudioMatches([]); setStudioError(""); }} placeholder="Search studio..." className="h-11 w-full rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none" aria-label="Search animation studios" role="combobox" aria-controls="studio-results" aria-autocomplete="list" aria-expanded={studioMatches.length > 0} />
            {studioId ? <button onClick={() => { setStudioId(""); setStudioName(""); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white" aria-label="Clear studio filter"><X size={15} /></button> : null}
            {studioMatches.length ? <ul id="studio-results" role="listbox" className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-white/10 bg-[#151720] p-1 shadow-xl">{studioMatches.map(item => <li key={item.id}><button role="option" aria-selected={false} onClick={() => { setStudioId(String(item.id)); setStudioName(item.name); setStudioMatches([]); }} className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-white/10">{item.name}</button></li>)}</ul> : null}
            {studioError ? <p role="status" className="mt-1 text-xs text-amber-300">Studio search unavailable.</p> : null}
          </div>
          <select value={minScore} onChange={event => setMinScore(event.target.value)} className="h-11 rounded-lg border border-white/[0.07] bg-[#171920] px-3 text-sm outline-none" aria-label="Minimum AniList community score"><option value="">Any community score</option><option value="60">Score &gt; 6.0</option><option value="70">Score &gt; 7.0</option><option value="80">Score &gt; 8.0</option><option value="90">Score &gt; 9.0</option></select>
        </div>

        <div className="mb-4 flex min-h-8 items-center justify-between gap-4">
          <p className="text-xs text-zinc-500">AniList catalogue · results load as you browse</p>
          {hasFilters ? <button onClick={resetFilters} className="text-sm font-bold text-violet-300 transition hover:text-white">Reset filters</button> : null}
        </div>
        {loading && items.length === 0 ? (
          <div className="grid grid-cols-3 gap-3 md:grid-cols-5 lg:grid-cols-6">{Array.from({ length: 18 }).map((_, i) => <div key={i} className="skeleton aspect-[2/3] rounded-xl" />)}</div>
        ) : (
          <div className="grid grid-cols-3 gap-x-3 gap-y-7 md:grid-cols-5 lg:grid-cols-6 md:gap-x-4">
            {items.map(anime => <AnimeCard key={anime.id} anime={anime} />)}
          </div>
        )}
        {error ? (
          <div role="alert" className="my-8 rounded-xl border border-red-400/20 bg-red-400/5 p-5 text-center text-sm text-red-200">
            <p>{error}</p>
            {rateLimitUntil ? <p className="mt-2 text-xs text-red-200/75">{waitSeconds > 0 ? `Retry available in ${waitSeconds}s.` : "You can retry now."}</p> : null}
            <button onClick={retryLoad} disabled={loading || waitSeconds > 0} className="mt-3 underline disabled:cursor-not-allowed disabled:opacity-50">
              {items.length ? "Retry loading more" : "Retry"}
            </button>
            {hasFilters ? <button onClick={resetFilters} className="ml-4 mt-3 underline">Reset filters</button> : null}
          </div>
        ) : null}
        {items.length === 0 && !loading && !error ? <div className="py-24 text-center text-zinc-500"><SlidersHorizontal className="mx-auto mb-3" /><p>No anime matched these filters.</p>{hasFilters ? <button onClick={resetFilters} className="mt-4 font-bold text-violet-300 hover:text-white">Reset filters</button> : null}</div> : null}
        {hasMore && items.length > 0 && !error ? (
          <button onClick={loadMore} disabled={loading} className="mx-auto mt-12 block h-11 rounded-lg border border-white/10 bg-white/[0.04] px-6 text-sm font-bold transition hover:bg-white/[0.09] disabled:opacity-50">
            {loading ? "Loading more..." : "Load More"}
          </button>
        ) : null}
      </div>
    </main>
  );
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#08090d] pt-16"><Header /><div className="mx-auto max-w-[1500px] px-5 py-10"><div className="skeleton h-12 w-64 rounded-lg" /></div></main>}>
      <BrowseWithParams />
    </Suspense>
  );
}

function BrowseWithParams() {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  return <BrowseContent key={queryString} queryString={queryString} />;
}
