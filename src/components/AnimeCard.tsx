import Link from "next/link";
import { Play, Star } from "lucide-react";
import { Anime, animeTitle } from "@/lib/anilist";
import AnimePoster from "@/components/AnimePoster";

export default function AnimeCard({ anime, rank }: { anime: Anime; rank?: number }) {
  return (
    <Link href={`/anime?id=${anime.id}`} className="anime-card group relative block min-w-0">
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-[#161820] ring-1 ring-white/[0.07] transition duration-300 group-hover:-translate-y-1 group-hover:ring-violet-400/50 group-hover:shadow-[0_18px_40px_rgba(0,0,0,.38)]">
        {rank ? (
          <span className="absolute left-3 top-3 z-10 grid h-7 min-w-7 place-items-center rounded-md bg-black/75 px-2 text-xs font-black backdrop-blur">
            #{rank}
          </span>
        ) : null}
        <AnimePoster src={anime.coverImage.extraLarge || anime.coverImage.large} alt={animeTitle(anime)} sizes="(max-width: 768px) 33vw, (max-width: 1280px) 16vw, 14vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
        <div className="absolute bottom-3 left-3 right-3 translate-y-2 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <span className="inline-flex h-9 items-center gap-2 rounded-full bg-white px-3 text-xs font-bold text-black">
            <Play size={14} fill="currentColor" /> Details
          </span>
        </div>
      </div>
      <div className="pt-3">
        <h3 className="line-clamp-1 text-sm font-bold text-zinc-100 transition group-hover:text-violet-300">{animeTitle(anime)}</h3>
        <div className="mt-1.5 flex items-center gap-2 text-xs text-zinc-500">
          {anime.averageScore ? (
            <span className="inline-flex items-center gap-1 text-amber-400"><Star size={11} fill="currentColor" /> {(anime.averageScore / 10).toFixed(1)}</span>
          ) : null}
          <span>{anime.format?.replace("_", " ") || "Anime"}</span>
          {anime.startDate?.year ? <span>· {anime.startDate.year}</span> : null}
        </div>
      </div>
    </Link>
  );
}
