type EventName =
  | "time"
  | "ended"
  | "error"
  | "playing"
  | "pause"
  | "meta"
  | "waiting"
  | "canplay";

type Handler = (event: EventName) => void;

function wait(el: HTMLAudioElement, ok: string, bad: string, ms: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error("timeout"));
    }, ms);
    const onOk = () => {
      cleanup();
      resolve();
    };
    const onBad = () => {
      cleanup();
      reject(new Error("media error"));
    };
    const cleanup = () => {
      window.clearTimeout(timer);
      el.removeEventListener(ok, onOk);
      el.removeEventListener(bad, onBad);
    };
    el.addEventListener(ok, onOk, { once: true });
    el.addEventListener(bad, onBad, { once: true });
  });
}

class AudioEngine {
  audio: HTMLAudioElement;
  ctx: AudioContext | null = null;
  analyser: AnalyserNode | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private handlers = new Set<Handler>();
  private freq = new Uint8Array(128);
  graphReady = false;
  currentUrl = "";

  constructor() {
    this.audio = this.makeAudio(false);
  }

  on(fn: Handler): () => void {
    this.handlers.add(fn);
    return () => this.handlers.delete(fn);
  }

  private emit(event: EventName) {
    this.handlers.forEach((fn) => fn(event));
  }

  private bind(el: HTMLAudioElement) {
    el.addEventListener("timeupdate", () => this.emit("time"));
    el.addEventListener("ended", () => this.emit("ended"));
    el.addEventListener("error", () => this.emit("error"));
    el.addEventListener("playing", () => this.emit("playing"));
    el.addEventListener("pause", () => this.emit("pause"));
    el.addEventListener("loadedmetadata", () => this.emit("meta"));
    el.addEventListener("waiting", () => this.emit("waiting"));
    el.addEventListener("canplay", () => this.emit("canplay"));
  }

  private makeAudio(cors: boolean): HTMLAudioElement {
    const el = new Audio();
    el.preload = "auto";
    el.crossOrigin = cors ? "anonymous" : null;
    this.bind(el);
    return el;
  }

  private rebuild(cors: boolean, volume: number) {
    try {
      this.audio.pause();
    } catch {
      /* ignore */
    }
    this.audio.removeAttribute("src");
    this.audio.load();
    this.audio = this.makeAudio(cors);
    this.audio.volume = volume;
    this.source = null;
    this.graphReady = false;
    if (this.ctx && this.analyser) {
      try {
        this.analyser.disconnect();
      } catch {
        /* ignore */
      }
    }
  }

  private async ensureGraph() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.8;
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
    if (!this.source && this.audio.crossOrigin === "anonymous") {
      try {
        this.source = this.ctx.createMediaElementSource(this.audio);
        this.source.connect(this.analyser!);
        this.analyser!.connect(this.ctx.destination);
        this.graphReady = true;
      } catch {
        this.graphReady = false;
      }
    }
  }

  getBands(count: number): number[] {
    if (!this.analyser || !this.graphReady) {
      return Array.from({ length: count }, () => 0);
    }
    if (this.freq.length !== this.analyser.frequencyBinCount) {
      this.freq = new Uint8Array(this.analyser.frequencyBinCount);
    }
    this.analyser.getByteFrequencyData(this.freq);
    const out: number[] = [];
    const step = this.freq.length / count;
    for (let i = 0; i < count; i++) {
      const start = Math.floor(i * step);
      const end = Math.floor((i + 1) * step);
      let sum = 0;
      for (let j = start; j < end; j++) sum += this.freq[j];
      out.push(sum / Math.max(1, end - start) / 255);
    }
    return out;
  }

  get currentTime() {
    return this.audio.currentTime || 0;
  }

  get duration() {
    const d = this.audio.duration;
    return Number.isFinite(d) ? d : 0;
  }

  get paused() {
    return this.audio.paused;
  }

  setVolume(v: number) {
    this.audio.volume = Math.min(1, Math.max(0, v));
  }

  seek(t: number) {
    if (Number.isFinite(t)) this.audio.currentTime = Math.max(0, t);
  }

  pause() {
    this.audio.pause();
  }

  async play() {
    await this.audio.play();
  }

  async loadAndPlay(urls: string[], opts?: { cors?: boolean; volume?: number }) {
    const volume = opts?.volume ?? this.audio.volume;
    const preferCors = opts?.cors ?? true;
    const attempts: { url: string; cors: boolean }[] = [];
    for (const url of urls) {
      if (preferCors) attempts.push({ url, cors: true });
      attempts.push({ url, cors: false });
    }

    let lastError: unknown;
    for (const attempt of attempts) {
      try {
        this.rebuild(attempt.cors, volume);
        this.currentUrl = attempt.url;
        this.audio.src = attempt.url;
        this.audio.load();
        await wait(this.audio, "canplay", "error", attempt.url.startsWith("blob:") ? 8000 : 14000);
        if (attempt.cors) {
          try {
            await this.ensureGraph();
          } catch {
            /* visualizer optional */
          }
        } else if (this.ctx?.state === "suspended") {
          await this.ctx.resume().catch(() => undefined);
        }
        await this.audio.play();
        return attempt.url;
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError ?? new Error("No playable source");
  }
}

export const engine = new AudioEngine();
