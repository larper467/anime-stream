export type Anime = {
  id: number;
  title: {
    romaji: string;
    english?: string | null;
    native?: string | null;
  };
  coverImage: { extraLarge: string; large: string; color?: string | null };
  bannerImage?: string | null;
  description?: string | null;
  genres: string[];
  averageScore?: number | null;
  popularity?: number | null;
  episodes?: number | null;
  format?: string | null;
  status?: string | null;
  season?: string | null;
  seasonYear?: number | null;
  startDate?: { year?: number | null };
  studios?: { nodes: { name: string }[] };
  externalLinks?: { site: string; url: string; isStreaming: boolean }[];
  relations?: {
    edges: { relationType: string; node: Anime }[];
  };
};

export type Studio = { id: number; name: string };
export type CatalogErrorCode = "RATE_LIMITED" | "HTTP" | "GRAPHQL" | "NETWORK" | "INVALID_RESPONSE";
export type CatalogError = {
  code: CatalogErrorCode;
  message: string;
  retryAfterMs?: number;
};
export type MediaListResult = {
  pageInfo: { page: number; perPage: number; hasNextPage: boolean };
  media: Anime[];
  error?: CatalogError;
};

const ENDPOINT = "https://graphql.anilist.co";
const CACHE_TTL = 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;
const queryCache = new Map<string, { expiresAt: number; data: unknown }>();
const inFlight = new Map<string, Promise<unknown>>();

const FALLBACK_IMAGE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#312e81"/><stop offset="1" stop-color="#111827"/></linearGradient></defs><rect width="400" height="600" fill="url(#g)"/><circle cx="200" cy="230" r="72" fill="#8b5cf6" opacity=".22"/><text x="200" y="350" fill="#e4e4e7" font-family="Arial,sans-serif" font-size="26" font-weight="700" text-anchor="middle">ANIMORA</text></svg>',
)}`;

export class AniListRequestError extends Error {
  readonly code: CatalogErrorCode;
  readonly retryAfterMs?: number;

  constructor(code: CatalogErrorCode, message: string, retryAfterMs?: number) {
    super(message);
    this.name = "AniListRequestError";
    this.code = code;
    this.retryAfterMs = retryAfterMs;
  }
}

function isAbortError(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && (error as { name?: unknown }).name === "AbortError");
}

function retryAfterMilliseconds(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? undefined : Math.max(0, timestamp - Date.now());
}

function errorFrom(error: unknown): CatalogError {
  if (error instanceof AniListRequestError) {
    const message = error.code === "GRAPHQL"
      ? "AniList could not complete this catalogue request. Please retry."
      : error.code === "INVALID_RESPONSE"
        ? "AniList returned unexpected data. Please retry."
        : error.message;
    return { code: error.code, message, retryAfterMs: error.retryAfterMs };
  }
  return {
    code: "NETWORK",
    message: error instanceof Error ? error.message : "Unable to reach AniList.",
  };
}

function normalizeAnime(value: unknown): Anime | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const id = Number(record.id);
  if (!Number.isInteger(id) || id < 1) return null;

  const rawTitle = record.title && typeof record.title === "object"
    ? record.title as Record<string, unknown>
    : {};
  const english = typeof rawTitle.english === "string" ? rawTitle.english : null;
  const romaji = typeof rawTitle.romaji === "string" ? rawTitle.romaji : "";
  const native = typeof rawTitle.native === "string" ? rawTitle.native : null;
  const titleFallback = english || romaji || native || `Anime #${id}`;
  const rawCover = record.coverImage && typeof record.coverImage === "object"
    ? record.coverImage as Record<string, unknown>
    : {};
  const extraLarge = typeof rawCover.extraLarge === "string" ? rawCover.extraLarge : "";
  const large = typeof rawCover.large === "string" ? rawCover.large : "";
  const image = extraLarge || large || FALLBACK_IMAGE;
  const startDate = record.startDate && typeof record.startDate === "object"
    ? record.startDate as Record<string, unknown>
    : {};
  const rawStudios = record.studios && typeof record.studios === "object"
    ? (record.studios as Record<string, unknown>).nodes
    : [];
  const studioNodes = Array.isArray(rawStudios)
    ? rawStudios.filter((studio): studio is { name: string } =>
      Boolean(studio && typeof studio === "object" && typeof (studio as Record<string, unknown>).name === "string"),
    )
    : [];
  const score = typeof record.averageScore === "number" && Number.isFinite(record.averageScore)
    ? record.averageScore
    : null;
  const popularity = typeof record.popularity === "number" && Number.isFinite(record.popularity)
    ? record.popularity
    : null;
  const episodes = typeof record.episodes === "number" && Number.isFinite(record.episodes)
    ? record.episodes
    : null;
  const startYear = typeof startDate.year === "number" ? startDate.year : null;
  const seasonYear = typeof record.seasonYear === "number" ? record.seasonYear : null;
  const genres = Array.isArray(record.genres)
    ? record.genres.filter((genre): genre is string => typeof genre === "string")
    : [];

  return {
    id,
    title: { romaji: romaji || titleFallback, english, native },
    coverImage: {
      extraLarge: extraLarge || image,
      large: large || image,
      color: typeof rawCover.color === "string" ? rawCover.color : null,
    },
    bannerImage: typeof record.bannerImage === "string" ? record.bannerImage : null,
    description: typeof record.description === "string" ? record.description : null,
    genres,
    averageScore: score,
    popularity,
    episodes,
    format: typeof record.format === "string" ? record.format : null,
    status: typeof record.status === "string" ? record.status : null,
    season: typeof record.season === "string" ? record.season : null,
    seasonYear,
    startDate: { year: startYear },
    studios: { nodes: studioNodes },
    externalLinks: Array.isArray(record.externalLinks)
      ? record.externalLinks.filter((link): link is { site: string; url: string; isStreaming: boolean } =>
        Boolean(link && typeof link === "object" &&
          typeof (link as Record<string, unknown>).site === "string" &&
          typeof (link as Record<string, unknown>).url === "string" &&
          typeof (link as Record<string, unknown>).isStreaming === "boolean"),
      )
      : [],
    relations: record.relations as Anime["relations"],
  };
}

async function wait(milliseconds: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) throw new DOMException("The request was aborted.", "AbortError");
  await new Promise<void>((resolve, reject) => {
    const finish = () => {
      signal?.removeEventListener("abort", abort);
      resolve();
    };
    const abort = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      reject(new DOMException("The request was aborted.", "AbortError"));
    };
    const timer = setTimeout(finish, milliseconds);
    signal?.addEventListener("abort", abort, { once: true });
  });
}

async function anilistQuery(query: string, variables: Record<string, unknown>, signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException("The request was aborted.", "AbortError");
  const key = JSON.stringify([query, variables]);
  const cached = queryCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    queryCache.delete(key);
    queryCache.set(key, cached);
    return cached.data;
  }
  if (cached) queryCache.delete(key);

  if (!signal) {
    const pending = inFlight.get(key);
    if (pending) return pending;
  }

  const request = async () => {
    let response: Response | undefined;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        response = await fetch(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ query, variables }),
          cache: "no-store",
          signal: signal || AbortSignal.timeout(15000),
        });
      } catch (error) {
        if (isAbortError(error)) throw error;
        if (attempt === 2) throw new AniListRequestError("NETWORK", "Unable to reach AniList. Check your connection and retry.");
        await wait(300 * (attempt + 1), signal);
        continue;
      }

      if (response.status === 429) {
        throw new AniListRequestError(
          "RATE_LIMITED",
          "AniList is rate limiting requests. Please wait before retrying.",
          retryAfterMilliseconds(response.headers.get("Retry-After")),
        );
      }
      if (response.ok) break;
      if (response.status >= 500 && attempt < 2) {
        await wait(300 * (attempt + 1), signal);
        continue;
      }
      throw new AniListRequestError("HTTP", `AniList returned HTTP ${response.status}.`);
    }

    if (!response?.ok) throw new AniListRequestError("HTTP", "AniList request failed after retrying.");
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new AniListRequestError("INVALID_RESPONSE", "AniList returned an unreadable response.");
    }
    if (!payload || typeof payload !== "object") {
      throw new AniListRequestError("INVALID_RESPONSE", "AniList returned an invalid response.");
    }
    const json = payload as Record<string, unknown>;
    if (Array.isArray(json.errors) && json.errors.length > 0) {
      const firstError = json.errors[0] as Record<string, unknown> | undefined;
      const message = firstError && typeof firstError.message === "string"
        ? firstError.message
        : "AniList reported a GraphQL error.";
      throw new AniListRequestError("GRAPHQL", message);
    }
    if (!json.data || typeof json.data !== "object") {
      throw new AniListRequestError("INVALID_RESPONSE", "AniList response did not contain data.");
    }

    const data = json.data;
    queryCache.set(key, { expiresAt: Date.now() + CACHE_TTL, data });
    while (queryCache.size > MAX_CACHE_ENTRIES) {
      const oldest = queryCache.keys().next().value;
      if (oldest === undefined) break;
      queryCache.delete(oldest);
    }
    return data;
  };

  if (signal) return request();
  const pendingRequest = request();
  inFlight.set(key, pendingRequest);
  try {
    return await pendingRequest;
  } finally {
    inFlight.delete(key);
  }
}

const mediaFields = `
  id
  title { romaji english native }
  coverImage { extraLarge large color }
  bannerImage
  description(asHtml: false)
  genres
  averageScore
  popularity
  episodes
  format
  status
  season
  seasonYear
  startDate { year }
  studios(isMain: true) { nodes { name } }
  externalLinks { site url isStreaming }
`;

export async function fetchMediaList(
  input: Record<string, unknown> & { page?: number; perPage?: number },
  options: { signal?: AbortSignal } = {},
): Promise<MediaListResult> {
  const page = Number.isInteger(input.page) && Number(input.page) > 0 ? Number(input.page) : 1;
  const perPage = Number.isInteger(input.perPage) ? Math.min(50, Math.max(1, Number(input.perPage))) : 24;
  const search = typeof input.search === "string" ? input.search.trim() : "";
  const variables = {
    page,
    perPage,
    sort: Array.isArray(input.sort) && input.sort.length ? input.sort : ["POPULARITY_DESC"],
    search: search || undefined,
    genre: typeof input.genre === "string" && input.genre ? input.genre : undefined,
    format: typeof input.format === "string" && input.format ? input.format : undefined,
    status: typeof input.status === "string" && input.status ? input.status : undefined,
    season: typeof input.season === "string" && input.season ? input.season : undefined,
    seasonYear: Number.isInteger(input.seasonYear) ? input.seasonYear : undefined,
    year: typeof input.year === "string" && /^\d{4}$/.test(input.year) ? `${input.year}%` : undefined,
    studios: Array.isArray(input.studios) && input.studios.every(Number.isInteger) && input.studios.length
      ? input.studios
      : undefined,
    minScore: Number.isInteger(input.minScore) && Number(input.minScore) > 0
      ? Math.min(100, Number(input.minScore))
      : undefined,
  };
  const query = `
    query ($page: Int, $perPage: Int, $sort: [MediaSort], $season: MediaSeason, $seasonYear: Int, $year: String, $status: MediaStatus, $genre: String, $format: MediaFormat, $search: String, $studios: [Int], $minScore: Int) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { currentPage perPage hasNextPage }
        media(type: ANIME, sort: $sort, season: $season, seasonYear: $seasonYear, startDate_like: $year, status: $status, genre: $genre, format: $format, search: $search, studios_in: $studios, averageScore_greater: $minScore, isAdult: false) {
          ${mediaFields}
        }
      }
    }
  `;

  try {
    const data = await anilistQuery(query, variables, options.signal) as Record<string, unknown>;
    const pageData = data.Page as Record<string, unknown> | undefined;
    if (!pageData || !Array.isArray(pageData.media) || !pageData.pageInfo || typeof pageData.pageInfo !== "object") {
      throw new AniListRequestError("INVALID_RESPONSE", "AniList did not return a valid catalogue page.");
    }
    const pageInfo = pageData.pageInfo as Record<string, unknown>;
    const normalized = pageData.media.map(normalizeAnime).filter((anime): anime is Anime => anime !== null);
    const unique = [...new Map(normalized.map(anime => [anime.id, anime])).values()];
    return {
      pageInfo: {
        page: Number.isInteger(pageInfo.currentPage) ? Number(pageInfo.currentPage) : page,
        perPage: Number.isInteger(pageInfo.perPage) ? Number(pageInfo.perPage) : perPage,
        hasNextPage: pageInfo.hasNextPage === true,
      },
      media: unique,
    };
  } catch (error) {
    if (isAbortError(error)) throw error;
    if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
      console.error("AniList catalogue request failed:", error);
    }
    return {
      pageInfo: { page, perPage, hasNextPage: false },
      media: [],
      error: errorFrom(error),
    };
  }
}

export async function fetchStudios(search: string, signal?: AbortSignal): Promise<Studio[]> {
  const query = `
    query ($page: Int, $perPage: Int, $search: String) {
      Page(page: $page, perPage: $perPage) {
        studios(search: $search) { id name }
      }
    }
  `;
  const trimmedSearch = search.trim();
  if (!trimmedSearch) return [];
  const data = await anilistQuery(query, { page: 1, perPage: 10, search: trimmedSearch }, signal) as Record<string, unknown>;
  const page = data.Page;
  const studios = page && typeof page === "object" ? (page as Record<string, unknown>).studios : [];
  if (!Array.isArray(studios)) return [];
  return studios.flatMap(studio => {
    if (!studio || typeof studio !== "object") return [];
    const record = studio as Record<string, unknown>;
    const id = Number(record.id);
    if (!Number.isInteger(id) || typeof record.name !== "string") return [];
    return [{ id, name: record.name }];
  });
}

export async function fetchAnime(id: number) {
  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        ${mediaFields}
        relations {
          edges {
            relationType
            node { ${mediaFields} }
          }
        }
      }
    }
  `;
  const data = await anilistQuery(query, { id }) as Record<string, unknown>;
  const anime = normalizeAnime(data.Media);
  if (!anime) throw new AniListRequestError("INVALID_RESPONSE", "AniList did not return this anime.");
  return anime;
}

export function animeTitle(anime: Anime) {
  return anime.title.english || anime.title.romaji || anime.title.native || "Untitled";
}
