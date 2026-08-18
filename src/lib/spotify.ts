import type { Track } from "../types";

const CLIENT_LS = "musica-spotify-client-id";
const TOKEN_LS = "musica-spotify-tokens";
const VERIFY_LS = "musica-spotify-verifier";
const SCOPES = [
  "streaming",
  "user-read-email",
  "user-read-private",
  "user-modify-playback-state",
  "user-read-playback-state",
].join(" ");

interface Tokens {
  access: string;
  refresh: string;
  expires: number;
}

interface Profile {
  name: string;
  product: string;
  id: string;
}

type Handler = (event: "time" | "ended" | "error" | "playing" | "pause" | "meta" | "waiting" | "canplay") => void;

declare global {
  interface Window {
    onSpotifyWebPlaybackSDKReady?: () => void;
    Spotify?: {
      Player: new (opts: {
        name: string;
        getOAuthToken: (cb: (t: string) => void) => void;
        volume: number;
      }) => SpotifyPlayerHandle;
    };
  }
}

interface SpotifyPlayerHandle {
  connect: () => Promise<boolean>;
  disconnect: () => void;
  addListener: (ev: string, cb: (arg: never) => void) => boolean;
  removeListener: (ev: string) => void;
  getCurrentState: () => Promise<SpotifyState | null>;
  setVolume: (v: number) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  togglePlay: () => Promise<void>;
  seek: (ms: number) => Promise<void>;
  activateElement: () => Promise<void>;
}

interface SpotifyState {
  paused: boolean;
  position: number;
  duration: number;
  track_window?: { current_track?: { uri?: string } };
}

export function redirectUri(): string {
  return `${window.location.origin}/`;
}

export function getSpotifyClientId(): string {
  return localStorage.getItem(CLIENT_LS) || "";
}

export function setSpotifyClientId(id: string) {
  const t = id.trim();
  if (t) localStorage.setItem(CLIENT_LS, t);
  else localStorage.removeItem(CLIENT_LS);
}

function readTokens(): Tokens | null {
  try {
    const raw = localStorage.getItem(TOKEN_LS);
    if (!raw) return null;
    return JSON.parse(raw) as Tokens;
  } catch {
    return null;
  }
}

function writeTokens(tokens: Tokens | null) {
  if (!tokens) localStorage.removeItem(TOKEN_LS);
  else localStorage.setItem(TOKEN_LS, JSON.stringify(tokens));
}

export function isSpotifyAuthed(): boolean {
  return Boolean(readTokens()?.refresh || readTokens()?.access);
}

function randomString(len = 64): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return [...bytes].map((b) => chars[b % chars.length]).join("");
}

async function challenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier);
  const hash = await crypto.subtle.digest("SHA-256", data);
  const bytes = new Uint8Array(hash);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function beginSpotifyLogin(): Promise<void> {
  const clientId = getSpotifyClientId();
  if (!clientId) throw new Error("Add a Spotify Client ID first.");
  const verifier = randomString(64);
  sessionStorage.setItem(VERIFY_LS, verifier);
  const ch = await challenge(verifier);
  const url = new URL("https://accounts.spotify.com/authorize");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", redirectUri());
  url.searchParams.set("scope", SCOPES);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("code_challenge", ch);
  url.searchParams.set("state", randomString(16));
  window.location.assign(url.toString());
}

async function tokenRequest(body: Record<string, string>): Promise<Tokens> {
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
  });
  const json = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };
  if (!res.ok || !json.access_token) {
    throw new Error(json.error_description || json.error || "Spotify token failed");
  }
  const prev = readTokens();
  return {
    access: json.access_token,
    refresh: json.refresh_token || prev?.refresh || "",
    expires: Date.now() + (json.expires_in || 3600) * 1000 - 30_000,
  };
}

export async function handleSpotifyRedirect(): Promise<boolean> {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const err = params.get("error");
  if (!code && !err) return false;
  window.history.replaceState({}, "", window.location.pathname || "/");
  if (err) throw new Error(err);
  const clientId = getSpotifyClientId();
  const verifier = sessionStorage.getItem(VERIFY_LS) || "";
  sessionStorage.removeItem(VERIFY_LS);
  const tokens = await tokenRequest({
    grant_type: "authorization_code",
    code: code || "",
    redirect_uri: redirectUri(),
    client_id: clientId,
    code_verifier: verifier,
  });
  writeTokens(tokens);
  return true;
}

export async function getAccessToken(): Promise<string | null> {
  const tokens = readTokens();
  if (!tokens) return null;
  if (tokens.access && Date.now() < tokens.expires) return tokens.access;
  if (!tokens.refresh) return null;
  const clientId = getSpotifyClientId();
  try {
    const next = await tokenRequest({
      grant_type: "refresh_token",
      refresh_token: tokens.refresh,
      client_id: clientId,
    });
    writeTokens(next);
    return next.access;
  } catch {
    writeTokens(null);
    return null;
  }
}

export function logoutSpotify() {
  writeTokens(null);
  spotify.stop();
  spotify.disconnectPlayer();
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getAccessToken();
  if (!token) throw new Error("Not connected to Spotify");
  const res = await fetch(`https://api.spotify.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  if (res.status === 204) return undefined as T;
  const json = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(json.error?.message || `Spotify ${res.status}`);
  return json;
}

export async function fetchSpotifyProfile(): Promise<Profile | null> {
  try {
    const me = await api<{ display_name?: string; id: string; product?: string }>("/me");
    return { name: me.display_name || me.id, product: me.product || "unknown", id: me.id };
  } catch {
    return null;
  }
}

export function isSpotifyPremium(profile: Profile | null): boolean {
  return profile?.product === "premium";
}

interface SpotifyApiTrack {
  id: string;
  name: string;
  uri: string;
  duration_ms: number;
  preview_url?: string | null;
  artists?: { name: string }[];
  album?: { name?: string; images?: { url: string }[] };
}

export async function searchSpotify(term: string): Promise<Track[]> {
  if (!term.trim() || !(await getAccessToken())) return [];
  const json = await api<{ tracks?: { items?: SpotifyApiTrack[] } }>(
    `/search?type=track&limit=30&q=${encodeURIComponent(term)}`,
  );
  return (json.tracks?.items ?? []).map((row) => {
    const artist = row.artists?.map((a) => a.name).join(", ") || "Unknown artist";
    return {
      id: `sp-${row.id}`,
      title: row.name,
      artist,
      album: row.album?.name,
      duration: row.duration_ms / 1000,
      cover: row.album?.images?.[0]?.url || row.album?.images?.[1]?.url,
      urls: row.preview_url ? [row.preview_url] : [],
      source: "song" as const,
      spotifyUri: row.uri,
      youtubeQuery: `${artist} ${row.name} official audio`,
      license: "Full audio via Spotify",
    };
  });
}

class SpotifyBridge {
  private player: SpotifyPlayerHandle | null = null;
  private deviceId: string | null = null;
  private handlers = new Set<Handler>();
  private poll: number | null = null;
  private sdkReady: Promise<void> | null = null;
  private lastUri = "";
  private endedFor = "";
  active = false;

  on(fn: Handler): () => void {
    this.handlers.add(fn);
    return () => this.handlers.delete(fn);
  }

  private emit(event: Parameters<Handler>[0]) {
    this.handlers.forEach((fn) => fn(event));
  }

  private loadSdk(): Promise<void> {
    if (window.Spotify?.Player) return Promise.resolve();
    if (this.sdkReady) return this.sdkReady;
    this.sdkReady = new Promise((resolve, reject) => {
      const prev = window.onSpotifyWebPlaybackSDKReady;
      window.onSpotifyWebPlaybackSDKReady = () => {
        prev?.();
        resolve();
      };
      if (!document.querySelector('script[src="https://sdk.scdn.co/spotify-player.js"]')) {
        const s = document.createElement("script");
        s.src = "https://sdk.scdn.co/spotify-player.js";
        s.onerror = () => reject(new Error("Spotify SDK failed to load"));
        document.head.appendChild(s);
      }
      window.setTimeout(() => {
        if (window.Spotify?.Player) resolve();
      }, 5000);
    });
    return this.sdkReady;
  }

  async ensurePlayer(): Promise<void> {
    if (this.player && this.deviceId) return;
    const token = await getAccessToken();
    if (!token) throw new Error("Connect Spotify first");
    await this.loadSdk();
    if (!window.Spotify) throw new Error("Spotify SDK missing");
    if (this.player && !this.deviceId) {
      await waitFor(() => Boolean(this.deviceId), 8000);
      return;
    }
    this.player = new window.Spotify.Player({
      name: "Musica",
      getOAuthToken: (cb) => {
        void getAccessToken().then((t) => cb(t || ""));
      },
      volume: 0.86,
    });
    this.player.addListener("ready", ((e: { device_id: string }) => {
      this.deviceId = e.device_id;
    }) as (arg: never) => void);
    this.player.addListener("not_ready", (() => {
      this.deviceId = null;
    }) as (arg: never) => void);
    this.player.addListener("player_state_changed", ((state: SpotifyState | null) => {
      if (!state) return;
      this.active = true;
      if (state.paused) this.emit("pause");
      else this.emit("playing");
      this.emit("time");
      if (!state.paused && state.duration > 0 && state.position >= state.duration - 800) {
        /* near end — ended fires via poll */
      }
    }) as (arg: never) => void);
    this.player.addListener("initialization_error", (() => this.emit("error")) as (arg: never) => void);
    this.player.addListener("authentication_error", (() => this.emit("error")) as (arg: never) => void);
    this.player.addListener("account_error", (() => this.emit("error")) as (arg: never) => void);
    this.player.addListener("playback_error", (() => this.emit("error")) as (arg: never) => void);
    const ok = await this.player.connect();
    if (!ok) throw new Error("Could not start the Spotify player");
    await waitFor(() => Boolean(this.deviceId), 10000);
    this.startPoll();
  }

  private startPoll() {
    if (this.poll != null) return;
    this.poll = window.setInterval(() => {
      if (!this.active || !this.player) return;
      void this.player.getCurrentState().then((state) => {
        if (!state) return;
        this.emit("time");
        if (state.paused && state.duration > 2000 && state.position >= state.duration - 1200) {
          if (this.lastUri && this.endedFor !== this.lastUri) {
            this.endedFor = this.lastUri;
            this.emit("ended");
          }
        }
      });
    }, 500);
  }

  get currentTime() {
    return this._pos / 1000;
  }

  get duration() {
    return this._dur / 1000;
  }

  get paused() {
    return this._paused;
  }

  private _pos = 0;
  private _dur = 0;
  private _paused = true;

  async snapshot() {
    const state = await this.player?.getCurrentState();
    if (!state) return;
    this._pos = state.position;
    this._dur = state.duration;
    this._paused = state.paused;
  }

  async setVolume(v: number) {
    try {
      await this.player?.setVolume(Math.min(1, Math.max(0, v)));
    } catch {
      /* ignore */
    }
  }

  async seek(t: number) {
    await this.player?.seek(Math.max(0, t) * 1000);
    this._pos = t * 1000;
  }

  async pause() {
    await this.player?.pause();
    this._paused = true;
  }

  async play() {
    await this.player?.resume();
    this._paused = false;
  }

  stop() {
    this.active = false;
    this.lastUri = "";
    void this.player?.pause();
  }

  disconnectPlayer() {
    this.stop();
    try {
      this.player?.disconnect();
    } catch {
      /* ignore */
    }
    this.player = null;
    this.deviceId = null;
  }

  async loadAndPlay(uri: string, volume: number): Promise<void> {
    await this.ensurePlayer();
    if (!this.deviceId) throw new Error("Spotify device not ready");
    try {
      await this.player?.activateElement();
    } catch {
      /* some browsers */
    }
    this.active = true;
    this.lastUri = uri;
    this.endedFor = "";
    await this.setVolume(volume);
    this.emit("waiting");
    await api(`/me/player/play?device_id=${encodeURIComponent(this.deviceId)}`, {
      method: "PUT",
      body: JSON.stringify({ uris: [uri] }),
    });
    this._paused = false;
    this.emit("playing");
    this.startPoll();
    window.setTimeout(() => void this.snapshot(), 400);
  }
}

function waitFor(ok: () => boolean, ms: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = () => {
      if (ok()) return resolve();
      if (Date.now() - start > ms) return reject(new Error("timeout"));
      window.setTimeout(tick, 80);
    };
    tick();
  });
}

export const spotify = new SpotifyBridge();

export function canPlaySpotifyAudio(profile: Profile | null): boolean {
  return Boolean(isSpotifyAuthed() && isSpotifyPremium(profile));
}

// Keep snapshot fields fresh when the store polls time events
spotify.on((event) => {
  if (event === "time" || event === "playing" || event === "pause") void spotify.snapshot();
});
