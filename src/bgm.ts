// 全シーン（町昼・町夜・わが家・ダンジョン・ボス・第4幕の喪失）の哀しみホラーBGM。
// 音のファイルは使わず、WebAudio でその場で作る。
// シーン遷移時はクロスフェードし、メニュー・お店を開いているあいだはこもった音（ローパス）に絞る。

import { audio } from './sound';

export type BgmMood = 'none' | 'title' | 'home' | 'townDay' | 'townNight' | 'despair' | 'dungeon' | 'boss';

interface WindSpec {
  freq: number;
  q: number;
  freqRate: number;
  freqDepth: number;
  vol: number;
  ampRate: number;
  ampDepth: number;
  wet: number;
}

interface TrackSpec {
  bpm: number;
  /** 1ループの16分音符数 */
  steps: number;
  /** 1小節の16分音符数（12 = 3拍子, 16 = 4拍子） */
  barSteps: number;
  vol: number;
  /** メロディをドライ側に送る割合（小さくすると遠くの残響に溶ける） */
  melDry: number;
  melVol: number;
  melLen: number;
  /** 不安定な揺らぎ（セント幅） */
  drift: number;
  /** 低音ドローン（0 でなし） */
  droneHz: number;
  droneVol: number;
  winds: WindSpec[];
  melody: Record<number, number>;
  bass: Record<number, number>;
  pad: Record<number, number[]>;
  /** 拍子内の心音（step % barSteps -> vol） */
  pulse: Record<number, number>;
  /** かすかな時計・水滴音（step % barSteps -> [freq, vol]） */
  tick: Record<number, [number, number]>;
  /** ボス用の暗い弦（のこぎり波＋ローパス） */
  darkStrings?: Record<number, number>;
}

const SCENES: Record<Exclude<BgmMood, 'none'>, TrackSpec> = {
  // タイトル画面：白紙のグリモアと星空を思わせる、澄んで静かなFメジャーのテーマ
  title: {
    bpm: 64,
    steps: 96,
    barSteps: 12,
    vol: 0.2,
    melDry: 0.68,
    melVol: 0.05,
    melLen: 1.75,
    drift: 0,
    droneHz: 0,
    droneVol: 0,
    winds: [],
    melody: {
      0: 523.25, 6: 659.25,
      12: 587.33, 18: 523.25,
      24: 440.0, 30: 523.25,
      36: 392.0,
      48: 440.0, 54: 523.25,
      60: 698.46, 66: 659.25,
      72: 587.33, 78: 523.25,
      84: 523.25,
    },
    bass: {
      0: 174.61, 12: 164.81, 24: 146.83, 36: 130.81,
      48: 116.54, 60: 130.81, 72: 146.83, 84: 174.61,
    },
    pad: {
      2: [349.23, 440.0],
      14: [329.63, 392.0],
      26: [293.66, 349.23],
      38: [261.63, 329.63],
      50: [293.66, 349.23],
      62: [261.63, 329.63],
      74: [293.66, 349.23],
      86: [261.63, 349.23],
    },
    pulse: {},
    tick: {},
  },

  // わが家：静かで孤独な室内。かすかなすきま風と、間を置いた儚いオルゴール
  home: {
    bpm: 58,
    steps: 48,
    barSteps: 12,
    vol: 0.24,
    melDry: 0.45,
    melVol: 0.055,
    melLen: 1.7,
    drift: 10,
    droneHz: 55,
    droneVol: 0.04,
    winds: [{ freq: 200, q: 1.5, freqRate: 0.09, freqDepth: 75, vol: 0.12, ampRate: 0.06, ampDepth: 0.05, wet: 0.9 }],
    melody: { 0: 440, 8: 523.25, 12: 349.23, 20: 329.63, 24: 293.66, 32: 440, 36: 329.63, 44: 415.3 },
    bass: { 0: 110, 12: 87.31, 24: 73.42, 36: 82.41 },
    pad: { 4: [220, 261.63], 28: [146.83, 174.61], 40: [164.81, 207.65] },
    pulse: { 0: 0.13 },
    tick: { 4: [1550, 0.022], 8: [1550, 0.018] },
  },

  // 町（昼・朝・夕）：明るくおだやかな、静かな朝のワルツ（Cメジャー）
  townDay: {
    bpm: 72,
    steps: 96,
    barSteps: 12,
    vol: 0.21,
    melDry: 0.72,
    melVol: 0.052,
    melLen: 1.55,
    drift: 0,
    droneHz: 0,
    droneVol: 0,
    winds: [],
    melody: {
      0: 659.25, 8: 587.33,
      12: 523.25, 16: 587.33, 20: 392.0,
      24: 440.0, 28: 523.25, 32: 659.25,
      36: 587.33,
      48: 523.25, 52: 440.0, 56: 523.25,
      60: 659.25, 68: 783.99,
      72: 698.46, 76: 659.25, 80: 587.33,
      84: 523.25,
    },
    bass: {
      0: 130.81, 12: 123.47, 24: 110.0, 36: 98.0,
      48: 87.31, 60: 130.81, 72: 146.83, 78: 98.0, 84: 130.81,
    },
    pad: {
      2: [261.63, 329.63, 392.0],
      14: [246.94, 293.66, 392.0],
      26: [220.0, 261.63, 329.63],
      38: [246.94, 293.66, 392.0],
      50: [220.0, 261.63, 329.63],
      62: [261.63, 329.63, 392.0],
      74: [261.63, 293.66, 349.23],
      86: [261.63, 329.63, 392.0],
    },
    pulse: {},
    tick: {},
  },

  // 町（夜）：星の明かりのように静かでやさしい夜曲（おだやかなCメジャー）
  townNight: {
    bpm: 58,
    steps: 48,
    barSteps: 12,
    vol: 0.17,
    melDry: 0.65,
    melVol: 0.044,
    melLen: 1.9,
    drift: 0,
    droneHz: 0,
    droneVol: 0,
    winds: [],
    melody: {
      0: 523.25, 6: 659.25,
      12: 587.33, 20: 493.88,
      24: 440.0, 30: 523.25,
      36: 392.0, 44: 440.0,
    },
    bass: { 0: 130.81, 12: 98.0, 24: 87.31, 36: 130.81 },
    pad: {
      2: [261.63, 329.63],
      14: [246.94, 293.66],
      26: [220.0, 261.63],
      38: [261.63, 329.63],
    },
    pulse: {},
    tick: {},
  },

  // 第4幕・喪失（シオリ無言のあいだ）：ほとんど風音と虚無のドローンだけの静まりかえった町
  despair: {
    bpm: 50,
    steps: 48,
    barSteps: 12,
    vol: 0.26,
    melDry: 0.25,
    melVol: 0.04,
    melLen: 2.2,
    drift: 22,
    droneHz: 55,
    droneVol: 0.075,
    winds: [
      { freq: 170, q: 1.2, freqRate: 0.08, freqDepth: 70, vol: 0.23, ampRate: 0.06, ampDepth: 0.09, wet: 1.2 },
      { freq: 520, q: 3.6, freqRate: 0.15, freqDepth: 190, vol: 0.07, ampRate: 0.07, ampDepth: 0.04, wet: 1.3 },
    ],
    melody: { 0: 440, 24: 349.23, 36: 329.63 },
    bass: { 0: 110, 24: 82.41 },
    pad: {},
    pulse: { 0: 0.15 },
    tick: {},
  },

  // ダンジョン探索：湿った石室の風、Dフリジアンの不穏な低音と水滴・かすかな鐘
  dungeon: {
    bpm: 64,
    steps: 64,
    barSteps: 16,
    vol: 0.29,
    melDry: 0.34,
    melVol: 0.058,
    melLen: 1.75,
    drift: 16,
    droneHz: 73.42, // D2
    droneVol: 0.065,
    winds: [
      { freq: 165, q: 1.5, freqRate: 0.09, freqDepth: 65, vol: 0.19, ampRate: 0.065, ampDepth: 0.07, wet: 1.2 },
      { freq: 470, q: 3.2, freqRate: 0.17, freqDepth: 160, vol: 0.05, ampRate: 0.08, ampDepth: 0.03, wet: 1.3 },
    ],
    // Dm → Eb(短二度) → Gm → A7b9
    melody: {
      0: 587.33, 6: 466.16, 12: 440,
      16: 466.16, 22: 392, 28: 311.13,
      32: 392, 38: 349.23, 44: 311.13,
      48: 440, 54: 349.23, 60: 277.18,
    },
    bass: { 0: 73.42, 8: 110, 16: 77.78, 24: 116.54, 32: 98, 40: 116.54, 48: 110, 56: 82.41 },
    pad: { 4: [220, 261.63], 20: [233.08, 311.13], 36: [196, 233.08], 52: [220, 277.18] },
    pulse: { 0: 0.22, 4: 0.12, 8: 0.18 },
    tick: { 6: [2200, 0.028], 14: [1650, 0.022] },
  },

  // ボス戦・昇格試験・教主戦：悲劇的で切迫した短調ホラー（荘厳なオルガン＋重い弦＋速い鼓動）
  boss: {
    bpm: 108,
    steps: 64,
    barSteps: 16,
    vol: 0.36,
    melDry: 0.85,
    melVol: 0.115,
    melLen: 0.85,
    drift: 10,
    droneHz: 73.42,
    droneVol: 0.08,
    winds: [{ freq: 260, q: 1.2, freqRate: 0.18, freqDepth: 115, vol: 0.11, ampRate: 0.12, ampDepth: 0.04, wet: 0.85 }],
    melody: {
      0: 587.33, 4: 698.46, 8: 659.25, 12: 523.25,
      16: 466.16, 20: 587.33, 24: 523.25, 28: 440,
      32: 392, 36: 466.16, 40: 440, 44: 349.23,
      48: 440, 52: 554.37, 56: 587.33, 60: 659.25,
    },
    bass: {
      0: 73.42, 4: 73.42, 8: 110, 12: 73.42,
      16: 58.27, 20: 58.27, 24: 87.31, 28: 58.27,
      32: 49, 36: 49, 40: 73.42, 44: 49,
      48: 55, 52: 55, 56: 82.41, 60: 69.3,
    },
    darkStrings: {
      0: 146.83, 6: 146.83, 10: 174.61,
      16: 116.54, 22: 116.54, 26: 146.83,
      32: 98, 38: 98, 42: 116.54,
      48: 110, 54: 138.59, 58: 164.81,
    },
    pad: { 0: [293.66, 349.23], 16: [233.08, 293.66], 32: [196, 233.08], 48: [220, 277.18] },
    pulse: { 0: 0.4, 3: 0.18, 8: 0.34, 11: 0.16 },
    tick: { 4: [1450, 0.055], 12: [1450, 0.055], 2: [2600, 0.028], 10: [2600, 0.028] },
  },
};

const AHEAD = 0.35;
const TICK_MS = 100;

interface Track {
  mood: Exclude<BgmMood, 'none'>;
  spec: TrackSpec;
  gain: GainNode;
  melDry: GainNode;
  wet: GainNode;
  muffleLp: BiquadFilterNode;
  muffleGain: GainNode;
  muffled: boolean;
  timer: number;
  step: number;
  next: number;
  stopAmbient: () => void;
}

let track: Track | null = null;
let wantMood: BgmMood = 'none';
let wantMuffled = false;

type Audio = NonNullable<ReturnType<typeof audio>>;

/** オルゴール・チェレスタ風の単音（drift > 0 のときは不安定にピッチを揺らす） */
function playMusicBox(a: Audio, melDry: AudioNode, wet: AudioNode, spec: TrackSpec, t: number, hz: number) {
  const { c } = a;
  const unstable = spec.drift > 0;
  const drift = unstable ? (Math.random() - 0.5) * spec.drift : 0;
  const layers: [OscillatorType, number, number, number][] = unstable
    ? [
        ['sine', 1, drift, spec.melVol],
        ['triangle', 2, drift - 6, spec.melVol * 0.1],
      ]
    : [
        ['sine', 1, 0, spec.melVol],
        ['sine', 2, 0, spec.melVol * 0.18],
      ];
  for (const [type, mult, detune, v] of layers) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(hz * mult, t);
    if (unstable) {
      o.detune.setValueAtTime(detune, t);
      o.detune.linearRampToValueAtTime(detune - 9, t + spec.melLen);
    }
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + (unstable ? 0.015 : 0.022));
    g.gain.exponentialRampToValueAtTime(0.0005, t + spec.melLen);
    o.connect(g);
    g.connect(melDry);
    g.connect(wet);
    o.start(t);
    o.stop(t + spec.melLen + 0.03);
  }
}

/** 柔らかく沈む低音・和音パッド */
function playSoftTone(a: Audio, out: AudioNode, wet: AudioNode, t: number, hz: number, len: number, vol: number) {
  const { c } = a;
  const o = c.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(hz, t);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.09);
  g.gain.exponentialRampToValueAtTime(0.0005, t + len);
  o.connect(g);
  g.connect(out);
  g.connect(wet);
  o.start(t);
  o.stop(t + len + 0.03);
}

/** ボス戦用：悲劇的なオルガン・泣きのリード旋律 */
function playBossLead(a: Audio, melDry: AudioNode, wet: AudioNode, spec: TrackSpec, t: number, hz: number) {
  const { c } = a;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1600, t);
  lp.frequency.exponentialRampToValueAtTime(680, t + spec.melLen);
  lp.connect(melDry);
  lp.connect(wet);

  for (const [type, mult, detune, v] of [
    ['sawtooth', 1, -6, spec.melVol * 0.55],
    ['triangle', 1, 6, spec.melVol * 0.75],
    ['sine', 0.5, 0, spec.melVol * 0.45],
  ] as const) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(hz * mult, t);
    o.detune.setValueAtTime(detune, t);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0005, t + spec.melLen);
    o.connect(g).connect(lp);
    o.start(t);
    o.stop(t + spec.melLen + 0.03);
  }
}

/** ボス戦用：ローパスを通した重い弦のような音 */
function playDarkString(a: Audio, out: AudioNode, wet: AudioNode, t: number, hz: number) {
  const { c } = a;
  const o = c.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(hz, t);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(920, t);
  lp.frequency.exponentialRampToValueAtTime(320, t + 0.48);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.115, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0005, t + 0.58);
  o.connect(lp).connect(g);
  g.connect(out);
  g.connect(wet);
  o.start(t);
  o.stop(t + 0.6);
}

/** くぐもった心音・重い鼓動 */
function playPulse(a: Audio, out: AudioNode, t: number, vol: number) {
  const { c } = a;
  const o = c.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(64, t);
  o.frequency.exponentialRampToValueAtTime(30, t + 0.22);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0005, t + 0.26);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.28);
}

/** 遠くの時計・水滴・金属のきしみ音 */
function playGhostTick(a: Audio, out: AudioNode, wet: AudioNode, t: number, freq: number, vol: number) {
  const { c } = a;
  const n = c.createBufferSource();
  n.buffer = a.noise;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = 3.2;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0005, t + 0.045);
  n.connect(f).connect(g);
  g.connect(out);
  g.connect(wet);
  n.start(t, Math.random());
  n.stop(t + 0.06);
}

/** 16分音符1つぶんを鳴らす */
function playStep(a: Audio, tr: Track, step: number, t: number) {
  const { mood, spec, gain: out, melDry, wet } = tr;
  const mel = spec.melody[step];
  if (mel) {
    if (mood === 'boss') playBossLead(a, melDry, wet, spec, t, mel);
    else playMusicBox(a, melDry, wet, spec, t, mel);
  }

  const bass = spec.bass[step];
  if (bass) playSoftTone(a, out, wet, t, bass, spec.bpm > 85 ? 0.65 : 2.3, spec.bpm > 85 ? 0.16 : 0.13);

  const str = spec.darkStrings?.[step];
  if (str) playDarkString(a, out, wet, t, str);

  const pad = spec.pad[step];
  if (pad) {
    for (const hz of pad) playSoftTone(a, out, wet, t, hz, 1.5, 0.032);
  }

  const barStep = step % spec.barSteps;
  const pulseVol = spec.pulse[barStep];
  if (pulseVol) playPulse(a, out, t, pulseVol);

  const tick = spec.tick[barStep];
  if (tick) playGhostTick(a, out, wet, t, tick[0], tick[1]);
}

/** 風鳴りと低い持続ドローンを始める */
function startAmbient(a: Audio, out: AudioNode, wet: AudioNode, spec: TrackSpec): () => void {
  const { c } = a;
  const now = c.currentTime;
  const nodes: { stop?: () => void; disconnect: () => void }[] = [];

  for (const w of spec.winds) {
    const src = c.createBufferSource();
    src.buffer = a.noise;
    src.loop = true;

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = w.freq;
    bp.Q.value = w.q;

    const fLfo = c.createOscillator();
    fLfo.frequency.value = w.freqRate;
    const fDepth = c.createGain();
    fDepth.gain.value = w.freqDepth;
    fLfo.connect(fDepth).connect(bp.frequency);

    const g = c.createGain();
    g.gain.value = w.vol;
    const aLfo = c.createOscillator();
    aLfo.frequency.value = w.ampRate;
    const aDepth = c.createGain();
    aDepth.gain.value = w.ampDepth;
    aLfo.connect(aDepth).connect(g.gain);

    const gWet = c.createGain();
    gWet.gain.value = w.wet;

    src.connect(bp).connect(g);
    g.connect(out);
    g.connect(gWet).connect(wet);

    src.start(now, Math.random());
    fLfo.start(now);
    aLfo.start(now);
    nodes.push(src, fLfo, aLfo, bp, fDepth, g, aDepth, gWet);
  }

  if (spec.droneHz > 0) {
    const drone = c.createOscillator();
    drone.type = 'sine';
    drone.frequency.value = spec.droneHz;
    const droneGain = c.createGain();
    droneGain.gain.value = spec.droneVol;
    drone.connect(droneGain).connect(out);
    drone.start(now);
    nodes.push(drone, droneGain);
  }

  return () => {
    for (const n of nodes) {
      try {
        n.stop?.();
      } catch {
        /* すでに停止済み */
      }
      n.disconnect();
    }
  };
}

function schedule(tr: Track) {
  const a = audio();
  if (!a || track !== tr || document.hidden) return;
  const now = a.c.currentTime;
  const len = 60 / tr.spec.bpm / 4;
  while (tr.next < now) {
    tr.next += len;
    tr.step = (tr.step + 1) % tr.spec.steps;
  }
  while (tr.next < now + AHEAD) {
    playStep(a, tr, tr.step, tr.next);
    tr.next += len;
    tr.step = (tr.step + 1) % tr.spec.steps;
  }
}

function stopCurrent() {
  if (!track) return;
  const prev = track;
  track = null;
  clearInterval(prev.timer);
  const now = prev.gain.context.currentTime;
  prev.gain.gain.setTargetAtTime(0, now, 0.22);
  prev.wet.gain.setTargetAtTime(0, now, 0.22);
  setTimeout(() => {
    prev.stopAmbient();
    prev.melDry.disconnect();
    prev.gain.disconnect();
    prev.wet.disconnect();
    prev.muffleLp.disconnect();
    prev.muffleGain.disconnect();
  }, 1400);
}

function applyMuffle(tr: Track, muffled: boolean) {
  if (tr.muffled === muffled) return;
  tr.muffled = muffled;
  const now = tr.muffleLp.context.currentTime;
  tr.muffleLp.frequency.setTargetAtTime(muffled ? 650 : 18000, now, 0.12);
  tr.muffleGain.gain.setTargetAtTime(muffled ? 0.62 : 1, now, 0.12);
}

/**
 * 現在のシーンに応じたBGMを鳴らす・切り替える（同じ状態なら何もしない）。
 * muffled = true のときはメニュー・お店を開いているあいだのこもった音にする。
 */
export function setBgm(mood: BgmMood, muffled = false) {
  wantMood = mood;
  wantMuffled = muffled;
  if (wantMood === 'none' && !track) return;

  const a = audio();
  // AudioContext が有効になるまでは保留し、動き出したら自動で開始する
  if (!a || a.c.state !== 'running') return;

  if (wantMood === 'none') {
    stopCurrent();
    return;
  }
  if (track && track.mood === wantMood) {
    applyMuffle(track, wantMuffled);
    return;
  }
  stopCurrent();

  const spec = SCENES[wantMood];
  const now = a.c.currentTime;
  const fade = wantMood === 'boss' ? 0.3 : 0.65;

  const gain = a.c.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(spec.vol, now + fade);

  const melDry = a.c.createGain();
  melDry.gain.value = spec.melDry;
  melDry.connect(gain);

  const muffleLp = a.c.createBiquadFilter();
  muffleLp.type = 'lowpass';
  muffleLp.frequency.value = wantMuffled ? 650 : 18000;

  const muffleGain = a.c.createGain();
  muffleGain.gain.value = wantMuffled ? 0.62 : 1;
  gain.connect(muffleLp).connect(muffleGain).connect(a.master);

  const wet = a.c.createGain();
  wet.gain.setValueAtTime(0, now);
  wet.gain.linearRampToValueAtTime(spec.vol * 0.9, now + fade);
  wet.connect(a.reverb);

  const stopAmbient = startAmbient(a, gain, wet, spec);
  const tr: Track = {
    mood: wantMood,
    spec,
    gain,
    melDry,
    wet,
    muffleLp,
    muffleGain,
    muffled: wantMuffled,
    timer: 0,
    step: 0,
    next: now + 0.08,
    stopAmbient,
  };
  tr.timer = window.setInterval(() => schedule(tr), TICK_MS);
  track = tr;
  schedule(tr);
}
