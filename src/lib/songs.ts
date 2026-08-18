import type { Track } from "../types";
import { jsonp } from "./jsonp";
import { getAccessToken, searchSpotify } from "./spotify";

interface ItunesSong {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
  releaseDate?: string;
  trackViewUrl?: string;
}

interface ItunesResponse {
  results?: ItunesSong[];
}

interface DeezerSong {
  id: number;
  title: string;
  duration?: number;
  preview?: string;
  artist?: { name?: string };
  album?: { title?: string; cover_xl?: string; cover_medium?: string };
}

interface DeezerResponse {
  data?: DeezerSong[];
}

function storeCountry(): string {
  const fromLang = navigator.language.split("-")[1];
  return (fromLang || "IN").toUpperCase();
}

function bigArt(url?: string): string | undefined {
  if (!url) return undefined;
  return url.replace("100x100bb", "600x600bb").replace("100x100", "600x600");
}

function keyOf(title: string, artist: string): string {
  return `${title}`.trim().toLowerCase() + "|" + `${artist}`.trim().toLowerCase();
}

function fromItunes(row: ItunesSong): Track {
  const year = row.releaseDate ? row.releaseDate.slice(0, 4) : undefined;
  return {
    id: `it-${row.trackId}`,
    title: row.trackName,
    artist: row.artistName,
    album: row.collectionName,
    genre: row.primaryGenreName,
    duration: row.trackTimeMillis ? row.trackTimeMillis / 1000 : undefined,
    cover: bigArt(row.artworkUrl100),
    urls: row.previewUrl ? [row.previewUrl] : [],
    source: "song",
    year,
    youtubeQuery: `${row.artistName} ${row.trackName} official audio`,
    license: "Full track via YouTube · 30s preview from Apple",
    storeUrl: row.trackViewUrl,
  };
}

function fromDeezer(row: DeezerSong): Track {
  const artist = row.artist?.name || "Unknown artist";
  return {
    id: `dz-${row.id}`,
    title: row.title,
    artist,
    album: row.album?.title,
    duration: row.duration,
    cover: row.album?.cover_xl || row.album?.cover_medium,
    urls: row.preview ? [row.preview] : [],
    source: "song",
    youtubeQuery: `${artist} ${row.title} official audio`,
    license: "Full track via YouTube · 30s preview from Deezer",
  };
}

async function itunesSearch(term: string, country: string): Promise<Track[]> {
  const url =
    `https://itunes.apple.com/search?term=${encodeURIComponent(term)}` +
    `&entity=song&media=music&limit=40&country=${encodeURIComponent(country)}`;
  const json = await jsonp<ItunesResponse>(url);
  return (json.results ?? [])
    .filter((r) => r.trackName && r.artistName)
    .map(fromItunes);
}

async function deezerSearch(term: string): Promise<Track[]> {
  const url = `https://api.deezer.com/search?q=${encodeURIComponent(term)}&limit=25&output=jsonp`;
  const json = await jsonp<DeezerResponse>(url);
  return (json.data ?? []).map(fromDeezer);
}

export async function searchSongs(term: string): Promise<Track[]> {
  const q = term.trim();
  if (!q) return [];
  const country = storeCountry();
  const settled = await Promise.allSettled([
    itunesSearch(q, country),
    country !== "US" ? itunesSearch(q, "US") : Promise.resolve([] as Track[]),
    deezerSearch(q),
  ]);

  const merged = new Map<string, Track>();
  for (const result of settled) {
    if (result.status !== "fulfilled") continue;
    for (const track of result.value) {
      const k = keyOf(track.title, track.artist);
      const prev = merged.get(k);
      if (!prev) {
        merged.set(k, track);
        continue;
      }
      const betterCover = !prev.cover && track.cover;
      const betterPreview = !prev.urls.length && track.urls.length;
      if (betterCover || betterPreview) {
        merged.set(k, {
          ...prev,
          cover: prev.cover || track.cover,
          urls: prev.urls.length ? prev.urls : track.urls,
        });
      }
    }
  }
  return [...merged.values()];
}
