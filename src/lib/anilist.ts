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

const ENDPOINT = "https://graphql.anilist.co";
const CACHE_TTL = 60 * 60 * 1000;
const queryCache = new Map<string, { expiresAt: number; data: unknown }>();
const inFlight = new Map<string, Promise<unknown>>();

export type MediaListResult = {
  pageInfo: { page: number; perPage: number; hasNextPage: boolean };
  media: Anime[];
  error?: string;
};

const animeFields = `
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

async function anilistQuery(query: string, variables: Record<string, unknown>) {
  const key = JSON.stringify([query, variables]);
  const cached = queryCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.data;
  const pending = inFlight.get(key);
  if (pending) return pending;

  const request = async () => {
    let response: Response | undefined;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        response = await fetch(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ query, variables }),
          cache: "no-store",
          signal: AbortSignal.timeout(15000),
        });
      } catch (error) {
        if (attempt === 2) throw error;
        await new Promise(resolve => setTimeout(resolve, 400 * (attempt + 1)));
        continue;
      }
      if (response.ok) break;
      if (attempt === 2 || (response.status !== 429 && response.status < 500)) {
        throw new Error(`AniList request failed (${response.status})`);
      }
      const retryAfter = Number(response.headers.get("Retry-After"));
      await new Promise(resolve => setTimeout(resolve, Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(retryAfter * 1000, 8000)
        : 500 * (attempt + 1)));
    }
    if (!response?.ok) throw new Error("AniList request failed after retrying");
    const json = await response.json();
    if (json.errors) throw new Error(json.errors[0]?.message || "AniList request failed");
    const data = json.data;
    queryCache.set(key, { expiresAt: Date.now() + CACHE_TTL, data });
    if (queryCache.size > 200) queryCache.delete(queryCache.keys().next().value!);
    return data;
  };
  const pendingRequest = request();
  inFlight.set(key, pendingRequest);
  try {
    return await pendingRequest;
  } finally {
    inFlight.delete(key);
  }
}

export async function fetchMediaList(variables: Record<string, unknown> & { page?: number; perPage?: number }): Promise<MediaListResult> {
  try {
    const data = await anilistQuery(`
      query ($page: Int, $perPage: Int, $sort: [MediaSort], $season: MediaSeason, $seasonYear: Int, $status: MediaStatus, $genre: String, $format: MediaFormat, $search: String, $studio: [Int], $minScore: Int) {
        Page(page: $page, perPage: $perPage) {
          pageInfo { page perPage hasNextPage }
          media(type: ANIME, sort: $sort, season: $season, seasonYear: $seasonYear, status: $status, genre: $genre, format: $format, search: $search, studios: $studio, averageScore_greater: $minScore, isAdult: false) {
            ${animeFields}
          }
        }
      }
    `, variables);
    return data.Page as MediaListResult;
  } catch (error) {
    return {
      pageInfo: { page: variables.page || 1, perPage: variables.perPage || 24, hasNextPage: false },
      media: [],
      error: error instanceof Error ? error.message : "Unable to load AniList catalog.",
    };
  }
}

export async function fetchAnime(id: number) {
  const data = await anilistQuery(`
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        ${animeFields}
        relations {
          edges {
            relationType
            node { ${animeFields} }
          }
        }
      }
    }
  `, { id });
  return data.Media as Anime;
}

export function animeTitle(anime: Anime) {
  return anime.title.english || anime.title.romaji || anime.title.native || "Untitled";
}
