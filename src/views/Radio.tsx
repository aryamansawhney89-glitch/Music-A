import { useState } from "react";
import { Section, StationCard } from "../components/Media";
import { RADIO } from "../data/catalog";
import { searchRadioBrowser } from "../lib/radio";
import { useStore } from "../state/store";
import type { Track } from "../types";

const MOODS = [
  { id: "all", label: "All" },
  { id: "chill", label: "Chill" },
  { id: "jazz", label: "Jazz" },
  { id: "indie", label: "Indie" },
  { id: "electronic", label: "Electronic" },
  { id: "ambient", label: "Ambient" },
  { id: "folk", label: "Folk" },
  { id: "world", label: "World" },
];

export function RadioView() {
  const { toast } = useStore();
  const [mood, setMood] = useState("all");
  const [extra, setExtra] = useState<Track[]>([]);
  const [busy, setBusy] = useState(false);

  const curated =
    mood === "all"
      ? RADIO
      : RADIO.filter((s) => (s.tags ?? []).some((t) => t.toLowerCase().includes(mood)) || s.genre?.toLowerCase().includes(mood));

  async function more() {
    setBusy(true);
    try {
      const rows = await searchRadioBrowser(mood === "all" ? "" : mood, 18);
      setExtra(rows);
    } catch {
      toast("Couldn’t reach radio-browser right now. Curated stations still work.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="kicker">Radio</div>
      <h1 className="page-title">Always on</h1>
      <p className="lede">
        Legal, listener-supported streams — SomaFM, Radio Paradise, KEXP, FIP, NTS — plus the open radio directory.
      </p>
      <div className="row-actions" style={{ marginBottom: 22 }}>
        {MOODS.map((m) => (
          <button key={m.id} className={`btn sm ${mood === m.id ? "primary" : "ghost"}`} onClick={() => setMood(m.id)}>
            {m.label}
          </button>
        ))}
        <button className="btn sm ghost" onClick={() => void more()} disabled={busy}>
          {busy ? "Looking…" : "Find more stations"}
        </button>
      </div>
      <Section title="Hand-picked">
        <div className="grid">
          {curated.map((s) => (
            <StationCard key={s.id} station={s} />
          ))}
        </div>
      </Section>
      {extra.length > 0 && (
        <Section title="From radio-browser">
          <div className="grid">
            {extra.map((s) => (
              <StationCard key={s.id} station={s} />
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
