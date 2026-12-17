"use client";

export type LibraryStatus = "Watching" | "Completed" | "Plan to Watch";

export type LibraryAnime = {
  id: number;
  title: string;
  cover: string;
  year?: number | null;
};

export type EpisodeProgress = {
  animeId: number;
  episode: number;
  currentTime: number;
  duration: number;
  title: string;
  cover: string;
  updatedAt: number;
};

const FAVORITES = "animora:favorites";
const STATUSES = "animora:statuses";
const RECENT = "animora:recent";
const PROGRESS = "animora:progress";

export function subscribeToLibrary(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("animora-library", callback);
  return () => window.removeEventListener("animora-library", callback);
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) as T : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event("animora-library"));
}

export function getFavorites(): number[] {
  return read<number[]>(FAVORITES, []);
}

export function toggleFavorite(anime: LibraryAnime) {
  const favorites = getFavorites();
  const exists = favorites.includes(anime.id);
  const next = exists ? favorites.filter(id => id !== anime.id) : [...favorites, anime.id];
  write(FAVORITES, next);
  if (!exists) addRecentlyViewed(anime);
  return !exists;
}

export function getStatuses(): Record<number, LibraryStatus> {
  return read<Record<number, LibraryStatus>>(STATUSES, {});
}

export function setStatus(anime: LibraryAnime, status: LibraryStatus) {
  const statuses = getStatuses();
  statuses[anime.id] = status;
  write(STATUSES, statuses);
  addRecentlyViewed(anime);
}

export function getRecentlyViewed(): LibraryAnime[] {
  return read<LibraryAnime[]>(RECENT, []);
}

export function addRecentlyViewed(anime: LibraryAnime) {
  const items = getRecentlyViewed().filter(item => item.id !== anime.id);
  write(RECENT, [anime, ...items].slice(0, 30));
}

export function getProgress(): EpisodeProgress[] {
  return read<EpisodeProgress[]>(PROGRESS, []);
}

export function saveProgress(progress: EpisodeProgress) {
  const items = getProgress().filter(item => !(item.animeId === progress.animeId && item.episode === progress.episode));
  write(PROGRESS, [progress, ...items].slice(0, 100));
}

export function getEpisodeProgress(animeId: number, episode: number): EpisodeProgress | undefined {
  return getProgress().find(item => item.animeId === animeId && item.episode === episode);
}
