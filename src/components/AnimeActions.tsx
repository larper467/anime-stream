"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { Bookmark, Check, ExternalLink, Heart, Play } from "lucide-react";
import { Anime, animeTitle } from "@/lib/anilist";
import { getFavorites, getStatuses, LibraryStatus, setStatus, toggleFavorite, addRecentlyViewed, subscribeToLibrary } from "@/lib/library";
import { getAuthorizedEpisodes } from "@/lib/streams";

export default function AnimeActions({ anime }: { anime: Anime }) {
  const libraryAnime = useMemo(() => ({
    id: anime.id,
    title: animeTitle(anime),
    cover: anime.coverImage.extraLarge || anime.coverImage.large,
    year: anime.startDate?.year,
  }), [anime]);
  const episodes = getAuthorizedEpisodes(anime.id);
  const officialStream = anime.externalLinks?.find(link => link.isStreaming);
  const favorite = useSyncExternalStore(
    subscribeToLibrary,
    () => getFavorites().includes(anime.id),
    () => false,
  );
  const status = useSyncExternalStore(
    subscribeToLibrary,
    () => getStatuses()[anime.id] || "",
    () => "",
  );

  useEffect(() => {
    addRecentlyViewed(libraryAnime);
  }, [libraryAnime]);

  return (
    <div className="mt-7 flex flex-wrap gap-3">
      {episodes[0] ? (
        <Link href={`/watch?id=${anime.id}&episode=${episodes[0].episode}`} className="inline-flex h-12 items-center gap-2 rounded-lg bg-white px-5 text-sm font-black text-black transition hover:bg-violet-200">
          <Play size={17} fill="currentColor" /> Watch Episode {episodes[0].episode}
        </Link>
      ) : (
        <button disabled className="inline-flex h-12 cursor-not-allowed items-center gap-2 rounded-lg bg-white/10 px-5 text-sm font-bold text-zinc-400">
          <Play size={17} /> No authorized source
        </button>
      )}
      {officialStream ? <a href={officialStream.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-lg border border-white/15 bg-black/20 px-4 text-sm font-bold transition hover:bg-white/10"><ExternalLink size={15} /> Open {officialStream.site}</a> : null}
      <button
        onClick={() => toggleFavorite(libraryAnime)}
        className={`inline-flex h-12 items-center gap-2 rounded-lg border px-4 text-sm font-bold transition ${favorite ? "border-violet-400/50 bg-violet-500/20 text-violet-200" : "border-white/15 bg-black/20 hover:bg-white/10"}`}
      >
        <Heart size={16} fill={favorite ? "currentColor" : "none"} /> {favorite ? "Favorited" : "Favorite"}
      </button>
      <label className="relative inline-flex h-12 items-center gap-2 rounded-lg border border-white/15 bg-black/20 px-3 text-sm">
        {status === "Completed" ? <Check size={16} /> : <Bookmark size={16} />}
        <select
          value={status}
          onChange={event => {
            const next = event.target.value as LibraryStatus;
            setStatus(libraryAnime, next);
          }}
          className="bg-transparent pr-2 outline-none"
          aria-label="Watchlist status"
        >
          <option value="" className="bg-[#151720]">Add to library</option>
          <option value="Watching" className="bg-[#151720]">Watching</option>
          <option value="Completed" className="bg-[#151720]">Completed</option>
          <option value="Plan to Watch" className="bg-[#151720]">Plan to Watch</option>
        </select>
      </label>
    </div>
  );
}
