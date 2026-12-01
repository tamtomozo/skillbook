// 効果音（攻撃・ダメージ・スキル・宝箱・鉱脈・拾いもの・階段・神殿のジングル・ゲームオーバー）。
// 音のファイルは使わず、WebAudio でその場で作る。
// 音の中身は下の SE の表にある。技の音は、技の id と同じ名前で並べてある。
// 全体的に哀しみとホラー感のある、暗く冷たい響きに調整してある。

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
  tone(f0: number, f1: number, len: number, vol: number, o?: Opt & { type?: OscillatorType; detune?: number }): void;
  noise(f0: number, f1: number, len: number, vol: number, o?: Opt & { type?: BiquadFilterType; q?: number }): void;
}

/** 和音（attack をつけるとふわっと立ち上がる。step をつけると1音ずつずらす） */
function chord(s: Synth, hz: number[], len: number, vol: number, o: Opt & { type?: OscillatorType; step?: number; detune?: number } = {}) {
  hz.forEach((f, i) =>
    s.tone(f, f, len, vol, { type: o.type, attack: o.attack, detune: o.detune, at: (o.at ?? 0) + i * (o.step ?? 0) }),
  );
}

/** 古い教会・弔鐘のような、少し不協和な倍音を持つ鐘 */
function bell(s: Synth, base: number, len: number, vol: number, at = 0) {
  s.tone(base, base * 0.996, len, vol, { at, attack: 0.008 });
  s.tone(base * 1.5, base * 1.495, len * 0.72, vol * 0.42, { at, attack: 0.008 });
  // 金属のわずかにずれた倍音で不穏さを出す
  s.tone(base * 2.39, base * 2.38, len * 0.45, vol * 0.22, { at, attack: 0.005 });
  s.tone(base * 3.62, base * 3.6, len * 0.25, vol * 0.1, { at });
}

/** 落雷：鋭い「バリッ」と、あとに残るとどろき */
function thunder(s: Synth, at: number, vol = 1) {
  s.noise(2800, 780, 0.14, 0.3 * vol, { type: 'highpass', at });
  s.tone(1200, 80, 0.11, 0.055 * vol, { type: 'square', at });
  s.noise(750, 95, 0.55, 0.26 * vol, { type: 'lowpass', at: at + 0.04 });
}

/** 爆発・衝撃波の「ドーン」 */
function boom(s: Synth, at: number, len: number, vol = 1) {
  s.tone(95, 28, len, 0.38 * vol, { at });
  s.noise(1350, 85, len, 0.32 * vol, { type: 'lowpass', at });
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
    // 砂まじりの冷たい石を踏む音
    s.noise(1300 * k, 850 * k, 0.16, 0.32 * v, { at, attack: 0.03, q: 0.85 });
    s.noise(3100 * k, 1900 * k, 0.1, 0.12 * v, { at: at + 0.02, attack: 0.03 });
    s.tone(105 * k, 62 * k, 0.09, 0.17 * v, { at: at + 0.01 });
    // 暗い壁に返る響き
    s.noise(1100 * k, 720 * k, 0.14, 0.07 * v, { at: at + 0.14, attack: 0.03 });
  }
};

/** 2段階の書の1段目：不穏な力が湧きあがる音 */
const stance = (base: number) => (s: Synth) => {
  s.tone(base * 0.85, base * 3, 0.55, 0.065, { type: 'triangle', attack: 0.32 });
  s.noise(650, 4000, 0.52, 0.055, { attack: 0.3, q: 1.1 });
  chord(s, [base * 1.5, base * 2, base * 2.38, base * 3], 0.8, 0.05, { at: 0.35, attack: 0.03 });
};

const SE = {
  // ---------------------------------------------------------------- 自分の攻撃
  sword: (s: Synth) => {
    s.noise(820, 3000, 0.13, 0.29, { attack: 0.035, q: 1.2 });
    s.tone(2200, 1750, 0.06, 0.012, { type: 'triangle', at: 0.03 });
  },
  staff: (s: Synth) => {
    s.tone(390, 660, 0.17, 0.08);
    s.tone(585, 990, 0.14, 0.03, { type: 'triangle', detune: -6 });
    s.noise(3200, 1500, 0.12, 0.04);
  },
  shield: (s: Synth) => {
    s.noise(720, 230, 0.12, 0.2, { type: 'lowpass' });
    s.tone(160, 70, 0.13, 0.18);
  },
  /** 技の予備動作で力をためる音 */
  cast: (s: Synth) => {
    s.tone(210, 580, 0.32, 0.035, { attack: 0.22 });
    s.noise(1300, 3800, 0.32, 0.032, { attack: 0.22, q: 1.6 });
  },

  // ---------------------------------------------------------------- 敵の攻撃
  enemySwing: (s: Synth) => s.noise(620, 1650, 0.14, 0.35, { attack: 0.03, q: 1 }),
  enemyLunge: (s: Synth) => {
    s.noise(400, 1050, 0.14, 0.3, { attack: 0.03 });
    s.tone(170, 290, 0.11, 0.06);
  },
  enemySlam: (s: Synth) => boom(s, 0, 0.34, 0.85),
  enemyShoot: (s: Synth) => {
    s.noise(750, 280, 0.25, 0.24, { q: 0.9 });
    s.tone(260, 95, 0.2, 0.055, { type: 'sawtooth' });
  },

  // ---------------------------------------------------------------- ダメージ
  hit: (s: Synth) => {
    s.noise(1500, 440, 0.075, 0.25, { q: 0.85 });
    s.tone(210, 80, 0.095, 0.18, { type: 'triangle' });
  },
  /** 会心の一撃 */
  crit: (s: Synth) => {
    s.noise(1500, 440, 0.085, 0.27, { q: 0.85 });
    s.noise(3800, 1400, 0.15, 0.19);
    s.tone(760, 240, 0.13, 0.045, { type: 'square' });
    s.tone(115, 40, 0.2, 0.26);
  },
  kill: (s: Synth) => {
    s.tone(360, 62, 0.32, 0.12, { type: 'triangle' });
    s.tone(540, 290, 0.28, 0.03, { detune: -8 });
    s.noise(1100, 180, 0.3, 0.17, { type: 'lowpass' });
  },
  bossKill: (s: Synth) => {
    boom(s, 0, 0.95);
    s.tone(240, 38, 0.85, 0.11, { type: 'sawtooth' });
    boom(s, 0.35, 1.05, 0.7);
    bell(s, 196, 1.5, 0.07, 0.15);
  },
  /** 自分がダメージを受けた */
  hurt: (s: Synth) => {
    s.tone(175, 52, 0.2, 0.12, { type: 'sawtooth' });
    s.noise(780, 210, 0.18, 0.28, { type: 'lowpass' });
    s.tone(95, 38, 0.22, 0.22);
  },
  /** 障壁などで受け止めた */
  block: (s: Synth) => {
    s.tone(1180, 1020, 0.22, 0.075);
    s.tone(1760, 1520, 0.16, 0.035);
  },
  /** 見切りでかわした */
  dodge: (s: Synth) => s.noise(620, 2700, 0.13, 0.34, { attack: 0.05, q: 1.4 }),
  /** 反射の盾で飛び道具を跳ね返した */
  reflected: (s: Synth) => {
    s.tone(1100, 1950, 0.2, 0.075, { type: 'triangle' });
    s.noise(2600, 5200, 0.11, 0.09);
  },

  // ---------------------------------------------------------------- 宝箱・鉱脈
  /** 宝箱のふたが開く：留め金の「カチャ」と、重い木のきしみ */
  chest: (s: Synth) => {
    s.noise(2100, 1400, 0.045, 0.28, { q: 1.5 });
    s.tone(1250, 980, 0.055, 0.04, { type: 'triangle' });
    s.tone(115, 195, 0.24, 0.06, { type: 'sawtooth', at: 0.05, attack: 0.07 });
    s.noise(420, 720, 0.24, 0.2, { at: 0.05, attack: 0.07, q: 2.2 });
    s.tone(100, 68, 0.14, 0.2, { at: 0.22 });
  },
  /** 鍵付きの宝箱をこじ開ける：錠が壊れる「バキッ」 */
  chestLocked: (s: Synth) => {
    s.noise(1600, 420, 0.11, 0.3);
    s.tone(170, 60, 0.16, 0.26, { type: 'triangle' });
    chord(s, [1420, 1980], 0.24, 0.03, { type: 'triangle', at: 0.02 });
    s.tone(115, 195, 0.24, 0.06, { type: 'sawtooth', at: 0.14, attack: 0.07 });
    s.noise(420, 720, 0.24, 0.2, { at: 0.14, attack: 0.07, q: 2.2 });
  },
  /** 宝箱の中身：古びた銀貨・金貨の冷たい響き（短調） */
  lootGold: (s: Synth) => chord(s, [1175, 1760, 1397, 2093], 0.28, 0.065, { type: 'triangle', step: 0.065, at: 0.26 }),
  /** 宝箱の中身：薬・鉱石（Aマイナー） */
  lootItem: (s: Synth) => chord(s, [440, 523.25, 659.25], 0.35, 0.065, { step: 0.085, at: 0.26, attack: 0.015 }),
  /** 宝箱の中身：未鑑定の本（あやしく冷たい響き） */
  lootBook: (s: Synth) => {
    chord(s, [311.13, 440, 622.25, 880], 0.95, 0.055, { step: 0.11, at: 0.25, attack: 0.05, detune: -6 });
    s.noise(2900, 900, 0.9, 0.06, { at: 0.3, attack: 0.3, q: 1.6 });
  },
  /** 踏破の宝箱（哀愁ある短調の達成和音） */
  lootConquer: (s: Synth) => {
    chord(s, [440, 523.25, 659.25], 0.26, 0.065, { type: 'triangle', step: 0.13, at: 0.25 });
    chord(s, [293.66, 440, 523.25, 659.25], 1.15, 0.06, { type: 'triangle', at: 0.66, attack: 0.02, detune: -4 });
  },
  /** 古代遺跡の秘宝（重く悲劇的な開示） */
  lootTreasure: (s: Synth) => {
    chord(s, [293.66, 349.23, 440, 523.25, 659.25], 0.36, 0.065, { type: 'triangle', step: 0.14, at: 0.25 });
    chord(s, [220, 329.63, 440, 523.25, 659.25], 2.1, 0.055, { type: 'triangle', at: 0.96, attack: 0.03, detune: -5 });
    s.noise(2800, 5200, 1.7, 0.045, { at: 0.94, attack: 0.45 });
  },
  /** 鉱脈をたたく「カン！」 */
  mine: (s: Synth) => {
    s.noise(2800, 1300, 0.055, 0.26);
    chord(s, [980, 1490, 2410], 0.34, 0.038, { type: 'triangle' });
    s.tone(195, 95, 0.09, 0.12);
  },
  /** 鉱脈が崩れて、鉱石がこぼれる */
  mineBreak: (s: Synth) => {
    s.noise(1200, 210, 0.38, 0.33, { type: 'lowpass' });
    s.tone(125, 44, 0.27, 0.24);
    [0.12, 0.19, 0.27, 0.38].forEach((at, i) => s.noise(2000 - i * 260, 950, 0.055, 0.19, { at, q: 1.5 }));
    chord(s, [1175, 1397, 1760], 0.4, 0.038, { type: 'triangle', step: 0.075, at: 0.15 });
  },

  // ---------------------------------------------------------------- 落ちているものを拾う
  pickGold: (s: Synth) => chord(s, [1760, 2349], 0.16, 0.052, { type: 'triangle', step: 0.055 }),
  /** 回復薬・エーテル：暗い硝子びんの低い音 */
  pickPotion: (s: Synth) => {
    s.tone(320, 640, 0.11, 0.11);
    s.tone(988, 988, 0.24, 0.05, { at: 0.07 });
  },
  /** 鉱石：石の「コツッ」と、冷たい結晶の響き */
  pickOre: (s: Synth) => {
    s.noise(1400, 750, 0.045, 0.24, { q: 1.5 });
    chord(s, [880, 1318.5], 0.24, 0.045, { type: 'triangle', step: 0.045 });
  },
  /** 魔物の素材：湿った微かな音 */
  pickMat: (s: Synth) => {
    s.tone(240, 410, 0.1, 0.1, { type: 'triangle' });
    s.tone(587.33, 587.33, 0.18, 0.04, { at: 0.06 });
  },

  // ---------------------------------------------------------------- 階段
  stairsDown: stairs(-1),
  stairsUp: stairs(1),

  // ---------------------------------------------------------------- 神殿
  /** EXPをSPに変えたときのジングル：重い弔鐘が鳴り、暗い竪琴が下りて、切ない短調の和音が広がる */
  blessing: (s: Synth) => {
    bell(s, 293.66, 2.0, 0.085); // D4 の重い鐘
    // 静かに下りる D マイナーの竪琴
    chord(s, [587.33, 523.25, 466.16, 440, 349.23, 293.66], 0.65, 0.05, { type: 'triangle', step: 0.095, at: 0.22 });
    // 祈りの余韻（Dm add9）
    chord(s, [146.83, 220, 293.66, 349.23, 329.63], 2.2, 0.046, { at: 0.82, attack: 0.22, detune: -4 });
    s.noise(2400, 4800, 1.5, 0.032, { at: 0.78, attack: 0.55 });
  },

  // ---------------------------------------------------------------- わが家
  /** ベッドで休むときのジングル：壊れかけたオルゴールの寂しい短調の子守歌 */
  rest: (s: Synth) => {
    const notes: [number, number][] = [
      [0, 659.25], // E5
      [0.28, 587.33], // D5
      [0.56, 523.25], // C5
      [0.92, 493.88], // B4
      [1.2, 440.0], // A4
      [1.56, 415.3], // G#4
      [1.92, 440.0], // A4
    ];
    for (const [at, f] of notes) {
      // わずかに音程を揺らした控えめな古いオルゴール
      s.tone(f, f * 0.997, 1.3, 0.048, { at, type: 'sine', attack: 0.012, detune: -5 });
      s.tone(f * 3, f * 2.99, 0.34, 0.007, { at, detune: 7 });
    }
    s.noise(460, 190, 2.9, 0.08, { type: 'bandpass', attack: 0.45, q: 1.4 });
    chord(s, [110, 220, 261.63], 1.6, 0.038, { attack: 0.35 }); // Am
    chord(s, [87.31, 174.61, 220, 329.63], 1.1, 0.032, { at: 0.92, attack: 0.25 }); // Fmaj7
    chord(s, [110, 164.81, 261.63, 329.63], 2.1, 0.038, { at: 1.75, attack: 0.4 }); // Am
  },

  /** ゲームオーバー：重い弔鐘と沈みこむ残響 */
  death: (s: Synth) => {
    bell(s, 196.0, 2.5, 0.1); // G3 の低い鐘
    s.tone(146.83, 65.41, 2.2, 0.09, { attack: 0.08 });
    s.tone(155.56, 69.3, 2.0, 0.045, { attack: 0.12, detune: -7 });
    s.noise(900, 160, 1.9, 0.12, { type: 'lowpass', attack: 0.15 });
  },

  // ---------------------------------------------------------------- 技：剣
  smash: (s: Synth) => {
    s.noise(540, 2100, 0.17, 0.24, { attack: 0.03 });
    s.tone(130, 40, 0.25, 0.28, { at: 0.03 });
  },
  spin: (s: Synth) => {
    s.noise(620, 3200, 0.29, 0.48, { attack: 0.1, q: 1.2 });
    s.noise(1100, 3700, 0.21, 0.3, { at: 0.12, attack: 0.05, q: 1.2 });
  },
  dash: (s: Synth) => {
    s.noise(450, 3900, 0.32, 0.28, { attack: 0.13 });
    s.tone(330, 720, 0.22, 0.04);
  },
  wave: (s: Synth) => {
    s.noise(1300, 4800, 0.22, 0.2, { attack: 0.03 });
    s.tone(1050, 410, 0.27, 0.065, { type: 'triangle' });
  },
  rush: (s: Synth) => {
    s.noise(360, 2500, 0.22, 0.38, { attack: 0.06 });
    s.noise(2200, 4600, 0.15, 0.3, { at: 0.1, attack: 0.02 });
  },
  flame: (s: Synth) => {
    s.noise(260, 1300, 0.82, 0.58, { type: 'lowpass', attack: 0.15 });
    s.tone(62, 102, 0.62, 0.06, { type: 'sawtooth', attack: 0.1 });
  },
  blades: (s: Synth) => {
    for (let i = 0; i < 9; i++) {
      const at = i * 0.165;
      const k = i % 2 ? 1.22 : 1;
      s.noise(2100 * k, 4900 * k, 0.09, 0.26, { at, attack: 0.015, q: 1.2 });
      s.tone(2600 * k, 2050 * k, 0.06, 0.014, { type: 'triangle', at });
    }
  },
  // ---------------------------------------------------------------- 技：魔術
  firebolt: (s: Synth) => {
    s.noise(440, 1400, 0.26, 0.43, { attack: 0.02, q: 0.7 });
    s.tone(155, 360, 0.21, 0.05, { type: 'sawtooth' });
  },
  heal: (s: Synth) => chord(s, [440, 523.25, 659.25, 880], 0.48, 0.065, { step: 0.075, attack: 0.015, detune: -4 }),
  barrier: (s: Synth) => {
    chord(s, [293.66, 440, 659.25], 0.68, 0.058, { attack: 0.035 });
    s.noise(2400, 4800, 0.45, 0.038, { attack: 0.1 });
  },
  bolt: (s: Synth) => thunder(s, 0),
  frost: (s: Synth) => {
    chord(s, [1760, 2093, 2489, 3136], 0.4, 0.032, { step: 0.048 });
    s.noise(4400, 2000, 0.52, 0.13);
  },
  storm: (s: Synth) => {
    thunder(s, 0);
    thunder(s, 0.14, 0.8);
    thunder(s, 0.31, 0.9);
    s.noise(360, 70, 1.35, 0.28, { type: 'lowpass', at: 0.1, attack: 0.1 });
  },
  // ---------------------------------------------------------------- 技：盾
  shieldbash: (s: Synth) => {
    s.tone(135, 45, 0.23, 0.3);
    s.noise(1200, 350, 0.095, 0.25);
    chord(s, [520, 780], 0.3, 0.04, { type: 'triangle' });
  },
  ironwall: (s: Synth) => {
    chord(s, [196, 293.66, 440], 0.6, 0.075, { type: 'triangle' });
    s.noise(1300, 750, 0.065, 0.2);
  },
  charge: (s: Synth) => {
    s.noise(220, 880, 0.3, 0.29, { type: 'lowpass', attack: 0.06 });
    s.tone(112, 52, 0.3, 0.2, { at: 0.06 });
  },
  reflect: (s: Synth) => {
    s.tone(740, 1109, 0.34, 0.1);
    s.tone(1480, 1480, 0.36, 0.032, { at: 0.06 });
  },
  sanctuary: (s: Synth) => chord(s, [220, 329.63, 440, 523.25], 1.35, 0.052, { attack: 0.2, detune: -4 }),
  bulwark: (s: Synth) => {
    chord(s, [87.31, 130.81], 0.58, 0.06, { type: 'sawtooth', attack: 0.04 });
    s.tone(62, 48, 0.42, 0.2);
    s.tone(659.25, 659.25, 0.45, 0.045, { at: 0.05 });
  },
  /** 奥義・不落の最後の衝撃波 */
  bulwarkEnd: (s: Synth) => boom(s, 0, 0.65),
  // ---------------------------------------------------------------- 技：2段階の書
  kenkiup: stance(220),
  manaup: stance(294),
  oathup: stance(196),
  zantetsu: (s: Synth) => {
    [1175, 1397, 1760].forEach((f, i) => {
      s.noise(2600, 5500, 0.16, 0.13, { at: i * 0.09, attack: 0.03 });
      s.tone(f, f, 0.32, 0.035, { type: 'triangle', at: i * 0.09 });
    });
  },
  meteor: (s: Synth) => {
    s.tone(1180, 170, 0.24, 0.06);
    boom(s, 0.08, 0.72);
    boom(s, 0.2, 0.62, 0.6);
  },
  judgment: (s: Synth) => {
    boom(s, 0, 0.52, 0.85);
    s.noise(3400, 680, 0.42, 0.13);
    chord(s, [293.66, 440, 523.25, 659.25], 1.05, 0.055, { at: 0.03, detune: -4 });
    bell(s, 440, 1.1, 0.04, 0.05);
  },
} satisfies Record<string, (s: Synth) => void>;

export type SeName = keyof typeof SE;

/** ジングル：高さを変えずに鳴らし、続けて鳴らすときは前のものを消して最初から鳴らす */
const JINGLES = new Set<SeName>(['blessing', 'rest', 'death']);
let jingle: GainNode | null = null;

let bus: GainNode | null = null;
const last: Partial<Record<SeName, number>> = {};

/** 効果音を鳴らす。vol は大きさ（遠くの敵は小さくする）。技の id をそのまま渡してもよい（音のない名前なら何もしない） */
export function playSe(name: SeName | (string & {}), vol = 1) {
  if (!Object.hasOwn(SE, name) || vol <= 0) return;
  const key = name as SeName;
  const a = audio();
  if (!a || a.c.state !== 'running') return;
  const { c, master, reverb, seReverb, noise } = a;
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

    // 効果音はシーンに応じた残響送り（seReverb）へ流し、ダンジョンでは深く石室に響かせる
    comp.connect(seReverb);
  }
  let out = bus;
  // 1回ごとに少しだけ高さを変えて、単調にならないようにする
  let pitch = 0.96 + Math.random() * 0.08;
  if (JINGLES.has(key)) {
    pitch = 1;
    const prev = jingle;
    if (prev) {
      prev.gain.setTargetAtTime(0, now, 0.04);
      setTimeout(() => prev.disconnect(), 400);
    }
    out = jingle = c.createGain();
    out.connect(bus);
    // ジングルは残響を厚めにし、余韻を残す
    const jingleWet = c.createGain();
    jingleWet.gain.value = 0.55;
    out.connect(jingleWet).connect(reverb);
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
      if (o?.detune) osc.detune.value = o.detune;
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
