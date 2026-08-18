import { useEffect, useState } from "react";
import { Cover } from "../components/Cover";
import { TrackList } from "../components/Media";
import { PLAYLIST_MAP } from "../data/catalog";
import { loadArchiveAlbum } from "../lib/archive";
import { useStore } from "../state/store";
import type { Track } from "../types";

export function PlaylistView({ id }: { id: string }) {
  const { playlists, playlistTracks, playIds, renamePlaylist, deletePlaylist, shuffle, toggleShuffle } =
    useStore();
  const playlist = PLAYLIST_MAP[id] || playlists.find((p) => p.id === id);
  if (!playlist) {
    return (
      <div className="empty">
        <h3>Playlist missing</h3>
        <p>It may have been deleted.</p>
      </div>
    );
  }
  const tracks = playlistTracks(playlist);
  const editable = playlist.kind === "user";

  return (
    <div>
      <div className="plist-head">
        <div className="plist-art">
          <Cover src={playlist.cover} title={playlist.title} id={playlist.id} />
        </div>
        <div>
          <div className="kicker">{editable ? "Playlist" : "Editorial mix"}</div>
          {editable ? (
            <h1 className="page-title">
              <input
                value={playlist.title}
                onChange={(e) => renamePlaylist(playlist.id, e.target.value)}
                style={{ all: "unset", width: "100%" }}
              />
            </h1>
          ) : (
            <h1 className="page-title">{playlist.title}</h1>
          )}
          <p className="meta-line">
            {playlist.description || playlist.subtitle} · {tracks.length} tracks
          </p>
          <div className="row-actions">
            <button className="btn primary" onClick={() => playIds(playlist.trackIds)}>
              Play
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                if (!shuffle) toggleShuffle();
                playIds(playlist.trackIds);
              }}
            >
              Shuffle
            </button>
            {editable && (
              <button className="btn ghost" onClick={() => deletePlaylist(playlist.id)}>
                Delete
              </button>
            )}
          </div>
        </div>
      </div>
      <TrackList tracks={tracks} />
    </div>
  );
}

export function AlbumView({ id }: { id: string }) {
  const { playTrack } = useStore();
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "ready"; title: string; creator: string; year?: string; cover: string; description?: string; tracks: Track[] }
  >({ status: "loading" });

  useEffect(() => {
    let live = true;
    setState({ status: "loading" });
    loadArchiveAlbum(id)
      .then((album) => {
        if (live) setState({ status: "ready", ...album });
      })
      .catch((err: Error) => {
        if (live) setState({ status: "error", message: err.message });
      });
    return () => {
      live = false;
    };
  }, [id]);

  if (state.status === "loading") {
    return (
      <div className="empty">
        <h3>Opening album…</h3>
        <p>Fetching metadata from the Internet Archive.</p>
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div className="empty">
        <h3>Couldn’t open this album</h3>
        <p>{state.message}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="plist-head">
        <div className="plist-art">
          <Cover src={state.cover} title={state.title} id={id} />
        </div>
        <div>
          <div className="kicker">Internet Archive</div>
          <h1 className="page-title">{state.title}</h1>
          <p className="meta-line">
            {state.creator}
            {state.year ? ` · ${state.year}` : ""} · {state.tracks.length} tracks
          </p>
          {state.description && <p className="lede">{state.description.slice(0, 280)}</p>}
          <div className="row-actions">
            <button
              className="btn primary"
              disabled={!state.tracks.length}
              onClick={() => state.tracks[0] && playTrack(state.tracks[0], state.tracks)}
            >
              Play album
            </button>
          </div>
        </div>
      </div>
      {state.tracks.length ? <TrackList tracks={state.tracks} /> : <p className="note">No streamable audio files on this item.</p>}
    </div>
  );
}
