export type AuthorizedEpisode = {
  episode: number;
  title: string;
  url: string;
  source: string;
};

// Configure your own licensed or public-domain sources in
// NEXT_PUBLIC_LICENSED_STREAMS_JSON. This app intentionally ships with none.
export function getAuthorizedEpisodes(animeId: number): AuthorizedEpisode[] {
  if (typeof process === "undefined") return [];
  try {
    const configured = process.env.NEXT_PUBLIC_LICENSED_STREAMS_JSON;
    if (!configured) return [];
    const catalog = JSON.parse(configured) as Record<string, AuthorizedEpisode[]>;
    return catalog[String(animeId)] || [];
  } catch {
    return [];
  }
}
