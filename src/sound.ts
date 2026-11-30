// ボタンやタブを押したときの短い音（plane プロジェクトと同じ音）。
// 音のファイルは使わず、WebAudio でその場で作る。
// ボタンは木を軽く叩いたような「コッ」、タブは少し高く軽い「チッ」。

let ctx: AudioContext | null = null;
let master: GainNode;
let noiseBuffer: AudioBuffer;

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
  master.gain.value = 0.9;
  master.connect(ctx.destination);
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return ctx;
}

/** 効果音（se.ts）から使う、音の出口とノイズ */
export function audio(): { c: AudioContext; master: GainNode; noise: AudioBuffer } | null {
  const c = ensure();
  return c && { c, master, noise: noiseBuffer };
}

export function playClick(kind: 'button' | 'tab') {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + 0.005;
  const tab = kind === 'tab';
  const len = tab ? 0.035 : 0.06;

  // 音の芯：高いところから一瞬で下がる正弦波
  const o = c.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(tab ? 2300 : 1250, t);
  o.frequency.exponentialRampToValueAtTime(tab ? 1500 : 520, t + len);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(tab ? 0.06 : 0.11, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + len + 0.02);

  // 当たった瞬間の「カ」：ノイズをごく短く
  const n = c.createBufferSource();
  n.buffer = noiseBuffer;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = tab ? 5000 : 2800;
  bp.Q.value = 1.2;
  const ng = c.createGain();
  ng.gain.setValueAtTime(tab ? 0.05 : 0.08, t);
  ng.gain.exponentialRampToValueAtTime(0.001, t + 0.018);
  n.connect(bp).connect(ng).connect(master);
  n.start(t, Math.random());
  n.stop(t + 0.03);
}

/**
 * ボタン・タブ以外（一覧の行など）を押したときの「カチッ」。
 * スイッチを入れたような、2回の短い当たり：低めの「カ」のすぐあとに、高く乾いた「チッ」。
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
    bp.Q.value = 2.5;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    n.connect(bp).connect(g).connect(master);
    n.start(t, Math.random());
    n.stop(t + len + 0.01);
  };
  hit(t0, 2200, 0.16, 0.012); // カ
  hit(t0 + 0.028, 4200, 0.12, 0.02); // チッ

  // 「チッ」に少しだけ金属っぽい芯を足す
  const t = t0 + 0.028;
  const o = c.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(3400, t);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.035, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.05);
}

/** 足もとの地面：草・土の道・木の床・石の床 */
export type Ground = 'grass' | 'dirt' | 'wood' | 'stone';

/** 足音全体の音量。何度も鳴るので、ボタンの音より控えめにする */
const STEP_VOLUME = 0.7;

/** 足音の作り：擦れる音（ノイズ）の高さ・鋭さ・大きさ・長さと、踏みこむ低い音の高さ・大きさ・長さ */
const STEP: Record<Ground, { freq: number; q: number; vol: number; len: number; soft: number; low: number; lowVol: number; lowLen: number; echo: number }> = {
  grass: { freq: 3000, q: 0.6, vol: 0.05, len: 0.075, soft: 0.016, low: 90, lowVol: 0.03, lowLen: 0.05, echo: 0 },
  dirt: { freq: 1100, q: 0.8, vol: 0.08, len: 0.055, soft: 0.004, low: 105, lowVol: 0.06, lowLen: 0.06, echo: 0 },
  wood: { freq: 850, q: 1.4, vol: 0.06, len: 0.035, soft: 0.002, low: 175, lowVol: 0.11, lowLen: 0.07, echo: 0 },
  stone: { freq: 1900, q: 1.1, vol: 0.09, len: 0.03, soft: 0.002, low: 125, lowVol: 0.06, lowLen: 0.045, echo: 0.22 },
};

/** 足音。左右の足と1歩ごとのばらつきで、少しずつ高さと大きさを変える。石の床では小さく響く */
export function playFootstep(ground: Ground, left: boolean) {
  const c = ensure();
  if (!c || c.state !== 'running') return;
  const s = STEP[ground];
  const pitch = (left ? 1.04 : 0.96) * (0.93 + Math.random() * 0.14);
  const loud = STEP_VOLUME * (0.8 + Math.random() * 0.3);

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
    n.start(t, Math.random());
    n.stop(t + s.soft + s.len + 0.01);
  };
  const t = c.currentTime + 0.003;
  hit(t, 1);
  if (s.echo) hit(t + 0.11, s.echo);

  const o = c.createOscillator();
  o.frequency.setValueAtTime(s.low * pitch, t);
  o.frequency.exponentialRampToValueAtTime(s.low * pitch * 0.6, t + s.lowLen);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(s.lowVol * loud, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0005, t + s.lowLen);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + s.lowLen + 0.01);
}

/**
 * 討伐完了の演出の音：delay 秒後に印を押す「ドン」、続けて短いファンファーレ。
 * 返した関数を呼ぶと、途中で静かに止める（演出を飛ばしたとき）
 */
export function playBountyFanfare(delay: number): () => void {
  const c = ensure();
  if (!c) return () => {};
  const out = c.createGain();
  out.connect(master);
  const t0 = c.currentTime + delay;

  // 印の「ドン」：低く落ちる正弦波と、紙を叩くノイズ
  const o = c.createOscillator();
  o.frequency.setValueAtTime(170, t0);
  o.frequency.exponentialRampToValueAtTime(45, t0 + 0.18);
  const g = c.createGain();
  g.gain.setValueAtTime(0.4, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.25);
  o.connect(g).connect(out);
  o.start(t0);
  o.stop(t0 + 0.27);
  const n = c.createBufferSource();
  n.buffer = noiseBuffer;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1400;
  const ng = c.createGain();
  ng.gain.setValueAtTime(0.22, t0);
  ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09);
  n.connect(lp).connect(ng).connect(out);
  n.start(t0, Math.random());
  n.stop(t0 + 0.1);

  // ファンファーレ：[始まり, 長さ, 高さ（Hz）]
  const notes: [number, number, number][] = [
    [0.25, 0.14, 392],
    [0.39, 0.14, 494],
    [0.53, 0.14, 587],
    [0.67, 0.3, 784],
    [0.97, 0.14, 659],
    [1.11, 0.8, 784],
    [1.11, 0.8, 494],
    [1.11, 0.8, 587],
  ];
  for (const [at, len, hz] of notes) {
    const t = t0 + at;
    const v = c.createOscillator();
    v.type = 'triangle';
    v.frequency.value = hz;
    const vg = c.createGain();
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(0.09, t + 0.015);
    vg.gain.exponentialRampToValueAtTime(0.001, t + len + 0.12);
    v.connect(vg).connect(out);
    v.start(t);
    v.stop(t + len + 0.14);
  }
  return () => out.gain.setTargetAtTime(0, c.currentTime, 0.03);
}

/** ボタン・タブ・一覧の行を押したときに鳴らす。キャプチャで拾うので、途中で stopPropagation されても鳴る。押せないボタンは click が来ない */
export function installClickSound() {
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => ensure());
  document.addEventListener(
    'click',
    (e) => {
      const target = e.target as Element | null;
      const el = target?.closest?.('button, [role="button"]');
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
