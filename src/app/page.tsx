"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertCircle, Info, Play, Star } from "lucide-react";
import Header from "@/components/Header";
import Shelf from "@/components/Shelf";
import ContinueWatching from "@/components/ContinueWatching";
import { animeTitle, fetchMediaList, MediaListResult } from "@/lib/anilist";

export default function Home() {
  const [lists, setLists] = useState<MediaListResult[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchMediaList({ page: 1, perPage: 14, sort: ["TRENDING_DESC"] }),
      fetchMediaList({ page: 1, perPage: 14, sort: ["POPULARITY_DESC"] }),
      fetchMediaList({ page: 1, perPage: 14, sort: ["SCORE_DESC"] }),
      fetchMediaList({ page: 1, perPage: 14, sort: ["START_DATE_DESC"] }),
      fetchMediaList({ page: 1, perPage: 14, format: "MOVIE", sort: ["SCORE_DESC"] }),
      fetchMediaList({ page: 1, perPage: 14, status: "RELEASING", sort: ["POPULARITY_DESC"] }),
      fetchMediaList({ page: 1, perPage: 14, status: "NOT_YET_RELEASED", sort: ["POPULARITY_DESC"] }),
      fetchMediaList({ page: 3, perPage: 14, sort: ["SCORE_DESC"] }),
    ]).then(results => {
      if (!active) return;
      const failed = results.find(result => result.error);
      setLists(results);
      if (failed?.error) setError(failed.error.message);
    }).catch(cause => {
      if (active) setError(cause instanceof Error ? cause.message : "Unable to load the AniList catalog.");
    });
    return () => { active = false; };
  }, []);

  const [trending, popular, highestRated, recent, movies, airing, upcoming, hiddenGems] = lists || [];
  const animeRows = trending?.media || [];
  const featured = animeRows[0];
  const hero = featured;
  const heroTitle = hero ? animeTitle(hero) : "Discover your next favorite anime";

  return (
    <main className="min-h-screen bg-[#08090d]">
      <Header />
      {hero ? (
        <section className="relative h-[560px] overflow-hidden md:h-[680px]">
          <img src={hero.bannerImage || hero.coverImage.extraLarge} alt="" className="hero-backdrop absolute inset-0 h-full w-full object-cover object-top" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#08090d_0%,rgba(8,9,13,.92)_24%,rgba(8,9,13,.28)_68%,rgba(8,9,13,.12)_100%)]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#08090d] via-transparent to-black/25" />
          <div className="relative mx-auto flex h-full max-w-[1500px] items-end px-5 pb-16 md:items-center md:px-8 md:pb-0">
            <div className="max-w-[640px]">
              <div className="mb-5 flex items-center gap-3">
                <span className="rounded-md bg-violet-500 px-2.5 py-1 text-[10px] font-black uppercase tracking-[.18em]">Spotlight</span>
                {hero.averageScore ? <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-400"><Star size={15} fill="currentColor" /> {(hero.averageScore / 10).toFixed(1)}</span> : null}
              </div>
              <h1 className="text-4xl font-black leading-[1.02] tracking-tight text-white md:text-7xl">{heroTitle}</h1>
              {hero.genres?.length ? <p className="mt-4 text-sm font-semibold text-violet-300">{hero.genres.slice(0, 4).join("  •  ")}</p> : null}
              <p className="mt-5 line-clamp-3 max-w-xl text-sm leading-6 text-zinc-300 md:text-base">{hero.description?.replace(/<[^>]*>/g, "")}</p>
              <div className="mt-7 flex gap-3">
                <Link href={`/anime?id=${hero.id}`} className="inline-flex h-12 items-center gap-2 rounded-lg border border-white/15 bg-black/25 px-5 text-sm font-bold backdrop-blur transition hover:bg-white/10">
                  <Info size={17} /> Details
                </Link>
                <Link href="/browse" className="inline-flex h-12 items-center gap-2 rounded-lg bg-white px-5 text-sm font-black text-black transition hover:bg-violet-200">
                  <Play size={17} fill="currentColor" /> Browse Anime
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="relative grid h-[560px] place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_68%_38%,rgba(91,33,182,.42),transparent_42%),linear-gradient(120deg,#08090d,#111320)] md:h-[680px]">
          <div className="absolute inset-0 bg-gradient-to-t from-[#08090d] via-transparent to-black/20" />
          <div className="relative mx-auto w-full max-w-[1500px] px-5 md:px-8">
            <p className="mb-4 text-xs font-bold uppercase tracking-[.2em] text-violet-300">Your next story starts here</p>
            <h1 className="max-w-3xl text-5xl font-black tracking-tight md:text-7xl">Discover your next favorite anime</h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-zinc-300">Explore stories, find your next watch, and keep your anime library in one place.</p>
            <Link href="/browse" className="mt-7 inline-flex h-12 items-center gap-2 rounded-lg bg-white px-5 text-sm font-black text-black transition hover:bg-violet-200"><Play size={17} fill="currentColor" /> Explore Anime</Link>
          </div>
        </section>
      )}

      <div className="relative z-10 mx-auto max-w-[1500px] px-5 md:px-8">
        {error ? <div role="alert" className="my-6 flex items-center gap-3 rounded-xl border border-red-400/20 bg-red-400/5 p-5 text-sm text-red-200"><AlertCircle size={18} /> AniList is unavailable right now: {error}. Refresh to try again.</div> : null}
        {!lists && !error ? <div className="my-6 h-24 animate-pulse rounded-xl bg-white/[0.03]" /> : null}
        <ContinueWatching />
        {trending ? <Shelf title="Trending Now" href="/browse?sort=TRENDING_DESC" items={trending.media} /> : null}
        {popular ? <Shelf title="Most Popular" href="/browse?sort=POPULARITY_DESC" items={popular.media} /> : null}
        {highestRated ? <Shelf title="Highest Rated" href="/browse?sort=SCORE_DESC" items={highestRated.media} /> : null}
        {recent ? <Shelf title="Recently Added" href="/browse?sort=START_DATE_DESC" items={recent.media} /> : null}
        {movies ? <Shelf title="Highest Rated Movies" href="/browse?format=MOVIE&sort=SCORE_DESC" items={movies.media} /> : null}
        {airing ? <Shelf title="Currently Airing" href="/browse?status=RELEASING" items={airing.media} /> : null}
        {upcoming ? <Shelf title="Coming Soon" href="/browse?status=NOT_YET_RELEASED" items={upcoming.media} /> : null}
        {hiddenGems ? <Shelf title="More to Discover" href="/browse?sort=SCORE_DESC" items={hiddenGems.media} /> : null}

        <section className="pb-16 pt-7">
          <h2 className="mb-5 text-xl font-extrabold md:text-2xl">Explore Genres</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {["Action", "Fantasy", "Romance", "Sci-Fi", "Comedy", "Mystery", "Drama", "Adventure", "Slice of Life", "Sports", "Supernatural", "Thriller"].map((genre, index) => (
              <Link key={genre} href={`/browse?genre=${genre}`} className="group relative h-24 overflow-hidden rounded-xl border border-white/[0.06] bg-[#151720] p-4 transition hover:-translate-y-1 hover:border-violet-400/40">
                <div className={`absolute -bottom-8 -right-6 h-24 w-24 rounded-full opacity-20 blur-xl ${["bg-violet-500","bg-blue-500","bg-fuchsia-500","bg-cyan-500","bg-orange-500","bg-emerald-500"][index % 6]}`} />
                <span className="relative text-sm font-bold">{genre}</span>
                <span className="relative mt-1 block text-xs text-zinc-500">Explore anime</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
