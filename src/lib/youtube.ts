import type { Track } from "../types";

const YT_KEY_LS = "musica-yt-key";
const YT_CACHE_LS = "musica-yt-ids-v1";

type Handler = (event: "time" | "ended" | "error" | "playing" | "pause" | "meta" | "waiting" | "canplay") => void;

declare global {
  interface Window {
    YT?: {
      Player: new (el: string | HTMLElement, opts: Record<string, unknown>) => YtPlayerHandle;
      PlayerState: { ENDED: number; PLAYING: number; PAUSED: number; BUFFERING: number; CUED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YtPlayerHandle {
  loadVideoById: (id: string, start?: number) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (s: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  setVolume: (v: number) => void;
  mute: () => void;
  unMute: () => void;
  destroy: () => void;
}

function readCache(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(YT_CACHE_LS) || "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

function writeCache(map: Record<string, string>) {
  const entries = Object.entries(map).slice(-200);
  localStorage.setItem(YT_CACHE_LS, JSON.stringify(Object.fromEntries(entries)));
}

export function getYoutubeKey(): string {
  return localStorage.getItem(YT_KEY_LS) || "";
}

export function setYoutubeKey(key: string) {
  const trimmed = key.trim();
  if (trimmed) localStorage.setItem(YT_KEY_LS, trimmed);
  else localStorage.removeItem(YT_KEY_LS);
}

async function fetchJson(url: string, ms = 8000): Promise<unknown> {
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

function scoreTitle(videoTitle: string, song: string, artist: string): number {
  const v = videoTitle.toLowerCase();
  const s = song.toLowerCase();
  const a = artist.toLowerCase();
  let n = 0;
  if (v.includes(s)) n += 6;
  if (v.includes(a)) n += 3;
  if (v.includes("official audio") || v.includes("official video") || v.includes("lyric")) n += 2;
  if (v.includes("topic")) n += 2;
  if (v.includes("cover") || v.includes("karaoke") || v.includes("live")) n -= 2;
  return n;
}

async function searchOfficialApi(query: string, song: string, artist: string): Promise<string | null> {
  const key = getYoutubeKey();
  if (!key) return null;
  const url =
    `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=6` +
    `&videoCategoryId=10&q=${encodeURIComponent(query)}&key=${encodeURIComponent(key)}`;
  const json = (await fetchJson(url)) as {
    items?: { id?: { videoId?: string }; snippet?: { title?: string } }[];
  };
  const items = json.items ?? [];
  items.sort(
    (x, y) =>
      scoreTitle(y.snippet?.title || "", song, artist) - scoreTitle(x.snippet?.title || "", song, artist),
  );
  return items[0]?.id?.videoId || null;
}

const SEARCH_ENDPOINTS = [
  (q: string) => `https://pipedapi.kavin.rocks/search?q=${encodeURIComponent(q)}&filter=music_songs`,
  (q: string) => `https://pipedapi.adminforge.de/search?q=${encodeURIComponent(q)}&filter=all`,
  (q: string) => `https://inv.nadeko.net/api/v1/search?q=${encodeURIComponent(q)}&type=video`,
  (q: string) => `https://invidious.nerdvpn.de/api/v1/search?q=${encodeURIComponent(q)}&type=video`,
  (q: string) => `https://yewtu.be/api/v1/search?q=${encodeURIComponent(q)}&type=video`,
];

interface LooseHit {
  videoId?: string;
  id?: string;
  title?: string;
  url?: string;
  type?: string;
}

function hitsFromPayload(payload: unknown): LooseHit[] {
  if (Array.isArray(payload)) return payload as LooseHit[];
  if (payload && typeof payload === "object" && Array.isArray((payload as { items?: LooseHit[] }).items)) {
    return (payload as { items: LooseHit[] }).items;
  }
  return [];
}

function videoIdOf(hit: LooseHit): string | undefined {
  if (hit.videoId && /^[\w-]{11}$/.test(hit.videoId)) return hit.videoId;
  if (hit.id && /^[\w-]{11}$/.test(hit.id)) return hit.id;
  const fromUrl = hit.url?.match(/[?&]v=([\w-]{11})/)?.[1] || hit.url?.match(/\/watch\?v=([\w-]{11})/)?.[1];
  return fromUrl;
}

async function searchPublicIndex(query: string, song: string, artist: string): Promise<string | null> {
  for (const make of SEARCH_ENDPOINTS) {
    try {
      const payload = await fetchJson(make(query), 7000);
      const ranked = hitsFromPayload(payload)
        .map((hit) => ({ id: videoIdOf(hit), title: hit.title || "" }))
        .filter((h): h is { id: string; title: string } => Boolean(h.id));
      if (!ranked.length) continue;
      ranked.sort((a, b) => scoreTitle(b.title, song, artist) - scoreTitle(a.title, song, artist));
      return ranked[0].id;
    } catch {
      /* try next index */
    }
  }
  return null;
}

export async function resolveYoutubeId(track: Track): Promise<string | null> {
  if (track.youtubeId) return track.youtubeId;
  const query = track.youtubeQuery || `${track.artist} ${track.title}`;
  const cacheKey = query.toLowerCase();
  const cache = readCache();
  if (cache[cacheKey]) return cache[cacheKey];

  const official = await searchOfficialApi(query, track.title, track.artist).catch(() => null);
  const found = official || (await searchPublicIndex(query, track.title, track.artist));
  if (found) {
    cache[cacheKey] = found;
    writeCache(cache);
  }
  return found;
}

export async function searchYoutubeTracks(term: string): Promise<Track[]> {
  const q = term.trim();
  if (!q) return [];
  for (const make of SEARCH_ENDPOINTS) {
    try {
      const payload = await fetchJson(make(q), 7000);
      const tracks: Track[] = [];
      for (const hit of hitsFromPayload(payload)) {
        const id = videoIdOf(hit);
        if (!id) continue;
        const title = hit.title || "YouTube";
        tracks.push({
          id: `yt-${id}`,
          title,
          artist: "YouTube",
          cover: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          urls: [],
          source: "song",
          youtubeId: id,
          youtubeQuery: q,
          license: "Played with the official YouTube player",
        });
        if (tracks.length >= 16) break;
      }
      if (tracks.length) return tracks;
    } catch {
      /* next */
    }
  }
  return [];
}

class YoutubeBridge {
  private player: YtPlayerHandle | null = null;
  private handlers = new Set<Handler>();
  private poll: number | null = null;
  private apiReady: Promise<void> | null = null;
  active = false;
  videoId = "";

  on(fn: Handler): () => void {
    this.handlers.add(fn);
    return () => this.handlers.delete(fn);
  }

  private emit(event: Parameters<Handler>[0]) {
    this.handlers.forEach((fn) => fn(event));
  }

  private loadApi(): Promise<void> {
    if (window.YT?.Player) return Promise.resolve();
    if (this.apiReady) return this.apiReady;
    this.apiReady = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        resolve();
      };
      if (!existing) {
        const s = document.createElement("script");
        s.src = "https://www.youtube.com/iframe_api";
        s.onerror = () => reject(new Error("YouTube API failed to load"));
        document.head.appendChild(s);
      }
      window.setTimeout(() => {
        if (window.YT?.Player) resolve();
      }, 4000);
    });
    return this.apiReady;
  }

  private dock(): HTMLElement | null {
    return document.getElementById("yt-dock-wrap");
  }

  private show(on: boolean) {
    this.dock()?.classList.toggle("on", on);
  }

  private async ensure(): Promise<YtPlayerHandle> {
    await this.loadApi();
    if (this.player) return this.player;
    let host = document.getElementById("yt-dock");
    const wrap = document.getElementById("yt-dock-wrap");
    if (!host && wrap) {
      host = document.createElement("div");
      host.id = "yt-dock";
      wrap.appendChild(host);
    }
    const YT = window.YT;
    if (!host || !YT) throw new Error("YouTube player host missing");
    this.player = await new Promise<YtPlayerHandle>((resolve, reject) => {
      const handle = new YT.Player("yt-dock", {
        width: "100%",
        height: "100%",
        playerVars: {
          autoplay: 1,
          rel: 0,
          playsinline: 1,
          enablejsapi: 1,
          origin: window.location.origin,
          fs: 1,
        },
        events: {
          onReady: () => resolve(handle),
          onStateChange: (e: { data: number }) => {
            const S = window.YT?.PlayerState;
            if (!S) return;
            if (e.data === S.PLAYING) {
              this.active = true;
              this.emit("playing");
              this.emit("canplay");
              this.startPoll();
            } else if (e.data === S.PAUSED) {
              this.emit("pause");
            } else if (e.data === S.ENDED) {
              this.emit("ended");
            } else if (e.data === S.BUFFERING) {
              this.emit("waiting");
            }
          },
          onError: () => this.emit("error"),
        },
      });
      window.setTimeout(() => reject(new Error("YouTube player timeout")), 12000);
    });
    return this.player;
  }

  private startPoll() {
    if (this.poll != null) return;
    this.poll = window.setInterval(() => {
      if (!this.active || !this.player) return;
      this.emit("time");
    }, 400);
  }

  get currentTime() {
    try {
      return this.player?.getCurrentTime() || 0;
    } catch {
      return 0;
    }
  }

  get duration() {
    try {
      const d = this.player?.getDuration() || 0;
      return Number.isFinite(d) ? d : 0;
    } catch {
      return 0;
    }
  }

  get paused() {
    const S = window.YT?.PlayerState;
    if (!this.player || !S) return true;
    try {
      const st = this.player.getPlayerState();
      return st !== S.PLAYING && st !== S.BUFFERING;
    } catch {
      return true;
    }
  }

  setVolume(v: number) {
    try {
      this.player?.setVolume(Math.round(Math.min(1, Math.max(0, v)) * 100));
    } catch {
      /* ignore */
    }
  }

  seek(t: number) {
    try {
      this.player?.seekTo(Math.max(0, t), true);
    } catch {
      /* ignore */
    }
  }

  pause() {
    try {
      this.player?.pauseVideo();
    } catch {
      /* ignore */
    }
  }

  async play() {
    const p = await this.ensure();
    p.playVideo();
  }

  stop() {
    this.active = false;
    this.videoId = "";
    this.show(false);
    try {
      this.player?.stopVideo();
    } catch {
      /* ignore */
    }
  }

  async loadAndPlay(videoId: string, volume: number): Promise<void> {
    const p = await this.ensure();
    this.videoId = videoId;
    this.active = true;
    this.show(true);
    this.setVolume(volume);
    p.loadVideoById(videoId);
    p.playVideo();
    this.startPoll();
    this.emit("waiting");
  }
}

export const youtube = new YoutubeBridge();

export function isYoutubeTrack(track: Track): boolean {
  return track.source === "song" && Boolean(track.youtubeId || track.youtubeQuery);
}
