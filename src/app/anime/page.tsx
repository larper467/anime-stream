"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Star } from "lucide-react";
import Header from "@/components/Header";
import AnimeCard from "@/components/AnimeCard";
import AnimeActions from "@/components/AnimeActions";
import { Anime, animeTitle, fetchAnime } from "@/lib/anilist";

function AnimeDetail() {
  const searchParams = useSearchParams();
  const id = Number(searchParams.get("id"));
  const [anime, setAnime] = useState<Anime | null>(null);
  const [error, setError] = useState(id ? "" : "Missing anime ID.");

  useEffect(() => {
    if (!id) return;
    fetchAnime(id).then(setAnime).catch(cause => setError(cause instanceof Error ? cause.message : "Unable to load anime"));
  }, [id]);

  if (error) return <main className="min-h-screen bg-[#08090d] pt-16"><Header /><div className="mx-auto max-w-[1500px] px-5 py-16"><div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-8 text-center text-red-200">{error}</div></div></main>;
  if (!anime) return <main className="min-h-screen bg-[#08090d] pt-16"><Header /><div className="mx-auto max-w-[1500px] px-5 py-10"><div className="skeleton h-[620px] rounded-2xl" /></div></main>;

  const title = animeTitle(anime);
  const related = anime.relations?.edges.filter(edge => edge.node && edge.relationType !== "OTHER").slice(0, 12).map(edge => edge.node) || [];
  return (
    <main className="min-h-screen bg-[#08090d] pt-16">
      <Header />
      <section className="relative min-h-[560px] overflow-hidden md:min-h-[620px]">
        {anime.bannerImage ? <img src={anime.bannerImage} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,#312e81,transparent_42%),linear-gradient(135deg,#10111a,#08090d)]" />}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#08090d_0%,rgba(8,9,13,.96)_30%,rgba(8,9,13,.58)_68%,rgba(8,9,13,.65)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090d] via-transparent to-black/20" />
        <div className="relative mx-auto flex max-w-[1500px] flex-col gap-7 px-5 py-10 md:flex-row md:items-end md:px-8 md:py-16">
          <img src={anime.coverImage.extraLarge || anime.coverImage.large} alt={title} className="h-[330px] w-[220px] rounded-xl object-cover shadow-2xl ring-1 ring-white/10 md:h-[420px] md:w-[280px]" />
          <div className="max-w-3xl pb-1">
            <p className="mb-3 text-xs font-bold uppercase tracking-[.16em] text-violet-400">{anime.format?.replace("_", " ") || "Anime"} · {anime.startDate?.year || "TBA"}</p>
            <h1 className="text-4xl font-black leading-tight md:text-6xl">{title}</h1>
            {anime.title.native ? <p className="mt-2 text-sm text-zinc-400">{anime.title.native}</p> : null}
            <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
              {anime.averageScore ? <span className="inline-flex items-center gap-1.5 font-bold text-amber-400"><Star size={16} fill="currentColor" /> {(anime.averageScore / 10).toFixed(1)}</span> : null}
              {anime.status ? <span className="rounded-full border border-white/10 px-3 py-1 text-xs font-bold text-zinc-300">{anime.status.replace(/_/g, " ")}</span> : null}
            </div>
            {anime.genres?.length ? <div className="mt-5 flex flex-wrap gap-2">{anime.genres.map(genre => <Link key={genre} href={`/browse?genre=${genre}`} className="rounded-full bg-white/[0.07] px-3 py-1.5 text-xs text-zinc-300 transition hover:bg-violet-500/20">{genre}</Link>)}</div> : null}
            {anime.description ? <p className="mt-6 line-clamp-5 max-w-2xl text-sm leading-7 text-zinc-300 md:text-base">{anime.description.replace(/<[^>]*>/g, "")}</p> : null}
            <AnimeActions anime={anime} />
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-[1500px] px-5 pb-16 md:px-8">
        <section className="grid gap-4 py-8 md:grid-cols-4">
          <div className="rounded-xl border border-white/[0.07] bg-[#101117] p-5"><p className="text-xs text-zinc-500">Episodes</p><p className="mt-2 text-lg font-bold">{anime.episodes || "TBA"}</p></div>
          <div className="rounded-xl border border-white/[0.07] bg-[#101117] p-5"><p className="text-xs text-zinc-500">Season</p><p className="mt-2 text-lg font-bold">{anime.season ? `${anime.season} ${anime.seasonYear || ""}` : "Unknown"}</p></div>
          <div className="rounded-xl border border-white/[0.07] bg-[#101117] p-5"><p className="text-xs text-zinc-500">Studio</p><p className="mt-2 text-lg font-bold">{anime.studios?.nodes[0]?.name || "Unknown"}</p></div>
          <div className="rounded-xl border border-white/[0.07] bg-[#101117] p-5"><p className="text-xs text-zinc-500">Format</p><p className="mt-2 text-lg font-bold">{anime.format?.replace("_", " ") || "Anime"}</p></div>
        </section>
        {related.length ? <section className="py-8"><h2 className="mb-5 text-2xl font-extrabold">Related Anime</h2><div className="grid grid-cols-3 gap-3 md:grid-cols-5 lg:grid-cols-6 md:gap-4">{related.map(item => <AnimeCard key={item.id} anime={item} />)}</div></section> : null}
      </div>
    </main>
  );
}

export default function AnimePage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#08090d] pt-16"><Header /><div className="mx-auto max-w-[1500px] px-5 py-10"><div className="skeleton h-[620px] rounded-2xl" /></div></main>}><AnimeDetail /></Suspense>;
}
