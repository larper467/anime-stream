import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Anime } from "@/lib/anilist";
import AnimeCard from "./AnimeCard";

export default function Shelf({ title, href, items }: { title: string; href?: string; items: Anime[] }) {
  return (
    <section className="py-5 md:py-7">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-xl font-extrabold tracking-tight md:text-2xl">{title}</h2>
        {href ? <Link href={href} className="flex items-center gap-1 text-xs font-bold text-violet-400 transition hover:text-violet-300">View all <ChevronRight size={15} /></Link> : null}
      </div>
      <div className="scrollbar-hide grid grid-cols-3 gap-3 overflow-x-auto md:grid-cols-5 lg:grid-cols-6 md:gap-4 xl:grid-cols-7">
        {items.map((anime, index) => <AnimeCard key={anime.id} anime={anime} rank={index + 1 <= 10 && title.includes("Trending") ? index + 1 : undefined} />)}
      </div>
    </section>
  );
}
