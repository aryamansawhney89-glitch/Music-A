import type { Track } from "../types";

const APP = "musica";
const FALLBACK_HOSTS = [
  "https://discoveryprovider.audius.co",
  "https://discoveryprovider2.audius.co",
  "https://discoveryprovider3.audius.co",
  "https://api.audius.co",
];

let cachedHost: string | null = null;

async function fetchJson(url: string, ms = 9000): Promise<unknown> {
  const ctrl = new AbortController();
  const t = window.setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } finally {
    window.clearTimeout(t);
  }
}

async function pickHost(): Promise<string> {
  if (cachedHost) return cachedHost;
  try {
    const payload = await fetchJson("https://api.audius.co", 6000);
    const list = Array.isArray(payload)
      ? payload
      : ((payload as { data?: string[] })?.data ?? []);
    const first = list.find((h) => typeof h === "string") as string | undefined;
    if (first) {
      cachedHost = first.replace(/\/$/, "");
      return cachedHost;
    }
  } catch {
    /* try fallbacks */
  }
  cachedHost = FALLBACK_HOSTS[0];
  return cachedHost;
}

interface AudiusUser {
  name?: string;
  handle?: string;
}

interface AudiusTrack {
  id: string;
  title?: string;
  genre?: string;
  duration?: number;
  user?: AudiusUser;
  artwork?: Record<string, string>;
}

function art(row: AudiusTrack): string | undefined {
  const a = row.artwork || {};
  return a["480x480"] || a["1000x1000"] || a["150x150"];
}

function toTrack(row: AudiusTrack, hosts: string[]): Track {
  const artist = row.user?.name || row.user?.handle || "Audius";
  const id = row.id;
  const urls = hosts.map((h) => `${h}/v1/tracks/${id}/stream?app_name=${APP}`);
  return {
    id: `au-${id}`,
    title: row.title || "Untitled",
    artist,
    album: "Audius",
    genre: row.genre,
    duration: row.duration,
    cover: art(row),
    urls,
    source: "audius",
    license: "Free on Audius · uploaded by the artist",
  };
}

async function hostsForStream(): Promise<string[]> {
  const primary = await pickHost();
  return [...new Set([primary, ...FALLBACK_HOSTS])];
}

async function audiusGet(path: string): Promise<AudiusTrack[]> {
  const host = await pickHost();
  const join = path.includes("?") ? "&" : "?";
  const payload = await fetchJson(`${host}${path}${join}app_name=${APP}`);
  const data = (payload as { data?: AudiusTrack[] })?.data;
  return Array.isArray(data) ? data : [];
}

export async function searchAudius(term: string): Promise<Track[]> {
  const q = term.trim();
  if (!q) return [];
  const rows = await audiusGet(`/v1/tracks/search?query=${encodeURIComponent(q)}&limit=25`);
  const hosts = await hostsForStream();
  return rows.filter((r) => r.id).map((r) => toTrack(r, hosts));
}

export async function trendingAudius(): Promise<Track[]> {
  const rows = await audiusGet("/v1/tracks/trending?limit=20");
  const hosts = await hostsForStream();
  return rows.filter((r) => r.id).map((r) => toTrack(r, hosts));
}
