import { PlaylistCard, Section, TrackCard } from "../components/Media";
import { CATALOG, GENRES, PLAYLISTS, tracksByGenre } from "../data/catalog";
import { useStore } from "../state/store";

export function Browse() {
  const { go } = useStore();
  return (
    <div>
      <div className="kicker">Browse</div>
      <h1 className="page-title">Moods & genres</h1>
      <p className="lede">Editorial mixes and a royalty-free catalog you can play without an account.</p>

      <Section title="Moods">
        <div className="grid">
          {PLAYLISTS.map((p) => (
            <PlaylistCard key={p.id} playlist={p} />
          ))}
        </div>
      </Section>

      <Section title="Genres">
        <div className="grid tight">
          {GENRES.map((g) => (
            <button
              key={g.id}
              className="genre-tile"
              style={{ background: `linear-gradient(145deg, ${g.color}, #141418)` }}
              onClick={() => go({ name: "genre", id: g.id })}
            >
              {g.title}
            </button>
          ))}
        </div>
      </Section>

      <Section title="All free tracks">
        <div className="grid">
          {CATALOG.map((t) => (
            <TrackCard key={t.id} track={t} context={CATALOG} />
          ))}
        </div>
      </Section>
    </div>
  );
}

export function GenreView({ id }: { id: string }) {
  const tracks = tracksByGenre(id);
  const label = id.replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <div>
      <div className="kicker">Genre</div>
      <h1 className="page-title">{label}</h1>
      {tracks.length === 0 ? (
        <div className="empty">
          <h3>No tracks in this shelf yet</h3>
          <p>Try radio search — thousands of live stations sit behind the search bar.</p>
        </div>
      ) : (
        <div className="grid">
          {tracks.map((t) => (
            <TrackCard key={t.id} track={t} context={tracks} />
          ))}
        </div>
      )}
    </div>
  );
}
