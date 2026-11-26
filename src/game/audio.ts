import type { Fx } from "@/game/logic";

export class ArcadeAudio {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  hum: OscillatorNode | null = null;
  humGain: GainNode | null = null;
  humFilter: BiquadFilterNode | null = null;
  muted = false;
  chain = 0;

  unlock() {
    const ctx = this.ensure();
    if (ctx.state === "suspended") void ctx.resume();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.32;
  }

  ensure() {
    if (!this.ctx) {
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.32;
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;
    }
    return this.ctx;
  }

  dispose() {
    this.stopHum();
    void this.ctx?.close();
    this.ctx = null;
    this.master = null;
  }

  private out() {
    this.ensure();
    return this.master!;
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, slide = 1, delay = 0) {
    const ctx = this.ensure();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const t = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.out());
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, gain: number, band: number, q = 0.8) {
    const ctx = this.ensure();
    const length = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = band;
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.out());
    src.start();
  }

  play(fx: Fx) {
    if (this.muted) return;
    if (fx.t === "roll") {
      this.noise(0.04, 0.22, 900, 0.7);
      this.tone(640, 0.07, "triangle", 0.07, 0.7);
    } else if (fx.t === "suck") {
      this.noise(0.12, 0.18, 420, 0.5);
      this.tone(240, 0.16, "sine", 0.1, 0.45);
    } else if (fx.t === "fire") {
      this.noise(0.22, 0.28, 280, 0.4);
      this.tone(140, 0.22, "sine", 0.14, 2.2);
      this.tone(280, 0.16, "triangle", 0.05, 1.6, 0.02);
    } else if (fx.t === "fuse") {
      this.tone(784, 0.1, "sine", 0.05, 1.25);
      this.tone(1176, 0.14, "triangle", 0.03, 1, 0.03);
    } else if (fx.t === "absorb") {
      const f = 392 * Math.pow(1.25, Math.min(4, fx.chain - 1));
      this.tone(f, 0.14, "triangle", 0.08, 1.2);
      this.tone(f * 1.5, 0.18, "sine", 0.05, 1, 0.04);
    } else if (fx.t === "ignite" || fx.t === "stage2") {
      this.noise(0.42, 0.32, fx.t === "stage2" ? 420 : 240, 0.4);
      this.tone(98, 0.36, "sine", 0.16, 2.4);
      this.tone(196, 0.28, "triangle", 0.06, 1.8, 0.04);
    } else if (fx.t === "stall" || fx.t === "fizzle") {
      this.noise(0.1, 0.16, 1800, 1.4);
      this.tone(220, 0.16, "triangle", 0.05, 0.55);
    } else if (fx.t === "coin") {
      [523, 659, 784, 1046].forEach((n, i) => this.tone(n, 0.16, "sine", 0.06, 1, i * 0.05));
    } else if (fx.t === "promote") {
      this.tone(fx.crown ? 880 : 660, 0.2, "triangle", 0.09, 1.4);
      this.tone(fx.crown ? 1320 : 990, 0.26, "sine", 0.05, 1, 0.05);
      this.noise(0.18, 0.14, 1200, 0.6);
    } else if (fx.t === "spark") {
      this.tone(988, 0.08, "triangle", 0.06, 1.6);
      this.tone(1480, 0.12, "sine", 0.04, 1.2, 0.03);
      this.noise(0.08, 0.16, 2400, 1);
    } else if (fx.t === "overload") {
      this.tone(90, 0.45, "sawtooth", 0.06, 0.45);
      this.noise(0.4, 0.28, 180, 0.35);
    } else if (fx.t === "win") {
      [523, 659, 784, 1046].forEach((n, i) => this.tone(n, 0.2, "triangle", 0.07, 1, i * 0.08));
    }
  }

  setHum(active: boolean, chain: number) {
    if (this.muted || !active) {
      this.stopHum();
      return;
    }
    const ctx = this.ensure();
    if (ctx.state === "suspended") return;
    const fifths = Math.min(5, Math.max(0, chain - 1));
    const freq = Math.min(740, 110 * Math.pow(1.5, fifths));
    if (!this.hum || !this.humGain || !this.humFilter) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = "triangle";
      filter.type = "lowpass";
      filter.frequency.value = 640;
      g.gain.value = 0.0001;
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.out());
      osc.start();
      this.hum = osc;
      this.humFilter = filter;
      this.humGain = g;
    }
    this.hum.frequency.setTargetAtTime(freq, ctx.currentTime, 0.05);
    this.humGain.gain.setTargetAtTime(0.045, ctx.currentTime, 0.08);
    this.chain = chain;
  }

  private stopHum() {
    if (!this.hum || !this.humGain || !this.ctx) return;
    const hum = this.hum;
    const g = this.humGain;
    g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
    this.hum = null;
    this.humGain = null;
    this.humFilter = null;
    window.setTimeout(() => {
      try {
        hum.stop();
      } catch {
        /* already stopped */
      }
    }, 180);
  }
}
