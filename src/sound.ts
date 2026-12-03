// ボタンやタブ、足音、討伐演出の音と、共通の残響（暗いリバーブ）を作る。
// 音のファイルは使わず、WebAudio でその場で作る。
// 全体的に哀しみとホラー感のある、暗く湿った響きに調整してある。

export type AcousticSpace = 'town' | 'home' | 'dungeon';

const ACOUSTIC: Record<AcousticSpace, { wet: number; freq: number; seWet: number }> = {
  town: { wet: 0.45, freq: 1850, seWet: 0.38 },
  home: { wet: 0.32, freq: 1400, seWet: 0.28 },
  dungeon: { wet: 0.85, freq: 2400, seWet: 0.95 },
};

let ctx: AudioContext | null = null;
let master: GainNode;
let reverb: GainNode;
let seReverb: GainNode;
let reverbLp: BiquadFilterNode;
let reverbWet: GainNode;
let noiseBuffer: AudioBuffer;
let currentSpace: AcousticSpace = 'home';

/** 暗い石室・廃墟のような残響用のインパルス応答を生成する（初期反射＋減衰テール） */
function createDarkImpulse(c: AudioContext, seconds = 2.3, decay = 2.2): AudioBuffer {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  const taps = [0.036, 0.072, 0.114];
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, decay);
      const raw = (Math.random() * 2 - 1) * env;
      prev = prev * 0.38 + raw * 0.62;
      data[i] = prev;
    }
    // 石壁の初期反射（左右で少しずらして広がりを出す）
    taps.forEach((sec, idx) => {
      const at = Math.floor((sec + (ch ? 0.006 : 0)) * c.sampleRate);
      if (at < len) data[at] += (idx % 2 ? -1 : 1) * (0.45 - idx * 0.1);
    });
  }
  return buf;
}

/** ブラウザは、ボタンを押すなどの操作のあとでないと音を出せない。最初の操作で作る */
function ensure(): AudioContext | null {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();

  master = ctx.createGain();
  master.gain.value = 0.88;

  // BGM・SE・リバーブが重なっても音が割れないよう、出口にコンプレッサーを挟む
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.ratio.value = 6;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.15;
  master.connect(limiter).connect(ctx.destination);

  // 共通の暗いリバーブバス（場面に応じて深さとこもり具合を変える）
  const ac = ACOUSTIC[currentSpace];
  reverb = ctx.createGain();
  reverb.gain.value = 1;
  seReverb = ctx.createGain();
  seReverb.gain.value = ac.seWet;
  seReverb.connect(reverb);

  reverbLp = ctx.createBiquadFilter();
  reverbLp.type = 'lowpass';
  reverbLp.frequency.value = ac.freq;
  const conv = ctx.createConvolver();
  conv.buffer = createDarkImpulse(ctx);
  reverbWet = ctx.createGain();
  reverbWet.gain.value = ac.wet;
  reverb.connect(reverbLp).connect(conv).connect(reverbWet).connect(master);

  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return ctx;
}

/** シーン（町・わが家・ダンジョン）に合わせて、全体のリバーブの深さと空気感を切り替える */
export function setAcoustic(space: AcousticSpace) {
  if (space === currentSpace) return;
  currentSpace = space;
  if (!ctx) return;
  const ac = ACOUSTIC[space];
  const now = ctx.currentTime;
  reverbWet.gain.setTargetAtTime(ac.wet, now, 0.25);
  reverbLp.frequency.setTargetAtTime(ac.freq, now, 0.25);
  seReverb.gain.setTargetAtTime(ac.seWet, now, 0.25);
}

/** 効果音（se.ts）や BGM（bgm.ts）から使う、音の出口・残響送り・ノイズ */
export function audio(): { c: AudioContext; master: GainNode; reverb: GainNode; seReverb: GainNode; noise: AudioBuffer } | null {
  const c = ensure();
  return c && { c, master, reverb, seReverb, noise: noiseBuffer };
}

export function playClick(kind: 'button' | 'tab') {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + 0.005;
  const tab = kind === 'tab';
  const len = tab ? 0.045 : 0.075;

  // 古びた木や紙をそっと押すような、低く落ち着いた芯の音
  const o = c.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(tab ? 880 : 520, t);
  o.frequency.exponentialRampToValueAtTime(tab ? 520 : 210, t + len);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(tab ? 0.045 : 0.09, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(master);
  g.connect(reverb);
  o.start(t);
  o.stop(t + len + 0.02);

  // 紙ずれ・乾いた木片のようなかすかなノイズ
  const n = c.createBufferSource();
  n.buffer = noiseBuffer;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = tab ? 2400 : 1350;
  bp.Q.value = 1.4;
  const ng = c.createGain();
  ng.gain.setValueAtTime(tab ? 0.035 : 0.06, t);
  ng.gain.exponentialRampToValueAtTime(0.001, t + 0.024);
  n.connect(bp).connect(ng).connect(master);
  n.start(t, Math.random());
  n.stop(t + 0.035);
}

/**
 * ボタン・タブ以外（一覧の行など）を押したときの、くぐもったページめくり・留め具の音。
 */
export function playTick() {
  const c = ensure();
  if (!c) return;
  const t0 = c.currentTime + 0.005;
  const hit = (t: number, freq: number, vol: number, len: number) => {
    const n = c.createBufferSource();
    n.buffer = noiseBuffer;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq;
    bp.Q.value = 2.2;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    n.connect(bp).connect(g).connect(master);
    g.connect(reverb);
    n.start(t, Math.random());
    n.stop(t + len + 0.01);
  };
  hit(t0, 1150, 0.11, 0.016);
  hit(t0 + 0.026, 2100, 0.08, 0.024);

  // 鈍い金属片のような微かな芯
  const t = t0 + 0.026;
  const o = c.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(1480, t);
  o.frequency.exponentialRampToValueAtTime(1120, t + 0.03);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.025, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.05);
}

/** 足もとの地面：草・土の道・木の床・石の床 */
export type Ground = 'grass' | 'dirt' | 'wood' | 'stone';

/** 足音全体の音量。何度も鳴るので、ボタンの音より控えめにする */
const STEP_VOLUME = 0.7;

/** 足音の作り：擦れる音（ノイズ）の高さ・鋭さ・大きさ・長さと、踏みこむ低い音の高さ・大きさ・長さ・残響 */
const STEP: Record<Ground, { freq: number; q: number; vol: number; len: number; soft: number; low: number; lowVol: number; lowLen: number; echo: number; wet: number }> = {
  grass: { freq: 2700, q: 0.6, vol: 0.048, len: 0.08, soft: 0.016, low: 82, lowVol: 0.03, lowLen: 0.055, echo: 0, wet: 0.04 },
  dirt: { freq: 1000, q: 0.85, vol: 0.075, len: 0.055, soft: 0.004, low: 95, lowVol: 0.06, lowLen: 0.06, echo: 0, wet: 0.06 },
  wood: { freq: 720, q: 1.6, vol: 0.058, len: 0.04, soft: 0.002, low: 148, lowVol: 0.11, lowLen: 0.08, echo: 0, wet: 0.22 },
  stone: { freq: 1700, q: 1.2, vol: 0.085, len: 0.032, soft: 0.002, low: 112, lowVol: 0.065, lowLen: 0.05, echo: 0.25, wet: 0.72 },
};

/** 足音用の残響送り（地面の種類ごとに使い回す） */
const stepWet: Partial<Record<Ground, GainNode>> = {};

/** 足音。左右の足と1歩ごとのばらつきで、少しずつ高さと大きさを変える。石や木の床では冷たく響く */
export function playFootstep(ground: Ground, left: boolean) {
  const c = ensure();
  if (!c || c.state !== 'running') return;
  const s = STEP[ground];
  const pitch = (left ? 1.04 : 0.96) * (0.93 + Math.random() * 0.14);
  const loud = STEP_VOLUME * (0.8 + Math.random() * 0.3);

  let wet = stepWet[ground];
  if (!wet) {
    wet = stepWet[ground] = c.createGain();
    wet.gain.value = s.wet;
    wet.connect(reverb);
  }

  const hit = (t: number, k: number) => {
    const n = c.createBufferSource();
    n.buffer = noiseBuffer;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = s.freq * pitch;
    bp.Q.value = s.q;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(s.vol * loud * k, t + s.soft);
    g.gain.exponentialRampToValueAtTime(0.0005, t + s.soft + s.len);
    n.connect(bp).connect(g).connect(master);
    g.connect(wet);
    n.start(t, Math.random());
    n.stop(t + s.soft + s.len + 0.01);
  };
  const t = c.currentTime + 0.003;
  hit(t, 1);
  if (s.echo) hit(t + 0.13, s.echo);

  const o = c.createOscillator();
  o.frequency.setValueAtTime(s.low * pitch, t);
  o.frequency.exponentialRampToValueAtTime(s.low * pitch * 0.58, t + s.lowLen);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(s.lowVol * loud, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0005, t + s.lowLen);
  o.connect(g).connect(master);
  g.connect(wet);
  o.start(t);
  o.stop(t + s.lowLen + 0.01);
}

/**
 * 討伐完了・昇格の演出の音：delay 秒後に重い印を押す「ドン」、続けて鎮魂のような暗い短調の和音。
 * 返した関数を呼ぶと、途中で静かに止める（演出を飛ばしたとき）
 */
export function playBountyFanfare(delay: number): () => void {
  const c = ensure();
  if (!c) return () => {};
  const out = c.createGain();
  out.connect(master);
  const wet = c.createGain();
  wet.gain.value = 0.65;
  out.connect(wet).connect(reverb);
  const t0 = c.currentTime + delay;

  // 印の「ドン」：深く沈む打音と、くぐもった紙音
  const o = c.createOscillator();
  o.frequency.setValueAtTime(145, t0);
  o.frequency.exponentialRampToValueAtTime(38, t0 + 0.24);
  const g = c.createGain();
  g.gain.setValueAtTime(0.42, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32);
  o.connect(g).connect(out);
  o.start(t0);
  o.stop(t0 + 0.34);
  const n = c.createBufferSource();
  n.buffer = noiseBuffer;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 950;
  const ng = c.createGain();
  ng.gain.setValueAtTime(0.2, t0);
  ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.11);
  n.connect(lp).connect(ng).connect(out);
  n.start(t0, Math.random());
  n.stop(t0 + 0.12);

  // 哀愁と重みのある短調の旋律・和音（Dマイナー）：[始まり, 長さ, 高さ（Hz）, 音量]
  const notes: [number, number, number, number][] = [
    [0.24, 0.22, 293.66, 0.08], // D4
    [0.44, 0.22, 349.23, 0.075], // F4
    [0.64, 0.24, 329.63, 0.075], // E4
    [0.86, 0.24, 277.18, 0.07], // C#4
    [1.08, 1.05, 293.66, 0.075], // D4
    [1.08, 1.05, 146.83, 0.065], // D3
    [1.08, 1.05, 220.0, 0.06], // A3
    [1.08, 1.05, 349.23, 0.055], // F4
  ];
  for (const [at, len, hz, vol] of notes) {
    const t = t0 + at;
    // わずかに揺らぐ2本のオシレータで、古いオルガン／弔鐘のような寂しい響きにする
    for (const [type, detune, scale] of [
      ['triangle', -5, 1],
      ['sine', 6, 0.65],
    ] as const) {
      const v = c.createOscillator();
      v.type = type;
      v.frequency.value = hz;
      v.detune.value = detune;
      const vg = c.createGain();
      vg.gain.setValueAtTime(0, t);
      vg.gain.linearRampToValueAtTime(vol * scale, t + 0.025);
      vg.gain.exponentialRampToValueAtTime(0.001, t + len + 0.18);
      v.connect(vg).connect(out);
      v.start(t);
      v.stop(t + len + 0.2);
    }
  }
  return () => out.gain.setTargetAtTime(0, c.currentTime, 0.04);
}

/** ボタン・タブ・一覧の行を押したときに鳴らす。キャプチャで拾うので、途中で stopPropagation されても鳴る。押せないボタンは click が来ない */
export function installClickSound() {
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => ensure());
  document.addEventListener(
    'click',
    (e) => {
      const target = e.target as Element | null;
      const el = target?.closest?.('button, [role="button"]');
      // ウィンドウを閉じるボタン（✕・とじる・もどる・やめる）は、書を選ぶときと同じ控えめな音
      if (el?.getAttribute('data-act') === 'close') {
        setTimeout(playTick, 0);
        return;
      }
      if (el) {
        const kind = el.classList.contains('tab') || el.getAttribute('role') === 'tab' ? 'tab' : 'button';
        setTimeout(() => playClick(kind), 0);
        return;
      }
      // ボタン・タブ以外で押せるもの（スキルブックやボックスの一覧の行など）
      if (target?.closest?.('[data-act]')) setTimeout(playTick, 0);
    },
    true,
  );
}
