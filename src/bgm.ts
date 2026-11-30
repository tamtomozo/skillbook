// スキルブック・装備・アイテムのウィンドウを開いているあいだの、シンプルなドラムのBGM。
// 音のファイルは使わず、WebAudio でその場で作る。

import { audio } from './sound';

/** BGMの音量 */
const BGM_VOLUME = 0.3;
/** 速さ（1分あたりの拍数） */
const BPM = 92;
/** 裏の16分音符を遅らせる割合（0 で均等。少し跳ねさせる） */
const SWING = 0.16;
/** 先に予約しておく時間と、予約を足す間隔（秒） */
const AHEAD = 0.3;
const TICK = 0.1;

// 2小節（16分音符 32個）のくり返し。数字は強さ（1〜9）、. は休み
const KICK = /* */ '9......5..8.....9..6......8.....';
const SNARE = /**/ '....8.......8.......8.......8..3';
const HAT = /*  */ '6.3.5.3.6.3.5.336.3.5.3.6.3.5...';
const OPEN = /* */ '..............................5.';

interface Track {
  gain: GainNode;
  timer: number;
  /** 次に予約する16分音符の番号と、その時刻 */
  step: number;
  next: number;
}

let track: Track | null = null;

type Audio = NonNullable<ReturnType<typeof audio>>;

function noiseHit(a: Audio, out: AudioNode, t: number, type: BiquadFilterType, freq: number, len: number, vol: number) {
  const { c } = a;
  const n = c.createBufferSource();
  n.buffer = a.noise;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0005, t + len);
  n.connect(f).connect(g).connect(out);
  n.start(t, Math.random());
  n.stop(t + len + 0.01);
}

function toneHit(a: Audio, out: AudioNode, t: number, f0: number, f1: number, len: number, vol: number, type: OscillatorType = 'sine') {
  const { c } = a;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + len * 0.5);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0005, t + len);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + len + 0.01);
}

/** 16分音符1つぶんを鳴らす */
function playStep(a: Audio, out: AudioNode, step: number, t: number) {
  const vel = (pat: string) => (Number(pat[step]) || 0) / 9;
  const k = vel(KICK);
  if (k) toneHit(a, out, t, 130, 45, 0.26, 0.5 * k);
  const s = vel(SNARE);
  if (s) {
    noiseHit(a, out, t, 'bandpass', 1900, 0.15, 0.42 * s);
    toneHit(a, out, t, 210, 150, 0.1, 0.16 * s, 'triangle');
  }
  const h = vel(HAT);
  if (h) noiseHit(a, out, t, 'highpass', 7500, 0.04, 0.16 * h);
  const o = vel(OPEN);
  if (o) noiseHit(a, out, t, 'highpass', 7000, 0.22, 0.14 * o);
}

function schedule() {
  const a = audio();
  if (!a || !track || document.hidden) return;
  const now = a.c.currentTime;
  const len = 60 / BPM / 4;
  // ほかのタブを見ていたなどで遅れたぶんは、鳴らさずに飛ばす
  while (track.next < now) {
    track.next += len;
    track.step = (track.step + 1) % KICK.length;
  }
  while (track.next < now + AHEAD) {
    playStep(a, track.gain, track.step, track.next + (track.step % 2 ? len * SWING : 0));
    track.next += len;
    track.step = (track.step + 1) % KICK.length;
  }
}

/** ドラムのBGMを始める・止める（始まっているときに on にしても、そのまま続く） */
export function setMenuDrums(on: boolean) {
  if (on === !!track) return;
  if (track) {
    const { gain, timer } = track;
    track = null;
    clearInterval(timer);
    gain.gain.setTargetAtTime(0, gain.context.currentTime, 0.05);
    setTimeout(() => gain.disconnect(), 600);
    return;
  }
  const a = audio();
  if (!a) return;
  const gain = a.c.createGain();
  gain.gain.value = BGM_VOLUME;
  gain.connect(a.master);
  track = { gain, timer: window.setInterval(schedule, TICK * 1000), step: 0, next: a.c.currentTime + 0.08 };
  schedule();
}
