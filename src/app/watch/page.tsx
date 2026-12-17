"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import Header from "@/components/Header";
import VideoPlayer from "@/components/VideoPlayer";
import { Anime, animeTitle, fetchAnime } from "@/lib/anilist";
import { getAuthorizedEpisodes } from "@/lib/streams";
import { setStatus } from "@/lib/library";

function WatchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = Number(searchParams.get("id"));
  const [anime, setAnime] = useState<Anime | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState(id ? "" : "Missing anime ID.");
  const episodes = useMemo(() => getAuthorizedEpisodes(id), [id]);
  const [activeEpisode, setActiveEpisode] = useState(Number(searchParams.get("episode") || episodes[0]?.episode || 1));

  useEffect(() => {
    fetchAnime(id).then(setAnime).catch(cause => setError(cause instanceof Error ? cause.message : "Unable to load anime")).finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!anime) return;
    setStatus({ id: anime.id, title: animeTitle(anime), cover: anime.coverImage.extraLarge || anime.coverImage.large, year: anime.startDate?.year }, "Watching");
  }, [anime]);

  const changeEpisode = (episode: number) => {
    setActiveEpisode(episode);
    router.replace(`/watch?id=${id}&episode=${episode}`, { scroll: false });
  };

  return (
    <main className="min-h-screen bg-[#08090d] pt-16">
      <Header />
      <div className="mx-auto max-w-[1500px] px-5 py-8 md:px-8">
        {loading ? <div className="grid aspect-video max-h-[70vh] w-full place-items-center rounded-2xl bg-[#151720]"><div className="h-8 w-8 animate-spin rounded-full border-2 border-violet-400 border-t-transparent" /></div> : error ? (
          <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-8 text-center text-red-200">{error}</div>
        ) : anime ? (
          <>
            <Link href={`/anime?id=${id}`} className="mb-5 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"><ArrowLeft size={16} /> Back to {animeTitle(anime)}</Link>
            {episodes.length ? (
              <VideoPlayer animeId={anime.id} animeTitle={animeTitle(anime)} cover={anime.coverImage.extraLarge || anime.coverImage.large} episodes={episodes} activeEpisode={activeEpisode} onEpisodeChange={changeEpisode} />
            ) : (
              <div className="grid aspect-video max-h-[70vh] w-full place-items-center rounded-2xl border border-white/[0.08] bg-[#101117] p-8 text-center">
                <div className="max-w-md">
                  <p className="text-lg font-black">No authorized episode configured</p>
                  <p className="mt-3 text-sm leading-6 text-zinc-400">Set <code>NEXT_PUBLIC_LICENSED_STREAMS_JSON</code> with licensed MP4 or HLS URLs for this AniList ID.</p>
                  {anime.externalLinks?.find(link => link.isStreaming) ? <a href={anime.externalLinks.find(link => link.isStreaming)?.url} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex h-11 items-center gap-2 rounded-lg bg-white px-4 text-sm font-bold text-black">Watch on official source <ExternalLink size={15} /></a> : null}
                </div>
              </div>
            )}
            <div className="mt-5 flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div><p className="text-xs font-bold uppercase tracking-[.16em] text-violet-400">Episode {activeEpisode}</p><h1 className="mt-1 text-xl font-black md:text-2xl">{animeTitle(anime)}</h1>{episodes.find(item => item.episode === activeEpisode)?.source ? <p className="mt-1 text-xs text-zinc-500">Authorized source: {episodes.find(item => item.episode === activeEpisode)?.source}</p> : null}</div>
              {episodes.length ? <div className="scrollbar-hide flex max-w-full gap-2 overflow-x-auto">{episodes.map(item => <button key={item.episode} onClick={() => changeEpisode(item.episode)} className={`h-10 shrink-0 rounded-lg border px-4 text-sm font-bold transition ${item.episode === activeEpisode ? "border-violet-400/60 bg-violet-500/20 text-violet-200" : "border-white/[0.08] bg-white/[0.04] text-zinc-400 hover:text-white"}`}>EP {item.episode}</button>)}</div> : null}
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}

export default function WatchPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#08090d] pt-16"><Header /><div className="mx-auto max-w-[1500px] px-5 py-8"><div className="skeleton aspect-video rounded-2xl" /></div></main>}><WatchContent /></Suspense>;
}
