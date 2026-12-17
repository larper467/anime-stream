"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EpisodeProgress, getProgress } from "@/lib/library";

export default function ContinueWatching() {
  const [items, setItems] = useState<EpisodeProgress[]>([]);

  useEffect(() => {
    const refresh = () => setItems(getProgress().filter(item => item.currentTime > 5 && item.duration - item.currentTime > 5).slice(0, 7));
    refresh();
    window.addEventListener("animora-library", refresh);
    return () => window.removeEventListener("animora-library", refresh);
  }, []);

  if (!items.length) return null;

  return (
    <section className="py-5 md:py-7">
      <h2 className="mb-4 text-xl font-extrabold tracking-tight md:text-2xl">Continue Watching</h2>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        {items.map(item => (
          <Link key={`${item.animeId}-${item.episode}`} href={`/watch?id=${item.animeId}&episode=${item.episode}`} className="group flex gap-3 rounded-xl border border-white/[0.07] bg-[#111219] p-3 transition hover:-translate-y-1 hover:border-violet-400/40">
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
  );
}
