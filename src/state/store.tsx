import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CATALOG_MAP, PLAYLISTS, PLAYLIST_MAP, RADIO_MAP } from "../data/catalog";
import { idbAll, idbDelete, idbPut } from "../lib/idb";
import { readAudioTags, readDuration } from "../lib/id3";
import { engine } from "../lib/engine";
import { shuffleInPlace, uid } from "../lib/format";
import {
  canPlaySpotifyAudio,
  fetchSpotifyProfile,
  handleSpotifyRedirect,
  isSpotifyAuthed,
  spotify,
} from "../lib/spotify";
import { isYoutubeTrack, resolveYoutubeId, youtube } from "../lib/youtube";
import type { Playlist, RepeatMode, Toast, Track, View } from "../types";

const LS_KEY = "musica-library-v1";

interface PersistShape {
  liked: string[];
  recents: Track[];
  extra: Record<string, Track>;
  playlists: Playlist[];
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
}

function loadPersist(): PersistShape {
  const empty: PersistShape = {
    liked: [],
    recents: [],
    extra: {},
    playlists: [],
    volume: 0.86,
    shuffle: false,
    repeat: "off",
  };
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return empty;
    return { ...empty, ...JSON.parse(raw) };
  } catch {
    return empty;
  }
}

function resolveKnown(id: string, extra: Record<string, Track>): Track | undefined {
  return CATALOG_MAP[id] || RADIO_MAP[id] || extra[id];
}

interface Store {
  view: View;
  go: (view: View) => void;
  search: string;
  setSearch: (q: string) => void;

  current: Track | null;
  queue: Track[];
  index: number;
  playing: boolean;
  buffering: boolean;
  progress: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  nowOpen: boolean;
  queueOpen: boolean;
  setNowOpen: (v: boolean) => void;
  setQueueOpen: (v: boolean) => void;

  liked: Set<string>;
  recents: Track[];
  extra: Record<string, Track>;
  playlists: Playlist[];
  localTracks: Track[];
  toasts: Toast[];

  playTrack: (track: Track, context?: Track[]) => void;
  playIds: (ids: string[], startId?: string) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (t: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  toggleLike: (track: Track) => void;
  addNext: (track: Track) => void;
  addQueue: (track: Track) => void;
  playQueueIndex: (i: number) => void;
  removeQueueIndex: (i: number) => void;
  createPlaylist: (title: string) => Playlist;
  renamePlaylist: (id: string, title: string) => void;
  deletePlaylist: (id: string) => void;
  addToPlaylist: (playlistId: string, track: Track) => void;
  removeFromPlaylist: (playlistId: string, trackId: string) => void;
  importFiles: (files: FileList | File[]) => Promise<void>;
  removeLocal: (id: string) => void;
  toast: (message: string) => void;
  dismissToast: (id: number) => void;
  lookup: (id: string) => Track | undefined;
  playlistTracks: (playlist: Playlist) => Track[];
  usingYoutube: boolean;
  usingSpotify: boolean;
  spotifyReady: boolean;
  spotifyPremium: boolean;
  spotifyName: string;
  refreshSpotify: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const persist = useRef(loadPersist());
  const [view, setView] = useState<View>({ name: "home" });
  const [search, setSearch] = useState("");
  const [current, setCurrent] = useState<Track | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVol] = useState(persist.current.volume);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(persist.current.shuffle);
  const [repeat, setRepeat] = useState<RepeatMode>(persist.current.repeat);
  const [nowOpen, setNowOpen] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [liked, setLiked] = useState<Set<string>>(() => new Set(persist.current.liked));
  const [recents, setRecents] = useState<Track[]>(persist.current.recents);
  const [extra, setExtra] = useState<Record<string, Track>>(persist.current.extra);
  const [playlists, setPlaylists] = useState<Playlist[]>(persist.current.playlists);
  const [localTracks, setLocalTracks] = useState<Track[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [usingYoutube, setUsingYoutube] = useState(false);
  const [usingSpotify, setUsingSpotify] = useState(false);
  const [spotifyReady, setSpotifyReady] = useState(isSpotifyAuthed);
  const [spotifyPremium, setSpotifyPremium] = useState(false);
  const [spotifyName, setSpotifyName] = useState("");

  const queueRef = useRef(queue);
  const indexRef = useRef(index);
  const repeatRef = useRef(repeat);
  const currentRef = useRef(current);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);
  const loadGen = useRef(0);
  const spotifyPremiumRef = useRef(false);
  queueRef.current = queue;
  indexRef.current = index;
  repeatRef.current = repeat;
  currentRef.current = current;
  volumeRef.current = volume;
  mutedRef.current = muted;
  spotifyPremiumRef.current = spotifyPremium;

  useEffect(() => {
    const data: PersistShape = {
      liked: [...liked],
      recents: recents.slice(0, 40).map((t) =>
        t.source === "local" ? { ...t, urls: [] } : t,
      ),
      extra: Object.fromEntries(
        Object.entries(extra)
          .filter(([, t]) => t.source !== "local")
          .slice(-200),
      ),
      playlists,
      volume,
      shuffle,
      repeat,
    };
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  }, [liked, recents, extra, playlists, volume, shuffle, repeat]);

  useEffect(() => {
    const v = muted ? 0 : volume;
    engine.setVolume(v);
    youtube.setVolume(v);
    void spotify.setVolume(v);
  }, [volume, muted]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const rows = await idbAll();
      if (cancelled) return;
      const tracks: Track[] = rows.map((r) => ({
        id: r.id,
        title: r.title,
        artist: r.artist,
        album: r.album,
        genre: r.genre,
        duration: r.duration,
        cover: r.cover,
        urls: [URL.createObjectURL(r.blob)],
        source: "local",
        license: "Your file",
      }));
      setLocalTracks(tracks);
      setExtra((prev) => {
        const next = { ...prev };
        for (const t of tracks) next[t.id] = t;
        return next;
      });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const toast = useCallback((message: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-4), { id, message }]);
    window.setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const refreshSpotify = useCallback(async () => {
    if (!isSpotifyAuthed()) {
      setSpotifyReady(false);
      setSpotifyPremium(false);
      setSpotifyName("");
      return;
    }
    const profile = await fetchSpotifyProfile();
    setSpotifyReady(Boolean(profile));
    setSpotifyPremium(canPlaySpotifyAudio(profile));
    setSpotifyName(profile?.name || "");
    if (canPlaySpotifyAudio(profile)) {
      try {
        await spotify.ensurePlayer();
      } catch {
        /* starts on first play */
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const redirected = await handleSpotifyRedirect();
        if (cancelled) return;
        if (redirected) setSpotifyReady(true);
      } catch (err) {
        if (!cancelled) toast((err as Error).message || "Spotify login failed");
      }
      if (!cancelled) await refreshSpotify();
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshSpotify, toast]);

  const remember = useCallback((track: Track) => {
    setRecents((prev) => [track, ...prev.filter((t) => t.id !== track.id)].slice(0, 40));
    if (track.source !== "catalog" && track.source !== "radio") {
      setExtra((prev) => ({ ...prev, [track.id]: track }));
    }
  }, []);

  const start = useCallback(
    async (track: Track, list: Track[], at: number) => {
      const gen = ++loadGen.current;
      setCurrent(track);
      setQueue(list);
      setIndex(at);
      setProgress(0);
      setDuration(track.live ? 0 : track.duration ?? 0);
      setBuffering(true);
      setPlaying(false);
      remember(track);
      const vol = mutedRef.current ? 0 : volumeRef.current;
      const markPlaying = (t: Track, durationHint: number) => {
        if ("mediaSession" in navigator) {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: t.title,
            artist: t.artist,
            album: t.album || (t.live ? "Live" : "Musica"),
            artwork: t.cover ? [{ src: t.cover, sizes: "512x512", type: "image/jpeg" }] : [],
          });
          navigator.mediaSession.playbackState = "playing";
        }
        setDuration(t.live ? 0 : durationHint || t.duration || 0);
      };
      try {
        if (track.spotifyUri && spotifyPremiumRef.current) {
          youtube.stop();
          engine.pause();
          setUsingYoutube(false);
          setUsingSpotify(true);
          await spotify.loadAndPlay(track.spotifyUri, vol);
          if (gen !== loadGen.current) return;
          setBuffering(false);
          setPlaying(true);
          markPlaying({ ...track, preview: false }, track.duration || 0);
          return;
        }

        spotify.stop();
        setUsingSpotify(false);

        if (isYoutubeTrack(track)) {
          engine.pause();
          try {
            const videoId = await resolveYoutubeId(track);
            if (gen !== loadGen.current) return;
            if (videoId) {
              const nextTrack = { ...track, youtubeId: videoId, preview: false };
              setCurrent(nextTrack);
              setUsingYoutube(true);
              await youtube.loadAndPlay(videoId, vol);
              if (gen !== loadGen.current) return;
              setBuffering(false);
              setPlaying(true);
              markPlaying(nextTrack, youtube.duration || track.duration || 0);
              return;
            }
          } catch {
            /* fall through to preview */
          }
          youtube.stop();
          setUsingYoutube(false);
          if (track.urls.length) {
            const preview = { ...track, preview: true };
            setCurrent(preview);
            await engine.loadAndPlay(track.urls, { cors: false, volume: vol });
            if (gen !== loadGen.current) return;
            setBuffering(false);
            setPlaying(true);
            markPlaying(preview, engine.duration || 30);
            toast("Playing a 30-second preview. Connect Spotify Premium for full audio.");
            return;
          }
          throw new Error("no source");
        }

        youtube.stop();
        setUsingYoutube(false);
        const cors = track.source === "local" || track.source === "catalog" || track.source === "archive";
        await engine.loadAndPlay(track.urls, { cors, volume: vol });
        if (gen !== loadGen.current) return;
        setBuffering(false);
        setPlaying(true);
        markPlaying(track, engine.duration || track.duration || 0);
      } catch {
        if (gen !== loadGen.current) return;
        setBuffering(false);
        setPlaying(false);
        setUsingYoutube(false);
        setUsingSpotify(false);
        toast(`Couldn’t play “${track.title}”. Skipping.`);
        window.setTimeout(() => {
          if (gen === loadGen.current) nextRef.current();
        }, 400);
      }
    },
    [remember, toast],
  );

  const nextRef = useRef<() => void>(() => undefined);

  const next = useCallback(() => {
    const q = queueRef.current;
    const i = indexRef.current;
    if (!q.length) return;
    if (repeatRef.current === "one" && q[i]) {
      void start(q[i], q, i);
      return;
    }
    const ni = i + 1;
    if (ni < q.length) {
      void start(q[ni], q, ni);
      return;
    }
    if (repeatRef.current === "all") {
      void start(q[0], q, 0);
      return;
    }
    setPlaying(false);
    engine.pause();
    youtube.pause();
    void spotify.pause();
  }, [start]);

  nextRef.current = next;

  const prev = useCallback(() => {
    const t = spotify.active ? spotify.currentTime : youtube.active ? youtube.currentTime : engine.currentTime;
    if (t > 3) {
      if (spotify.active) void spotify.seek(0);
      else if (youtube.active) youtube.seek(0);
      else engine.seek(0);
      setProgress(0);
      return;
    }
    const q = queueRef.current;
    const i = indexRef.current;
    if (!q.length) return;
    const pi = i - 1;
    if (pi >= 0) void start(q[pi], q, pi);
    else engine.seek(0);
  }, [start]);

  useEffect(() => {
    const offAudio = engine.on((event) => {
      if (youtube.active || spotify.active) return;
      if (event === "time") {
        setProgress(engine.currentTime);
        const d = engine.duration;
        if (d) setDuration(d);
      }
      if (event === "meta") {
        const d = engine.duration;
        if (d) setDuration(d);
      }
      if (event === "ended") nextRef.current();
      if (event === "playing") {
        setPlaying(true);
        setBuffering(false);
      }
      if (event === "pause") setPlaying(false);
      if (event === "waiting") setBuffering(true);
      if (event === "canplay") setBuffering(false);
    });
    const offYt = youtube.on((event) => {
      if (event === "time") {
        setProgress(youtube.currentTime);
        const d = youtube.duration;
        if (d) setDuration(d);
      }
      if (event === "ended") nextRef.current();
      if (event === "playing") {
        setPlaying(true);
        setBuffering(false);
        setUsingYoutube(true);
      }
      if (event === "pause") setPlaying(false);
      if (event === "waiting") setBuffering(true);
      if (event === "canplay") setBuffering(false);
      if (event === "error") {
        const track = currentRef.current;
        if (track?.urls.length) {
          youtube.stop();
          setUsingYoutube(false);
          void engine
            .loadAndPlay(track.urls, { cors: false, volume: mutedRef.current ? 0 : volumeRef.current })
            .then(() => {
              setCurrent({ ...track, preview: true });
              setPlaying(true);
              setBuffering(false);
              toast("This video can’t be embedded. Playing a 30-second preview.");
            })
            .catch(() => nextRef.current());
        } else {
          toast("This video can’t be embedded.");
          nextRef.current();
        }
      }
    });
    const offSp = spotify.on((event) => {
      if (event === "time") {
        setProgress(spotify.currentTime);
        const d = spotify.duration;
        if (d) setDuration(d);
      }
      if (event === "ended") nextRef.current();
      if (event === "playing") {
        setPlaying(true);
        setBuffering(false);
        setUsingSpotify(true);
        setUsingYoutube(false);
      }
      if (event === "pause") setPlaying(false);
      if (event === "waiting") setBuffering(true);
      if (event === "error") {
        const track = currentRef.current;
        toast("Spotify couldn’t play that track. Need Premium on this account.");
        if (track?.urls.length) {
          spotify.stop();
          setUsingSpotify(false);
          void engine
            .loadAndPlay(track.urls, { cors: false, volume: mutedRef.current ? 0 : volumeRef.current })
            .then(() => {
              setCurrent({ ...track, preview: true });
              setPlaying(true);
              setBuffering(false);
            })
            .catch(() => nextRef.current());
        }
      }
    });
    return () => {
      offAudio();
      offYt();
      offSp();
    };
  }, [toast]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.setActionHandler("play", () => {
      if (spotify.active) void spotify.play();
      else if (youtube.active) void youtube.play();
      else void engine.play();
      setPlaying(true);
    });
    navigator.mediaSession.setActionHandler("pause", () => {
      if (spotify.active) void spotify.pause();
      else if (youtube.active) youtube.pause();
      else engine.pause();
      setPlaying(false);
    });
    navigator.mediaSession.setActionHandler("previoustrack", () => prev());
    navigator.mediaSession.setActionHandler("nexttrack", () => next());
    navigator.mediaSession.setActionHandler("seekto", (e) => {
      if (typeof e.seekTime === "number") {
        if (spotify.active) void spotify.seek(e.seekTime);
        else if (youtube.active) youtube.seek(e.seekTime);
        else engine.seek(e.seekTime);
        setProgress(e.seekTime);
      }
    });
  }, [next, prev]);

  const playTrack = useCallback(
    (track: Track, context?: Track[]) => {
      const list = context && context.length ? context : [track];
      const at = Math.max(0, list.findIndex((t) => t.id === track.id));
      const ordered = [...list];
      if (shuffle && ordered.length > 1) {
        const rest = ordered.filter((t) => t.id !== track.id);
        shuffleInPlace(rest);
        void start(track, [track, ...rest], 0);
        return;
      }
      void start(track, ordered, at === -1 ? 0 : at);
    },
    [shuffle, start],
  );

  const lookup = useCallback(
    (id: string) => resolveKnown(id, extra) || localTracks.find((t) => t.id === id),
    [extra, localTracks],
  );

  const playlistTracks = useCallback(
    (playlist: Playlist) =>
      playlist.trackIds.map((id) => lookup(id)).filter((t): t is Track => Boolean(t)),
    [lookup],
  );

  const playIds = useCallback(
    (ids: string[], startId?: string) => {
      const tracks = ids.map((id) => lookup(id)).filter((t): t is Track => Boolean(t));
      if (!tracks.length) {
        toast("Nothing playable in this list yet.");
        return;
      }
      const first = tracks.find((t) => t.id === startId) ?? tracks[0];
      playTrack(first, tracks);
    },
    [lookup, playTrack, toast],
  );

  const toggle = useCallback(() => {
    if (!currentRef.current) return;
    if (spotify.active) {
      if (spotify.paused) {
        void spotify.play().then(() => setPlaying(true)).catch(() => toast("Playback was blocked."));
      } else {
        void spotify.pause();
        setPlaying(false);
      }
      return;
    }
    if (youtube.active) {
      if (youtube.paused) {
        void youtube.play().then(() => setPlaying(true)).catch(() => toast("Playback was blocked."));
      } else {
        youtube.pause();
        setPlaying(false);
      }
      return;
    }
    if (engine.paused) {
      void engine.play().then(() => setPlaying(true)).catch(() => toast("Playback was blocked."));
    } else {
      engine.pause();
      setPlaying(false);
    }
  }, [toast]);

  const seek = useCallback((t: number) => {
    if (spotify.active) void spotify.seek(t);
    else if (youtube.active) youtube.seek(t);
    else engine.seek(t);
    setProgress(t);
  }, []);

  const setVolume = useCallback((v: number) => {
    setVol(v);
    if (v > 0) setMuted(false);
  }, []);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);

  const toggleShuffle = useCallback(() => {
    setShuffle((s) => {
      const nextS = !s;
      if (nextS && queueRef.current.length > 1) {
        const cur = queueRef.current[indexRef.current];
        const rest = queueRef.current.filter((_, i) => i !== indexRef.current);
        shuffleInPlace(rest);
        if (cur) {
          setQueue([cur, ...rest]);
          setIndex(0);
        }
      }
      return nextS;
    });
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeat((r) => (r === "off" ? "all" : r === "all" ? "one" : "off"));
  }, []);

  const toggleLike = useCallback((track: Track) => {
    setLiked((prev) => {
      const nextS = new Set(prev);
      if (nextS.has(track.id)) nextS.delete(track.id);
      else nextS.add(track.id);
      return nextS;
    });
    setExtra((prev) => ({ ...prev, [track.id]: track }));
  }, []);

  const addNext = useCallback((track: Track) => {
    setQueue((q) => {
      const i = indexRef.current;
      const nextQ = [...q];
      nextQ.splice(i + 1, 0, track);
      return nextQ;
    });
    setExtra((prev) => ({ ...prev, [track.id]: track }));
    toast(`Playing next: ${track.title}`);
  }, [toast]);

  const addQueue = useCallback((track: Track) => {
    setQueue((q) => [...q, track]);
    setExtra((prev) => ({ ...prev, [track.id]: track }));
    toast(`Added to queue: ${track.title}`);
  }, [toast]);

  const playQueueIndex = useCallback(
    (i: number) => {
      const t = queueRef.current[i];
      if (t) void start(t, queueRef.current, i);
    },
    [start],
  );

  const removeQueueIndex = useCallback((i: number) => {
    setQueue((q) => q.filter((_, idx) => idx !== i));
    setIndex((cur) => (i < cur ? cur - 1 : cur));
  }, []);

  const createPlaylist = useCallback((title: string) => {
    const p: Playlist = {
      id: uid("pl"),
      title: title.trim() || "Untitled playlist",
      cover: "/covers/sunday-vinyl.jpg",
      trackIds: [],
      kind: "user",
      createdAt: Date.now(),
    };
    setPlaylists((prev) => [p, ...prev]);
    return p;
  }, []);

  const renamePlaylist = useCallback((id: string, title: string) => {
    setPlaylists((prev) => prev.map((p) => (p.id === id ? { ...p, title } : p)));
  }, []);

  const deletePlaylist = useCallback((id: string) => {
    setPlaylists((prev) => prev.filter((p) => p.id !== id));
    setView((v) => (v.name === "playlist" && v.id === id ? { name: "library" } : v));
  }, []);

  const addToPlaylist = useCallback((playlistId: string, track: Track) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === playlistId && !p.trackIds.includes(track.id)
          ? { ...p, trackIds: [...p.trackIds, track.id] }
          : p,
      ),
    );
    setExtra((prev) => ({ ...prev, [track.id]: track }));
    const name = [...PLAYLISTS, ...playlists].find((p) => p.id === playlistId)?.title;
    toast(`Added to ${name || "playlist"}`);
  }, [playlists, toast]);

  const removeFromPlaylist = useCallback((playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === playlistId ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId) } : p,
      ),
    );
  }, []);

  const importFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = [...files].filter((f) => f.type.startsWith("audio/") || /\.(mp3|wav|flac|ogg|m4a|aac|opus)$/i.test(f.name));
      if (!list.length) {
        toast("Drop audio files to add them.");
        return;
      }
      const imported: Track[] = [];
      for (const file of list) {
        const tags = await readAudioTags(file);
        const duration = await readDuration(file);
        const id = uid("local");
        await idbPut({
          id,
          title: tags.title,
          artist: tags.artist,
          album: tags.album,
          genre: tags.genre,
          duration,
          cover: tags.cover,
          blob: file,
        });
        imported.push({
          id,
          title: tags.title,
          artist: tags.artist,
          album: tags.album,
          genre: tags.genre,
          duration,
          cover: tags.cover,
          urls: [URL.createObjectURL(file)],
          source: "local",
          license: "Your file",
        });
      }
      setLocalTracks((prev) => [...imported, ...prev]);
      setExtra((prev) => {
        const next = { ...prev };
        for (const t of imported) next[t.id] = t;
        return next;
      });
      toast(`Added ${imported.length} track${imported.length === 1 ? "" : "s"} to your library`);
    },
    [toast],
  );

  const removeLocal = useCallback(async (id: string) => {
    await idbDelete(id);
    setLocalTracks((prev) => prev.filter((t) => t.id !== id));
    setLiked((prev) => {
      const n = new Set(prev);
      n.delete(id);
      return n;
    });
  }, []);

  const go = useCallback((v: View) => {
    setView(v);
    if (v.name === "search" && v.q != null) setSearch(v.q);
  }, []);

  const value = useMemo<Store>(
    () => ({
      view,
      go,
      search,
      setSearch,
      current,
      queue,
      index,
      playing,
      buffering,
      progress,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      nowOpen,
      queueOpen,
      setNowOpen,
      setQueueOpen,
      liked,
      recents,
      extra,
      playlists,
      localTracks,
      toasts,
      playTrack,
      playIds,
      toggle,
      next,
      prev,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      toggleLike,
      addNext,
      addQueue,
      playQueueIndex,
      removeQueueIndex,
      createPlaylist,
      renamePlaylist,
      deletePlaylist,
      addToPlaylist,
      removeFromPlaylist,
      importFiles,
      removeLocal,
      toast,
      dismissToast,
      lookup,
      playlistTracks,
      usingYoutube,
      usingSpotify,
      spotifyReady,
      spotifyPremium,
      spotifyName,
      refreshSpotify,
    }),
    [
      view,
      go,
      search,
      current,
      queue,
      index,
      playing,
      buffering,
      progress,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      nowOpen,
      queueOpen,
      liked,
      recents,
      extra,
      playlists,
      localTracks,
      toasts,
      playTrack,
      playIds,
      toggle,
      next,
      prev,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      toggleLike,
      addNext,
      addQueue,
      playQueueIndex,
      removeQueueIndex,
      createPlaylist,
      renamePlaylist,
      deletePlaylist,
      addToPlaylist,
      removeFromPlaylist,
      importFiles,
      removeLocal,
      toast,
      dismissToast,
      lookup,
      playlistTracks,
      usingYoutube,
      usingSpotify,
      spotifyReady,
      spotifyPremium,
      spotifyName,
      refreshSpotify,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside provider");
  return s;
}

export function allEditorial() {
  return { PLAYLISTS, PLAYLIST_MAP };
}
