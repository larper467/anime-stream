"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock3, Heart, ListVideo } from "lucide-react";
import Header from "@/components/Header";
import {
  EpisodeProgress,
  getFavorites,
  getProgress,
  getRecentlyViewed,
  getStatuses,
  LibraryAnime,
  LibraryStatus,
} from "@/lib/library";

export default function LibraryPage() {
  const [statuses, setStatuses] = useState<Record<number, LibraryStatus>>({});
  const [recent, setRecent] = useState<LibraryAnime[]>([]);
  const [progress, setProgress] = useState<EpisodeProgress[]>([]);
  const [favorites, setFavorites] = useState<number[]>([]);
  useEffect(() => {
    const refresh = () => {
      setStatuses(getStatuses());
      setRecent(getRecentlyViewed());
      setProgress(getProgress());
      setFavorites(getFavorites());
    };
    refresh();
    window.addEventListener("animora-library", refresh);
    return () => window.removeEventListener("animora-library", refresh);
  }, []);

  const categories: LibraryStatus[] = ["Watching", "Completed", "Plan to Watch"];

  return (
    <main className="min-h-screen bg-[#08090d] pt-16">
      <Header />
      <div className="mx-auto max-w-[1500px] px-5 py-10 md:px-8">
        <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-violet-400">Personal</p>
        <h1 className="text-3xl font-black md:text-5xl">My Library</h1>

        {progress.length ? (
          <section className="py-9">
            <div className="mb-5 flex items-center gap-2"><Clock3 size={20} className="text-violet-400" /><h2 className="text-xl font-extrabold">Continue Watching</h2></div>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {progress.map(item => (
                <Link key={`${item.animeId}-${item.episode}`} href={`/watch?id=${item.animeId}&episode=${item.episode}`} className="group flex gap-3 rounded-xl border border-white/[0.07] bg-[#111219] p-3 transition hover:border-violet-400/40">
                  <img src={item.cover} alt="" className="h-24 w-16 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1 py-1">
                    <p className="truncate text-sm font-bold">{item.title}</p>
                    <p className="mt-1 text-xs text-zinc-500">Episode {item.episode}</p>
                    <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-violet-500" style={{ width: `${Math.min(100, item.duration ? item.currentTime / item.duration * 100 : 0)}%` }} /></div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <section className="grid gap-6 py-6 lg:grid-cols-3">
          {categories.map(category => {
            const ids = Object.entries(statuses).filter(([, value]) => value === category).map(([id]) => Number(id));
            const items = recent.filter(anime => ids.includes(anime.id));
            return (
              <div key={category} className="min-h-48 rounded-2xl border border-white/[0.07] bg-[#101117] p-5">
                <div className="mb-4 flex items-center gap-2"><ListVideo size={18} className="text-violet-400" /><h2 className="font-extrabold">{category}</h2><span className="ml-auto rounded-full bg-white/[0.07] px-2 py-1 text-xs text-zinc-400">{items.length}</span></div>
                {items.length ? <div className="space-y-2">{items.map(anime => <Link key={anime.id} href={`/anime?id=${anime.id}`} className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-white/[0.05]"><img src={anime.cover} alt="" className="h-12 w-8 rounded object-cover" /><div className="min-w-0"><p className="truncate text-sm font-bold">{anime.title}</p><p className="mt-1 text-xs text-zinc-500">{anime.year || "Year unknown"}</p></div></Link>)}</div> : <p className="py-10 text-center text-sm text-zinc-600">Nothing here yet</p>}
              </div>
            );
          })}
        </section>

        <section className="py-7">
          <div className="mb-5 flex items-center gap-2"><Heart size={19} className="text-violet-400" /><h2 className="text-xl font-extrabold">Favorites</h2></div>
          {favorites.length ? <div className="grid grid-cols-3 gap-3 md:grid-cols-5 lg:grid-cols-7">{recent.filter(anime => favorites.includes(anime.id)).map(anime => <Link key={anime.id} href={`/anime?id=${anime.id}`} className="group"><img src={anime.cover} alt={anime.title} className="aspect-[2/3] w-full rounded-xl object-cover ring-1 ring-white/[0.07] transition group-hover:ring-violet-400/50" /><p className="mt-2 line-clamp-1 text-sm font-bold">{anime.title}</p></Link>)}</div> : <p className="rounded-xl border border-dashed border-white/10 py-10 text-center text-sm text-zinc-600">Your favorite anime will appear here.</p>}
        </section>

        <section className="py-7">
          <h2 className="mb-5 text-xl font-extrabold">Recently Viewed</h2>
          {recent.length ? <div className="grid grid-cols-3 gap-3 md:grid-cols-5 lg:grid-cols-7">{recent.map(anime => <Link key={anime.id} href={`/anime?id=${anime.id}`} className="group"><img src={anime.cover} alt={anime.title} className="aspect-[2/3] w-full rounded-xl object-cover ring-1 ring-white/[0.07] transition group-hover:ring-violet-400/50" /><p className="mt-2 line-clamp-1 text-sm font-bold">{anime.title}</p></Link>)}</div> : <p className="rounded-xl border border-dashed border-white/10 py-10 text-center text-sm text-zinc-600">Titles you open will appear here.</p>}
        </section>
      </div>
    </main>
  );
}
