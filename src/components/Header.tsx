"use client";

import Link from "next/link";
import { Heart, Menu, Search, X } from "lucide-react";
import { useState } from "react";

export default function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-50 h-16 border-b border-white/[0.06] glass">
      <div className="mx-auto flex h-full max-w-[1500px] items-center justify-between px-5 md:px-8">
        <Link href="/" className="flex items-center gap-2" aria-label="ANIMORA home">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-violet-500 to-blue-500 text-sm font-black shadow-[0_0_24px_rgba(99,102,241,.35)]">A</span>
          <span className="text-xl font-black tracking-[.12em]">ANIMORA</span>
        </Link>
        <nav className="hidden items-center gap-7 text-sm text-zinc-300 md:flex">
          <Link className="transition hover:text-white" href="/">Home</Link>
          <Link className="transition hover:text-white" href="/browse">Browse</Link>
          <Link className="transition hover:text-white" href="/browse?season=WINTER">Season</Link>
          <Link className="transition hover:text-white" href="/library">My Library</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/search" className="grid h-9 w-9 place-items-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white" aria-label="Search">
            <Search size={19} />
          </Link>
          <Link href="/library" className="grid h-9 w-9 place-items-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white" aria-label="My Library">
            <Heart size={18} />
          </Link>
          <button className="grid h-9 w-9 place-items-center rounded-full md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-white/[0.06] bg-[#090a10] px-5 py-4 md:hidden">
          <div className="flex flex-col gap-4 text-sm">
            <Link href="/" onClick={() => setOpen(false)}>Home</Link>
            <Link href="/browse" onClick={() => setOpen(false)}>Browse</Link>
            <Link href="/browse?season=WINTER" onClick={() => setOpen(false)}>Season</Link>
            <Link href="/library" onClick={() => setOpen(false)}>My Library</Link>
          </div>
        </nav>
      )}
    </header>
  );
}
