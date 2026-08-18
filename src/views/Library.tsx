import { useRef } from "react";
import { PlaylistCard, Section, TrackList } from "../components/Media";
import { UploadIcon } from "../components/icons";
import { useStore } from "../state/store";

export function Library() {
  const { liked, lookup, localTracks, playlists, recents, importFiles, removeLocal, createPlaylist, go } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const likedTracks = [...liked].map((id) => lookup(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div>
      <div className="kicker">Library</div>
      <h1 className="page-title">Yours</h1>
      <p className="lede">Liked songs, playlists you made, and files that never leave this browser.</p>
      <div className="row-actions" style={{ marginBottom: 22 }}>
        <button className="btn primary" onClick={() => input.current?.click()}>
          <UploadIcon size={16} /> Add files
        </button>
        <button
          className="btn ghost"
          onClick={() => {
            const p = createPlaylist("Untitled playlist");
            go({ name: "playlist", id: p.id });
          }}
        >
          New playlist
        </button>
        <input
          ref={input}
          type="file"
          accept="audio/*,.mp3,.wav,.flac,.ogg,.m4a,.aac"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) void importFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {playlists.length > 0 && (
        <Section title="Your playlists">
          <div className="grid">
            {playlists.map((p) => (
              <PlaylistCard key={p.id} playlist={p} />
            ))}
          </div>
        </Section>
      )}

      <Section title="Liked songs">
        {likedTracks.length ? (
          <TrackList tracks={likedTracks} />
        ) : (
          <p className="note">Tap the heart on anything — radio included — and it lands here.</p>
        )}
      </Section>

      <Section title="On this device">
        {localTracks.length ? (
          <TrackList tracks={localTracks} onRemove={(t) => void removeLocal(t.id)} />
        ) : (
          <div className="empty">
            <h3>Drop a folder of music</h3>
            <p>MP3, WAV, FLAC, AAC, OGG. Artwork and tags are read locally. Nothing is uploaded.</p>
          </div>
        )}
      </Section>

      {recents.length > 0 && (
        <Section title="Recently played">
          <TrackList tracks={recents.slice(0, 20)} />
        </Section>
      )}
    </div>
  );
}
