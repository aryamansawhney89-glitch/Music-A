import { useEffect, useMemo, useState, type MouseEvent, type ReactNode } from "react";
import { PLAYLISTS } from "../data/catalog";
import { formatTime } from "../lib/format";
import { useStore } from "../state/store";
import type { Playlist, Track } from "../types";
import { Cover, TrackCover } from "./Cover";
import {
  HeartIcon,
  MoreIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  TrashIcon,
} from "./icons";

export function PlayFab({ onClick, playing }: { onClick: (e: MouseEvent) => void; playing?: boolean }) {
  return (
    <button className={`play-fab ${playing ? "show" : ""}`} onClick={onClick} aria-label={playing ? "Pause" : "Play"}>
      {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
    </button>
  );
}

export function PlaylistCard({ playlist }: { playlist: Playlist }) {
  const { go, playIds, current, playing, playlistTracks } = useStore();
  const tracks = playlistTracks(playlist);
  const isThis = Boolean(current && tracks.some((t) => t.id === current.id));
  return (
    <button className="card" onClick={() => go({ name: "playlist", id: playlist.id })}>
      <div className="cover">
        <Cover src={playlist.cover} title={playlist.title} id={playlist.id} />
        <PlayFab
          playing={isThis && playing}
          onClick={(e) => {
            e.stopPropagation();
            playIds(playlist.trackIds);
          }}
        />
      </div>
      <div className="card-title">{playlist.title}</div>
      <div className="card-sub">{playlist.subtitle || `${tracks.length} tracks`}</div>
    </button>
  );
}

export function TrackCard({ track, context }: { track: Track; context?: Track[] }) {
  const { playTrack, current, playing, go } = useStore();
  const active = current?.id === track.id && playing;
  return (
    <button
      className="card"
      onClick={() => {
        if (track.live) playTrack(track, context ?? [track]);
        else playTrack(track, context);
      }}
    >
      <div className="cover">
        <TrackCover track={track} />
        <PlayFab playing={active} onClick={(e) => { e.stopPropagation(); playTrack(track, context); }} />
        {track.live && (
          <span className="live-dot" style={{ position: "absolute", left: 10, top: 10 }}>
            <i /> Live
          </span>
        )}
      </div>
      <div className="card-title">{track.title}</div>
      <div className="card-sub">{track.artist}</div>
    </button>
  );
}

export function StationCard({ station }: { station: Track }) {
  const { playTrack, current, playing, go } = useStore();
  const active = current?.id === station.id && playing;
  return (
    <button
      className="card"
      onClick={() => {
        playTrack(station);
        go({ name: "radio" });
      }}
    >
      <div className="cover">
        <TrackCover track={station} />
        <PlayFab playing={active} onClick={(e) => { e.stopPropagation(); playTrack(station); }} />
      </div>
      <div className="card-title">{station.title}</div>
      <div className="card-sub">{station.description || station.artist}</div>
    </button>
  );
}

export function Section({
  title,
  action,
  onAction,
  children,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  children: ReactNode;
}) {
  return (
    <section className="section">
      <div className="section-head">
        <h2>{title}</h2>
        {action && (
          <button type="button" onClick={onAction}>
            {action}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

interface MenuState {
  x: number;
  y: number;
  track: Track;
}

export function TrackList({
  tracks,
  showAlbum = true,
  onRemove,
}: {
  tracks: Track[];
  showAlbum?: boolean;
  onRemove?: (track: Track) => void;
}) {
  const {
    playTrack,
    current,
    playing,
    liked,
    toggleLike,
    addNext,
    addQueue,
    playlists,
    addToPlaylist,
    createPlaylist,
    go,
  } = useStore();
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!menu) return;
    const close = () => {
      setMenu(null);
      setAdding(false);
    };
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [menu]);

  const userLists = useMemo(() => playlists.filter((p) => p.kind === "user"), [playlists]);

  return (
    <>
      <table className="track-table">
        <thead>
          <tr>
            <th className="idx">#</th>
            <th>Title</th>
            {showAlbum && <th>Album</th>}
            <th></th>
            <th style={{ textAlign: "right" }}>Time</th>
          </tr>
        </thead>
        <tbody>
          {tracks.map((track, i) => {
            const active = current?.id === track.id;
            return (
              <tr
                key={track.id + i}
                className={`track-row ${active ? "playing" : ""}`}
                onClick={() => playTrack(track, tracks)}
                onDoubleClick={() => playTrack(track, tracks)}
              >
                <td className="idx">
                  {active && playing ? (
                    <span className="eq" aria-hidden>
                      <span /><span /><span />
                    </span>
                  ) : (
                    i + 1
                  )}
                </td>
                <td>
                  <div className="t-main">
                    <div className="mini">
                      <TrackCover track={track} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="t-title">{track.title}</div>
                      <div className="t-sub">
                        {track.live && <span className="live-dot" style={{ marginRight: 8 }}><i />Live</span>}
                        {track.source === "song" && (
                          <span className={`pill ${track.spotifyUri ? "sp" : "yt"}`}>
                            {track.spotifyUri ? "Full" : "Song"}
                          </span>
                        )}
                        {track.artist}
                      </div>
                    </div>
                  </div>
                </td>
                {showAlbum && <td className="t-album">{track.album || "—"}</td>}
                <td>
                  <div className="row-ops">
                    <button
                      className={`icon-btn heart ${liked.has(track.id) ? "on" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLike(track);
                      }}
                      aria-label="Like"
                    >
                      <HeartIcon size={16} filled={liked.has(track.id)} />
                    </button>
                    <button
                      className="icon-btn"
                      aria-label="More"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAdding(false);
                        setMenu({ x: e.clientX, y: e.clientY, track });
                      }}
                    >
                      <MoreIcon size={16} />
                    </button>
                  </div>
                </td>
                <td className="t-time">{track.live ? "Live" : formatTime(track.duration)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {menu && (
        <div
          className="menu"
          style={{
            left: Math.min(menu.x, window.innerWidth - 220),
            top: Math.min(menu.y, window.innerHeight - 280),
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button onClick={() => { playTrack(menu.track, tracks); setMenu(null); }}>Play</button>
          <button onClick={() => { addNext(menu.track); setMenu(null); }}>Play next</button>
          <button onClick={() => { addQueue(menu.track); setMenu(null); }}>Add to queue</button>
          <button onClick={() => { toggleLike(menu.track); setMenu(null); }}>
            {liked.has(menu.track.id) ? "Remove from liked" : "Add to liked"}
          </button>
          <div className="sep" />
          <button onClick={() => setAdding((v) => !v)}>
            <PlusIcon size={14} /> Add to playlist
          </button>
          {adding && (
            <>
              <button
                onClick={() => {
                  const p = createPlaylist("New playlist");
                  addToPlaylist(p.id, menu.track);
                  setMenu(null);
                  go({ name: "playlist", id: p.id });
                }}
              >
                New playlist
              </button>
              {userLists.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    addToPlaylist(p.id, menu.track);
                    setMenu(null);
                  }}
                >
                  {p.title}
                </button>
              ))}
              {PLAYLISTS.length === 0 && null}
            </>
          )}
          {onRemove && (
            <>
              <div className="sep" />
              <button onClick={() => { onRemove(menu.track); setMenu(null); }}>
                <TrashIcon size={14} /> Remove
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
