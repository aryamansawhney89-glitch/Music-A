import { useEffect, useRef } from "react";
import { engine } from "../lib/engine";
import { formatTime } from "../lib/format";
import { useStore } from "../state/store";
import { TrackCover } from "./Cover";
import {
  CloseIcon,
  HeartIcon,
  MuteIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  QueueIcon,
  RepeatIcon,
  ShuffleIcon,
  VolumeIcon,
} from "./icons";

function useMiniBands(playing: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = ref.current;
      if (el) {
        const bars = engine.getBands(5);
        const children = el.children;
        for (let i = 0; i < children.length; i++) {
          const n = bars[i] || (playing ? 0.15 + Math.abs(Math.sin(Date.now() / 180 + i)) * 0.35 : 0.08);
          (children[i] as HTMLElement).style.height = `${Math.max(3, n * 16)}px`;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  return ref;
}

export function PlayerBar() {
  const {
    current,
    playing,
    buffering,
    progress,
    duration,
    volume,
    muted,
    shuffle,
    repeat,
    liked,
    toggle,
    next,
    prev,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleLike,
    setNowOpen,
    setQueueOpen,
    queueOpen,
    usingYoutube,
    usingSpotify,
  } = useStore();
  const bands = useMiniBands(Boolean(playing && current));

  if (!current) {
    return (
      <footer className="player">
        <div className="now">
          <div className="now-txt">
            <div className="t-title">Nothing playing</div>
            <div className="t-sub">Pick a playlist, a station, or drop your own files.</div>
          </div>
        </div>
        <div />
        <div />
      </footer>
    );
  }

  const max = current.live ? 0 : duration || current.duration || 0;

  return (
    <footer className="player">
      <div className="now">
        <button className="now-art" onClick={() => setNowOpen(true)} aria-label="Open now playing">
          <TrackCover track={current} />
        </button>
        <div className="now-txt">
          <div className="t-title" onClick={() => setNowOpen(true)}>
            {current.title}
          </div>
          <div className="t-sub">
            {current.live && (
              <span className="live-dot" style={{ marginRight: 8 }}>
                <i />
                Live
              </span>
            )}
            {current.preview && <span className="pill">Preview</span>}
            {usingSpotify && !current.preview && <span className="pill sp">Spotify</span>}
            {usingYoutube && !current.preview && <span className="pill yt">YouTube</span>}
            {current.artist}
          </div>
        </div>
        <button className={`icon-btn heart ${liked.has(current.id) ? "on" : ""}`} onClick={() => toggleLike(current)}>
          <HeartIcon size={18} filled={liked.has(current.id)} />
        </button>
        <button className="ctrl big mobile-play" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
          {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
        </button>
      </div>

      <div className="controls">
        <div className="ctrl-row">
          <button className={`ctrl ${shuffle ? "on" : ""}`} onClick={toggleShuffle} aria-label="Shuffle">
            <ShuffleIcon size={16} />
          </button>
          <button className="ctrl" onClick={prev} aria-label="Previous">
            <PrevIcon size={18} />
          </button>
          <button className="ctrl big" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
          </button>
          <button className="ctrl" onClick={next} aria-label="Next">
            <NextIcon size={18} />
          </button>
          <button className={`ctrl ${repeat !== "off" ? "on" : ""}`} onClick={cycleRepeat} aria-label="Repeat">
            <RepeatIcon size={16} />
            {repeat === "one" && <span style={{ fontSize: 9, marginLeft: -2 }}>1</span>}
          </button>
        </div>
        <div className="seek">
          <span>{current.live ? "live" : formatTime(progress)}</span>
          <input
            className="range"
            type="range"
            min={0}
            max={max || 0}
            step={0.1}
            value={current.live ? 0 : Math.min(progress, max || 0)}
            disabled={current.live || !max}
            onChange={(e) => seek(Number(e.target.value))}
            style={{
              background: max
                ? `linear-gradient(90deg, #e0a36a ${(progress / max) * 100}%, #2b2b33 ${(progress / max) * 100}%)`
                : undefined,
            }}
          />
          <span>{current.live ? "∞" : formatTime(max)}</span>
        </div>
        {buffering && <span className="sr">Buffering</span>}
      </div>

      <div className="right-ops">
        <div className="mini-eq" ref={bands} aria-hidden>
          <i /><i /><i /><i /><i />
        </div>
        <button className={`ctrl ${queueOpen ? "on" : ""}`} onClick={() => setQueueOpen(!queueOpen)} aria-label="Queue">
          <QueueIcon size={18} />
        </button>
        <button className="ctrl" onClick={toggleMute} aria-label="Mute">
          {muted || volume === 0 ? <MuteIcon size={18} /> : <VolumeIcon size={18} />}
        </button>
        <input
          className="range vol"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={muted ? 0 : volume}
          onChange={(e) => setVolume(Number(e.target.value))}
        />
      </div>
    </footer>
  );
}

function Visualizer() {
  const ref = useRef<HTMLCanvasElement>(null);
  const isPlaying = useStore().playing;
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const draw = () => {
      const { width, height } = canvas;
      const bands = engine.getBands(40);
      ctx.clearRect(0, 0, width, height);
      const w = width / bands.length;
      bands.forEach((b, i) => {
        const fallback = isPlaying ? 0.12 + Math.abs(Math.sin(Date.now() / 240 + i * 0.35)) * 0.28 : 0.04;
        const v = Math.max(b, b === 0 ? fallback : 0);
        const h = Math.max(2, v * height);
        const x = i * w;
        const g = ctx.createLinearGradient(0, height - h, 0, height);
        g.addColorStop(0, "#e0a36a");
        g.addColorStop(1, "#c084fc");
        ctx.fillStyle = g;
        ctx.fillRect(x + 2, height - h, Math.max(2, w - 4), h);
      });
      raf = requestAnimationFrame(draw);
    };
    const ro = new ResizeObserver(() => {
      canvas.width = canvas.clientWidth * devicePixelRatio;
      canvas.height = canvas.clientHeight * devicePixelRatio;
    });
    ro.observe(canvas);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [isPlaying]);
  return <canvas className="viz" ref={ref} />;
}

export function NowPlaying() {
  const {
    current,
    playing,
    progress,
    duration,
    queue,
    index,
    nowOpen,
    setNowOpen,
    toggle,
    next,
    prev,
    seek,
    playQueueIndex,
    liked,
    toggleLike,
  } = useStore();
  if (!nowOpen || !current) return null;
  const max = current.live ? 0 : duration || current.duration || 0;
  const upNext = queue.slice(index + 1, index + 12);

  return (
    <div className="now-full">
      <div className="now-stage">
        <div className="wash" style={{ backgroundImage: current.cover ? `url(${current.cover})` : undefined }} />
        <button className="btn ghost sm close-full" onClick={() => setNowOpen(false)}>
          <CloseIcon size={16} /> Close
        </button>
        <div className="np-cover">
          <TrackCover track={current} />
          <Visualizer />
        </div>
        <div className="np-meta">
          <h2>{current.title}</h2>
          <p>
            {current.artist}
            {current.album ? ` · ${current.album}` : ""}
          </p>
          {current.preview && <p className="note" style={{ marginTop: 8 }}>30-second preview — full playback uses YouTube’s official player when a match is found.</p>}
          {current.license && <p className="note" style={{ marginTop: 8 }}>{current.license}</p>}
        </div>
        <div className="np-controls">
          <div className="seek" style={{ width: "100%", marginBottom: 14 }}>
            <span>{current.live ? "live" : formatTime(progress)}</span>
            <input
              className="range"
              type="range"
              min={0}
              max={max || 0}
              step={0.1}
              disabled={current.live || !max}
              value={current.live ? 0 : Math.min(progress, max || 0)}
              onChange={(e) => seek(Number(e.target.value))}
            />
            <span>{current.live ? "∞" : formatTime(max)}</span>
          </div>
          <div className="ctrl-row" style={{ justifyContent: "center", gap: 14 }}>
            <button className={`ctrl heart ${liked.has(current.id) ? "on" : ""}`} onClick={() => toggleLike(current)}>
              <HeartIcon filled={liked.has(current.id)} />
            </button>
            <button className="ctrl" onClick={prev}><PrevIcon /></button>
            <button className="ctrl big" onClick={toggle}>{playing ? <PauseIcon /> : <PlayIcon />}</button>
            <button className="ctrl" onClick={next}><NextIcon /></button>
          </div>
        </div>
      </div>
      <aside className="queue-col">
        <h3>Up next</h3>
        {upNext.length === 0 && <p className="note" style={{ padding: 8 }}>The queue is empty after this.</p>}
        {upNext.map((t, i) => (
          <button key={t.id + i} className="q-item" onClick={() => playQueueIndex(index + 1 + i)}>
            <div className="mini"><TrackCover track={t} /></div>
            <div style={{ minWidth: 0 }}>
              <div className="t-title">{t.title}</div>
              <div className="t-sub">{t.artist}</div>
            </div>
          </button>
        ))}
      </aside>
    </div>
  );
}

export function QueueDrawer() {
  const { queueOpen, setQueueOpen, queue, index, playQueueIndex, removeQueueIndex, current } = useStore();
  if (!queueOpen) return null;
  return (
    <div className="drawer">
      <header>
        <strong>Queue</strong>
        <button className="icon-btn" onClick={() => setQueueOpen(false)} aria-label="Close queue">
          <CloseIcon size={16} />
        </button>
      </header>
      <div className="body">
        {queue.map((t, i) => (
          <div key={t.id + i} className={`q-item ${current?.id === t.id && i === index ? "active" : ""}`}>
            <button style={{ display: "flex", gap: 10, alignItems: "center", flex: 1, minWidth: 0, textAlign: "left" }} onClick={() => playQueueIndex(i)}>
              <div className="mini"><TrackCover track={t} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="t-title">{t.title}</div>
                <div className="t-sub">{t.artist}</div>
              </div>
            </button>
            <button className="icon-btn" onClick={() => removeQueueIndex(i)} aria-label="Remove">
              <CloseIcon size={14} />
            </button>
          </div>
        ))}
        {queue.length === 0 && <p className="note" style={{ padding: 12 }}>Queue is empty.</p>}
      </div>
    </div>
  );
}

export function Toasts() {
  const { toasts, dismissToast } = useStore();
  if (!toasts.length) return null;
  return (
    <div className="toasts">
      {toasts.map((t) => (
        <button key={t.id} className="toast" onClick={() => dismissToast(t.id)}>
          {t.message}
        </button>
      ))}
    </div>
  );
}
