// 効果音（攻撃・ダメージ・スキル・宝箱・鉱脈・拾いもの・階段・神殿のジングル）。音のファイルは使わず、WebAudio でその場で作る。
// 音の中身は下の SE の表にある。技の音は、技の id と同じ名前で並べてある。

import { audio } from './sound';

/** 効果音全体の音量 */
const SE_VOLUME = 0.8;
/** 同じ音を続けて鳴らすときの、最短の間隔（秒）。大勢に当たったときに重なって割れないように */
const MIN_GAP = 0.045;

interface Opt {
  /** 鳴り始めるまでの時間（秒） */
  at?: number;
  /** 大きくなりきるまでの時間（秒） */
  attack?: number;
}

/** 音の部品を鳴らす道具。f0 から f1 へ高さを変えながら、len 秒で消える */
interface Synth {
  tone(f0: number, f1: number, len: number, vol: number, o?: Opt & { type?: OscillatorType }): void;
  noise(f0: number, f1: number, len: number, vol: number, o?: Opt & { type?: BiquadFilterType; q?: number }): void;
}

/** 和音（attack をつけるとふわっと立ち上がる。step をつけると1音ずつずらす） */
function chord(s: Synth, hz: number[], len: number, vol: number, o: Opt & { type?: OscillatorType; step?: number } = {}) {
  hz.forEach((f, i) => s.tone(f, f, len, vol, { type: o.type, attack: o.attack, at: (o.at ?? 0) + i * (o.step ?? 0) }));
}

/** 落雷：鋭い「バリッ」と、あとに残るとどろき */
function thunder(s: Synth, at: number, vol = 1) {
  s.noise(3200, 900, 0.13, 0.32 * vol, { type: 'highpass', at });
  s.tone(1400, 90, 0.1, 0.06 * vol, { type: 'square', at });
  s.noise(900, 120, 0.5, 0.26 * vol, { type: 'lowpass', at: at + 0.04 });
}

/** 爆発・衝撃波の「ドーン」 */
function boom(s: Synth, at: number, len: number, vol = 1) {
  s.tone(105, 30, len, 0.38 * vol, { at });
  s.noise(1600, 100, len, 0.32 * vol, { type: 'lowpass', at });
}

/**
 * 石の階段を歩く「ざっざっざ」。暗転（約1秒）のあいだに3歩、だんだん遠ざかる。
 * dir は1歩ごとの高さの変わり方（下りは低く、上りは高くなる）
 */
const stairs = (dir: 1 | -1) => (s: Synth) => {
  for (let i = 0; i < 3; i++) {
    const at = 0.04 + i * 0.27;
    const k = 1 + dir * 0.09 * i;
    const v = 1 - i * 0.2;
    // 砂まじりの石を踏む、擦れる音
    s.noise(1500 * k, 1000 * k, 0.15, 0.34 * v, { at, attack: 0.03, q: 0.8 });
    s.noise(3600 * k, 2400 * k, 0.1, 0.14 * v, { at: at + 0.02, attack: 0.03 });
    s.tone(125 * k, 75 * k, 0.08, 0.16 * v, { at: at + 0.01 });
    // 壁に返る響き
    s.noise(1300 * k, 900 * k, 0.12, 0.06 * v, { at: at + 0.13, attack: 0.03 });
  }
};

/** 2段階の書の1段目：力が湧きあがる音 */
const stance = (base: number) => (s: Synth) => {
  s.tone(base, base * 4, 0.5, 0.07, { type: 'triangle', attack: 0.3 });
  s.noise(800, 5000, 0.5, 0.06, { attack: 0.3, q: 1 });
  chord(s, [base * 2, base * 3, base * 4], 0.7, 0.06, { at: 0.35, attack: 0.02 });
};

const SE = {
  // ---------------------------------------------------------------- 自分の攻撃
  sword: (s: Synth) => {
    s.noise(900, 3400, 0.13, 0.3, { attack: 0.035, q: 1.2 });
    s.tone(2700, 2200, 0.06, 0.012, { type: 'triangle', at: 0.03 });
  },
  staff: (s: Synth) => {
    s.tone(520, 980, 0.16, 0.09);
    s.tone(1040, 1960, 0.12, 0.03, { type: 'triangle' });
    s.noise(4200, 2000, 0.1, 0.04);
  },
  shield: (s: Synth) => {
    s.noise(800, 260, 0.11, 0.2, { type: 'lowpass' });
    s.tone(180, 80, 0.12, 0.18);
  },
  /** 技の予備動作で力をためる音 */
  cast: (s: Synth) => {
    s.tone(300, 900, 0.3, 0.035, { attack: 0.22 });
    s.noise(1800, 5200, 0.3, 0.03, { attack: 0.22, q: 1.5 });
  },

  // ---------------------------------------------------------------- 敵の攻撃
  enemySwing: (s: Synth) => s.noise(700, 1900, 0.14, 0.36, { attack: 0.03, q: 1 }),
  enemyLunge: (s: Synth) => {
    s.noise(450, 1200, 0.14, 0.3, { attack: 0.03 });
    s.tone(190, 330, 0.1, 0.06);
  },
  enemySlam: (s: Synth) => boom(s, 0, 0.32, 0.85),
  enemyShoot: (s: Synth) => {
    s.noise(900, 380, 0.24, 0.25, { q: 0.8 });
    s.tone(320, 120, 0.18, 0.05, { type: 'sawtooth' });
  },

  // ---------------------------------------------------------------- ダメージ
  hit: (s: Synth) => {
    s.noise(1700, 500, 0.07, 0.26, { q: 0.8 });
    s.tone(240, 90, 0.09, 0.18, { type: 'triangle' });
  },
  /** 会心の一撃 */
  crit: (s: Synth) => {
    s.noise(1700, 500, 0.08, 0.28, { q: 0.8 });
    s.noise(4600, 1800, 0.14, 0.2);
    s.tone(900, 300, 0.12, 0.05, { type: 'square' });
    s.tone(130, 45, 0.18, 0.26);
  },
  kill: (s: Synth) => {
    s.tone(430, 70, 0.28, 0.13, { type: 'triangle' });
    s.noise(1300, 200, 0.26, 0.17, { type: 'lowpass' });
  },
  bossKill: (s: Synth) => {
    boom(s, 0, 0.9);
    s.tone(300, 40, 0.8, 0.12, { type: 'sawtooth' });
    boom(s, 0.35, 1, 0.7);
  },
  /** 自分がダメージを受けた */
  hurt: (s: Synth) => {
    s.tone(210, 70, 0.18, 0.12, { type: 'sawtooth' });
    s.noise(900, 250, 0.16, 0.28, { type: 'lowpass' });
    s.tone(115, 50, 0.2, 0.22);
  },
  /** 障壁などで受け止めた */
  block: (s: Synth) => {
    s.tone(1400, 1250, 0.2, 0.08);
    s.tone(2100, 1900, 0.14, 0.04);
  },
  /** 見切りでかわした */
  dodge: (s: Synth) => s.noise(700, 3200, 0.13, 0.36, { attack: 0.05, q: 1.4 }),
  /** 反射の盾で飛び道具を跳ね返した */
  reflected: (s: Synth) => {
    s.tone(1300, 2300, 0.18, 0.08, { type: 'triangle' });
    s.noise(3000, 6000, 0.1, 0.1);
  },

  // ---------------------------------------------------------------- 宝箱・鉱脈
  /** 宝箱のふたが開く：留め金の「カチャ」と、木のきしみ */
  chest: (s: Synth) => {
    s.noise(2600, 1800, 0.04, 0.3, { q: 1.5 });
    s.tone(1500, 1200, 0.05, 0.04, { type: 'triangle' });
    s.tone(150, 260, 0.2, 0.06, { type: 'sawtooth', at: 0.05, attack: 0.06 });
    s.noise(500, 900, 0.2, 0.2, { at: 0.05, attack: 0.06, q: 2 });
    s.tone(120, 80, 0.12, 0.2, { at: 0.2 });
  },
  /** 鍵付きの宝箱をこじ開ける：錠が壊れる「バキッ」 */
  chestLocked: (s: Synth) => {
    s.noise(1800, 500, 0.1, 0.3);
    s.tone(190, 70, 0.14, 0.26, { type: 'triangle' });
    chord(s, [1720, 2350], 0.2, 0.03, { type: 'triangle', at: 0.02 });
    s.tone(150, 260, 0.2, 0.06, { type: 'sawtooth', at: 0.14, attack: 0.06 });
    s.noise(500, 900, 0.2, 0.2, { at: 0.14, attack: 0.06, q: 2 });
  },
  /** 宝箱の中身：ゴールドの「チャリン」 */
  lootGold: (s: Synth) => chord(s, [2093, 2794, 2349, 3136], 0.22, 0.075, { type: 'triangle', step: 0.06, at: 0.25 }),
  /** 宝箱の中身：薬・鉱石 */
  lootItem: (s: Synth) => chord(s, [659, 880, 1175], 0.3, 0.07, { step: 0.08, at: 0.25, attack: 0.01 }),
  /** 宝箱の中身：未鑑定の本（あやしい響き） */
  lootBook: (s: Synth) => {
    chord(s, [311, 440, 622, 880], 0.8, 0.055, { step: 0.1, at: 0.25, attack: 0.05 });
    s.noise(3500, 1200, 0.8, 0.06, { at: 0.3, attack: 0.3, q: 1.5 });
  },
  /** 踏破の宝箱 */
  lootConquer: (s: Synth) => {
    chord(s, [523, 659, 784], 0.2, 0.07, { type: 'triangle', step: 0.12, at: 0.25 });
    chord(s, [523, 784, 1047], 1, 0.07, { type: 'triangle', at: 0.63, attack: 0.01 });
  },
  /** 古代遺跡の秘宝 */
  lootTreasure: (s: Synth) => {
    chord(s, [392, 523, 659, 784, 1047], 0.3, 0.07, { type: 'triangle', step: 0.13, at: 0.25 });
    chord(s, [262, 523, 659, 784, 1047], 2, 0.06, { type: 'triangle', at: 0.92, attack: 0.02 });
    s.noise(4000, 8000, 1.6, 0.05, { at: 0.9, attack: 0.4 });
  },
  /** 鉱脈をたたく「カン！」 */
  mine: (s: Synth) => {
    s.noise(3200, 1500, 0.05, 0.28);
    chord(s, [1180, 1790, 2930], 0.3, 0.04, { type: 'triangle' });
    s.tone(220, 110, 0.08, 0.12);
  },
  /** 鉱脈が崩れて、鉱石がこぼれる */
  mineBreak: (s: Synth) => {
    s.noise(1400, 250, 0.35, 0.34, { type: 'lowpass' });
    s.tone(140, 50, 0.25, 0.24);
    [0.12, 0.19, 0.27, 0.38].forEach((at, i) => s.noise(2400 - i * 300, 1200, 0.05, 0.2, { at, q: 1.5 }));
    chord(s, [1568, 2093, 2637], 0.35, 0.04, { type: 'triangle', step: 0.07, at: 0.15 });
  },

  // ---------------------------------------------------------------- 落ちているものを拾う
  pickGold: (s: Synth) => chord(s, [2349, 3136], 0.14, 0.06, { type: 'triangle', step: 0.05 }),
  /** 回復薬・エーテル：びんの「ポコッ」 */
  pickPotion: (s: Synth) => {
    s.tone(420, 900, 0.1, 0.13);
    s.tone(1320, 1320, 0.22, 0.06, { at: 0.07 });
  },
  /** 鉱石：石の「コツッ」と、結晶のきらめき */
  pickOre: (s: Synth) => {
    s.noise(1600, 900, 0.04, 0.25, { q: 1.5 });
    chord(s, [1175, 1760], 0.2, 0.05, { type: 'triangle', step: 0.04 });
  },
  /** 魔物の素材：やわらかい「ポッ」 */
  pickMat: (s: Synth) => {
    s.tone(300, 520, 0.09, 0.11, { type: 'triangle' });
    s.tone(784, 784, 0.16, 0.045, { at: 0.06 });
  },

  // ---------------------------------------------------------------- 階段
  stairsDown: stairs(-1),
  stairsUp: stairs(1),

  // ---------------------------------------------------------------- 神殿
  /** EXPをSPに変えたときのジングル：鐘が鳴り、竪琴が駆けあがって、明るい和音が広がる */
  blessing: (s: Synth) => {
    // 鐘（倍音をずらした音を重ねる）
    s.tone(587, 587, 1.8, 0.09);
    s.tone(1620, 1620, 1.1, 0.03);
    s.tone(3170, 3170, 0.5, 0.015);
    // 竪琴
    chord(s, [587, 740, 880, 1175, 1480, 1760], 0.5, 0.055, { type: 'triangle', step: 0.085, at: 0.2 });
    // 祝福の和音
    chord(s, [294, 440, 587, 740], 2, 0.05, { at: 0.72, attack: 0.2 });
    chord(s, [1175, 1480, 2349], 1.4, 0.025, { type: 'triangle', at: 0.76, attack: 0.02 });
    s.noise(5000, 9000, 1.4, 0.04, { at: 0.7, attack: 0.5 });
  },

  // ---------------------------------------------------------------- わが家
  /** ベッドで休むときのジングル：オルゴールの子守歌がゆっくり下りてきて、やわらかい和音に包まれる */
  rest: (s: Synth) => {
    const notes: [number, number][] = [
      [0, 880],
      [0.24, 784],
      [0.48, 698],
      [0.84, 784],
      [1.08, 587],
      [1.44, 523],
      [1.8, 698],
    ];
    for (const [at, f] of notes) {
      s.tone(f, f, 1.1, 0.085, { at, type: 'triangle', attack: 0.006 });
      // オルゴールの金属の響き
      s.tone(f * 4, f * 4, 0.35, 0.016, { at });
    }
    chord(s, [175, 262, 349], 1.5, 0.05, { attack: 0.3 });
    chord(s, [196, 233, 349], 1, 0.045, { at: 0.84, attack: 0.2 });
    chord(s, [175, 262, 349, 440], 2, 0.045, { at: 1.5, attack: 0.35 });
  },

  // ---------------------------------------------------------------- 技：剣
  smash: (s: Synth) => {
    s.noise(600, 2400, 0.16, 0.24, { attack: 0.03 });
    s.tone(145, 45, 0.24, 0.28, { at: 0.03 });
  },
  spin: (s: Synth) => {
    s.noise(700, 3600, 0.28, 0.5, { attack: 0.1, q: 1.2 });
    s.noise(1300, 4200, 0.2, 0.32, { at: 0.12, attack: 0.05, q: 1.2 });
  },
  dash: (s: Synth) => {
    s.noise(500, 4500, 0.32, 0.3, { attack: 0.13 });
    s.tone(400, 900, 0.22, 0.04);
  },
  wave: (s: Synth) => {
    s.noise(1500, 5500, 0.22, 0.2, { attack: 0.03 });
    s.tone(1300, 500, 0.26, 0.07, { type: 'triangle' });
  },
  rush: (s: Synth) => {
    s.noise(400, 2800, 0.22, 0.4, { attack: 0.06 });
    s.noise(2600, 5200, 0.14, 0.32, { at: 0.1, attack: 0.02 });
  },
  flame: (s: Synth) => {
    s.noise(300, 1500, 0.8, 0.6, { type: 'lowpass', attack: 0.15 });
    s.tone(70, 115, 0.6, 0.06, { type: 'sawtooth', attack: 0.1 });
  },
  blades: (s: Synth) => {
    for (let i = 0; i < 9; i++) {
      const at = i * 0.165;
      const k = i % 2 ? 1.25 : 1;
      s.noise(2400 * k, 5600 * k, 0.09, 0.28, { at, attack: 0.015, q: 1.2 });
      s.tone(3200 * k, 2600 * k, 0.06, 0.015, { type: 'triangle', at });
    }
  },
  // ---------------------------------------------------------------- 技：魔術
  firebolt: (s: Synth) => {
    s.noise(500, 1600, 0.26, 0.45, { attack: 0.02, q: 0.7 });
    s.tone(180, 420, 0.2, 0.05, { type: 'sawtooth' });
  },
  heal: (s: Synth) => chord(s, [523, 659, 784, 1047], 0.4, 0.07, { step: 0.07, attack: 0.01 }),
  barrier: (s: Synth) => {
    chord(s, [392, 587, 880], 0.6, 0.06, { attack: 0.03 });
    s.noise(3000, 6000, 0.4, 0.04, { attack: 0.1 });
  },
  bolt: (s: Synth) => thunder(s, 0),
  frost: (s: Synth) => {
    chord(s, [2093, 2637, 3136, 3951], 0.35, 0.035, { step: 0.045 });
    s.noise(5200, 2500, 0.5, 0.14);
  },
  storm: (s: Synth) => {
    thunder(s, 0);
    thunder(s, 0.14, 0.8);
    thunder(s, 0.31, 0.9);
    s.noise(400, 80, 1.3, 0.28, { type: 'lowpass', at: 0.1, attack: 0.1 });
  },
  // ---------------------------------------------------------------- 技：盾
  shieldbash: (s: Synth) => {
    s.tone(150, 50, 0.22, 0.3);
    s.noise(1400, 400, 0.09, 0.26);
    chord(s, [620, 933], 0.28, 0.04, { type: 'triangle' });
  },
  ironwall: (s: Synth) => {
    chord(s, [220, 331, 497], 0.55, 0.08, { type: 'triangle' });
    s.noise(1500, 900, 0.06, 0.2);
  },
  charge: (s: Synth) => {
    s.noise(250, 1000, 0.3, 0.3, { type: 'lowpass', attack: 0.06 });
    s.tone(125, 60, 0.3, 0.2, { at: 0.06 });
  },
  reflect: (s: Synth) => {
    s.tone(880, 1320, 0.32, 0.11);
    s.tone(1760, 1760, 0.35, 0.035, { at: 0.06 });
  },
  sanctuary: (s: Synth) => chord(s, [262, 392, 523, 659], 1.2, 0.055, { attack: 0.18 }),
  bulwark: (s: Synth) => {
    chord(s, [98, 147], 0.55, 0.06, { type: 'sawtooth', attack: 0.04 });
    s.tone(70, 55, 0.4, 0.2);
    s.tone(784, 784, 0.4, 0.05, { at: 0.05 });
  },
  /** 奥義・不落の最後の衝撃波 */
  bulwarkEnd: (s: Synth) => boom(s, 0, 0.6),
  // ---------------------------------------------------------------- 技：2段階の書
  kenkiup: stance(220),
  manaup: stance(294),
  oathup: stance(196),
  zantetsu: (s: Synth) => {
    [1568, 1760, 2093].forEach((f, i) => {
      s.noise(3000, 6500, 0.15, 0.14, { at: i * 0.09, attack: 0.03 });
      s.tone(f, f, 0.28, 0.035, { type: 'triangle', at: i * 0.09 });
    });
  },
  meteor: (s: Synth) => {
    s.tone(1400, 200, 0.22, 0.06);
    boom(s, 0.08, 0.7);
    boom(s, 0.2, 0.6, 0.6);
  },
  judgment: (s: Synth) => {
    boom(s, 0, 0.5, 0.85);
    s.noise(4200, 800, 0.4, 0.14);
    chord(s, [523, 784, 1047], 0.9, 0.06, { at: 0.03 });
  },
} satisfies Record<string, (s: Synth) => void>;

export type SeName = keyof typeof SE;

/** ジングル：高さを変えずに鳴らし、続けて鳴らすときは前のものを消して最初から鳴らす */
const JINGLES = new Set<SeName>(['blessing', 'rest']);
let jingle: GainNode | null = null;

let bus: GainNode | null = null;
const last: Partial<Record<SeName, number>> = {};

/** 効果音を鳴らす。vol は大きさ（遠くの敵は小さくする）。技の id をそのまま渡してもよい（音のない名前なら何もしない） */
export function playSe(name: SeName | (string & {}), vol = 1) {
  if (!Object.hasOwn(SE, name) || vol <= 0) return;
  const key = name as SeName;
  const a = audio();
  if (!a || a.c.state !== 'running') return;
  const { c, master, noise } = a;
  const now = c.currentTime;
  if (now - (last[key] ?? -1) < MIN_GAP) return;
  last[key] = now;
  if (!bus) {
    // たくさん重なっても音が割れないように、大きすぎるところを抑える
    bus = c.createGain();
    bus.gain.value = SE_VOLUME;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.ratio.value = 6;
    comp.attack.value = 0.002;
    comp.release.value = 0.12;
    bus.connect(comp).connect(master);
  }
  let out = bus;
  // 1回ごとに少しだけ高さを変えて、単調にならないようにする
  let pitch = 0.96 + Math.random() * 0.08;
  if (JINGLES.has(key)) {
    pitch = 1;
    jingle?.gain.setTargetAtTime(0, now, 0.04);
    out = jingle = c.createGain();
    out.connect(bus);
  }

  /** 音量の山をつけて、src を鳴らす */
  const play = (src: OscillatorNode | AudioBufferSourceNode, node: AudioNode, len: number, v: number, o: Opt | undefined, t: number) => {
    const attack = Math.min(o?.attack ?? 0.003, len * 0.9);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v * vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    node.connect(g).connect(out);
    if (src instanceof AudioBufferSourceNode) src.start(t, Math.random() * 0.5);
    else src.start(t);
    src.stop(t + len + 0.01);
  };
  SE[key]({
    tone(f0, f1, len, v, o) {
      const t = now + 0.003 + (o?.at ?? 0);
      const osc = c.createOscillator();
      osc.type = o?.type ?? 'sine';
      osc.frequency.setValueAtTime(f0 * pitch, t);
      osc.frequency.exponentialRampToValueAtTime(f1 * pitch, t + len);
      play(osc, osc, len, v, o, t);
    },
    noise(f0, f1, len, v, o) {
      const t = now + 0.003 + (o?.at ?? 0);
      const n = c.createBufferSource();
      n.buffer = noise;
      n.loop = true;
      const f = c.createBiquadFilter();
      f.type = o?.type ?? 'bandpass';
      f.Q.value = o?.q ?? 0.7;
      f.frequency.setValueAtTime(f0 * pitch, t);
      f.frequency.exponentialRampToValueAtTime(f1 * pitch, t + len);
      n.connect(f);
      play(n, f, len, v, o, t);
    },
  });
}
