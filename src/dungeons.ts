/**
 * ハンターギルドのランクと、挑めるダンジョンの定義（バランス調整はここ）。
 *
 * ダンジョンの各階には「危険度」がある。敵の強さ・出てくる敵・宝箱の中身・鉱石、
 * 店の入荷（SaveData.maxFloor = これまでに到達した最も高い危険度）はすべて危険度で決まる。
 */
import { enemyDef, type CultLook, type EnemyDef } from './entities';
import type { SceneId } from './story';

export interface RankDef {
  /** E / D / C / B / S */
  name: string;
  title: string;
  color: string;
  /** 昇格してはじめてギルドへ行ったときの、受付嬢のお祝い */
  praise?: string[];
}

export const RANKS: RankDef[] = [
  { name: 'E', title: 'みならいハンター', color: '#b8b0a0' },
  { name: 'D', title: 'かけだしハンター', color: '#7ad07a', praise: [
    'ランクD おめでとうございます！',
    'もう りっぱな ハンターの なかま入りですね。わたしも うれしいです。',
  ] },
  { name: 'C', title: '一人前のハンター', color: '#6ab4f0', praise: [
    'ランクC おめでとうございます！',
    'もう 一人前の ハンターですね。町じゅうで あなたの うわさでもちきりですよ。',
  ] },
  { name: 'B', title: 'ベテランハンター', color: '#c890ff', praise: [
    'ランクB おめでとうございます！',
    'ここまで 来られる人は ほんのわずか。古いいせきへ 入れますよ。',
  ] },
  { name: 'S', title: 'でんせつのハンター', color: '#ffd84a', praise: [
    'ランクS……！ でんせつの ハンターですね！',
    'こんなときだからこそ、おいわい させてください。あなたは ギルドの ほこりです！',
  ] },
];

/** 古代遺跡に入れるランク */
export const RANK_B = 3;
/** 秘宝を手に入れると S ランク */
export const RANK_S = 4;

export function rankDef(rank: number): RankDef {
  return RANKS[Math.max(0, Math.min(RANKS.length - 1, rank))];
}

/** 昇格試験や物語のダンジョンの、最後の階にいるボス */
export interface BossDef {
  /** 見た目と動きの元になる魔物 */
  base: string;
  name: string;
  /** 体力・攻撃力の倍率（危険度による強化に上乗せ） */
  hp: number;
  dmg: number;
  /** 見た目と当たり判定の大きさの倍率 */
  scale: number;
  /** 一緒に出てくる手下 */
  minions: string[];
  /** 教団の者の姿 */
  look?: CultLook;
  /** 戦う前と、倒したあとの会話（物語のボス） */
  intro?: SceneId;
  outro?: SceneId;
}

export interface DungeonDef {
  id: string;
  name: string;
  icon: string;
  /** 挑むのに要るランク */
  rank: number;
  /** 階ごとの危険度（[0] が地下1階） */
  depths: number[];
  desc: string;
  /** 地面と壁にかける色（乗算）。なければ元の色 */
  tint?: string;
  /** どこから入るか。guild: ギルドから出発 / ruin: 町の遺跡の入口から */
  from: 'guild' | 'ruin';
  /** 最後の階に秘宝がある（古代遺跡） */
  final?: boolean;
  /** 途中の階から挑める階（そこに到達していれば） */
  checkpoints?: number[];
  /** 昇格試験：最後の階がボスの間。ボスを倒すと rank + 1 に上がる */
  trial?: BossDef;
  /** 昇格試験を受けるのに踏破しておくダンジョン */
  requires?: string;
  /** 踏破の宝箱のゴールド（2回目からは半分） */
  reward?: number;
  /** 物語のボスの間（最後の階）。昇格試験ではない */
  arena?: BossDef;
  /** 部屋の奥の壁ぎわに並ぶ本棚の数（飾り） */
  shelves?: number;
  /** 出てくる敵（省略すると危険度で決まる） */
  foes?: string[];
  /** 物語のダンジョン。決まった場面のあいだだけギルドから行ける（game.ts の canDepart） */
  story?: boolean;
}

export const DUNGEONS: DungeonDef[] = [
  {
    id: 'forest',
    name: '森のどうくつ',
    icon: '🌲',
    rank: 0,
    depths: [1, 2, 3],
    desc: '町はずれの 森に あいた どうくつ。さいしょの ぼうけんの 場所。',
    tint: '#b8dca4',
    from: 'guild',
    reward: 200,
  },
  {
    id: 'sewer',
    name: '地下すいろ',
    icon: '💧',
    rank: 1,
    depths: [3, 4, 5],
    desc: '古い町の 下にある 石の水ろ。スケルトンが うろついている。',
    tint: '#a4c4e0',
    from: 'guild',
    reward: 400,
  },
  {
    id: 'mine',
    name: '火山のあな',
    icon: '🌋',
    rank: 2,
    depths: [5, 6, 7, 8],
    desc: '火山の ふもとにある あな。奥では ゴーレムが こうせきを まもっている。',
    tint: '#f2b890',
    from: 'guild',
    reward: 700,
  },
  {
    id: 'ruins',
    name: '古いいせき',
    icon: '🏛️',
    rank: RANK_B,
    depths: [7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
    desc: 'まぼろしの本が ねむると いわれる いせき。ランクBから 入れる。',
    from: 'ruin',
    final: true,
    checkpoints: [4, 7],
  },
  // ---- ランクアップテスト
  {
    id: 'trial1',
    name: 'Dテスト・しれんの岩や',
    icon: '📜',
    rank: 0,
    depths: [3, 4],
    desc: 'Dランクへの テスト。奥にいる ゴブリンのおやぶんを たおせ！',
    tint: '#d8c4ec',
    from: 'guild',
    requires: 'forest',
    trial: { base: 'goblin', name: 'ゴブリンのおやぶん', hp: 7, dmg: 1.3, scale: 1.6, minions: ['goblin', 'goblin'] },
  },
  {
    id: 'trial2',
    name: 'Cテスト・がいこつのへや',
    icon: '📜',
    rank: 1,
    depths: [5, 6],
    desc: 'Cランクへの テスト。奥にいる がいこつのキシを たおせ！',
    tint: '#d8c4ec',
    from: 'guild',
    requires: 'sewer',
    trial: { base: 'skeleton', name: 'がいこつのキシ', hp: 7, dmg: 1.3, scale: 1.6, minions: ['skeleton', 'ghost'] },
  },
  {
    id: 'trial3',
    name: 'Bテスト・きょじんの間',
    icon: '📜',
    rank: 2,
    depths: [8, 9],
    desc: 'Bランクへの テスト。ビッグゴーレムを たおせば 古いいせきに 入れる！',
    tint: '#d8c4ec',
    from: 'guild',
    requires: 'mine',
    trial: { base: 'golem', name: 'ビッグゴーレム', hp: 4, dmg: 1.25, scale: 1.35, minions: ['ghost', 'skeleton', 'ghost'] },
  },
];

/** 序章のダンジョン：最初のスキルブックが眠っている */
export const ARCHIVE_ID = 'archive';
DUNGEONS.push({
  id: ARCHIVE_ID,
  name: 'わすれられた書庫',
  icon: '📚',
  rank: 0,
  depths: [1],
  desc: '森の奥に うもれた 古い書庫。ししょうのメモに 書いてあった。',
  tint: '#d8c8a0',
  from: 'guild',
  story: true,
  shelves: 14,
});

/** 第1幕のダンジョン：コレクター団のかくれ家 */
export const HIDEOUT_ID = 'hideout';
DUNGEONS.push({
  id: HIDEOUT_ID,
  name: 'きりの谷のやかた',
  icon: '🏚️',
  rank: 2,
  depths: [5, 6, 7],
  desc: 'きりに かくれた 古いやかた。コレクター団が うばった本を かくしている。',
  tint: '#c0a8d8',
  from: 'guild',
  story: true,
  shelves: 12,
  foes: ['cultist', 'cultist', 'cultmage', 'bat'],
  arena: { base: 'cultist', name: 'かんぶ ヴェルム', hp: 11, dmg: 1.3, scale: 1.25, minions: ['cultist', 'cultmage'], look: 'officer', intro: 'officerMeet', outro: 'officerWin' },
});

/** 第3幕のダンジョン：けんじゃたちがゼロの書を分けた図書館 */
export const LIBRARY_ID = 'library';
DUNGEONS.push({
  id: LIBRARY_ID,
  name: 'しずむ図書館',
  icon: '🌊',
  rank: RANK_S,
  depths: [10, 10, 11, 11],
  desc: '北の みずうみの底に しずんだ 図書館。昔、けんじゃたちが 本を分けた場所。',
  tint: '#8cc0e8',
  from: 'guild',
  story: true,
  shelves: 30,
  foes: ['ghost', 'golem', 'skeleton', 'cultmage', 'cultist'],
  arena: { base: 'golem', name: '図書館のばんにん', hp: 5.5, dmg: 1.3, scale: 1.5, minions: ['ghost', 'ghost'], intro: 'libMeet', outro: 'truth' },
});

/** 第4幕のダンジョン：オルドがゼロの書を作り直しているとう */
export const TOWER_ID = 'tower';
DUNGEONS.push({
  id: TOWER_ID,
  name: '書のとう',
  icon: '🗼',
  rank: RANK_S,
  depths: [11, 11, 12],
  desc: 'コレクター団の 本きょち。世界じゅうの わざが てっぺんに 集まっている。',
  tint: '#d0a8f0',
  from: 'guild',
  story: true,
  shelves: 24,
  foes: ['cultist', 'cultmage', 'cultist', 'ghost'],
  arena: { base: 'cultmage', name: '団長オルド', hp: 85, dmg: 1.2, scale: 1.35, minions: [], look: 'pope', intro: 'popeMeet', outro: 'popeFall' },
});

/** 古いいせきの最深部で待つ大コレクター */
export const GRIEF: BossDef = { base: 'cultmage', name: '大コレクター グリーフ', hp: 20, dmg: 1.3, scale: 1.3, minions: ['cultist', 'cultist'], look: 'grief', intro: 'griefMeet', outro: 'griefWin' };

export const RUINS = DUNGEONS.find((d) => d.id === 'ruins')!;

export function dungeonById(id: string): DungeonDef | undefined {
  return DUNGEONS.find((d) => d.id === id);
}

/** 通常のダンジョン（昇格試験と物語のダンジョンを除く） */
export const FIELD_DUNGEONS = DUNGEONS.filter((d) => !d.trial && !d.story);

/** いまのランクで受けられる昇格試験（B 以上なら無し） */
export function trialFor(rank: number): DungeonDef | undefined {
  return DUNGEONS.find((d) => d.trial && d.rank === rank);
}

/**
 * 古代遺跡の討伐依頼のボス。ギルドで依頼を確かめると、遺跡のランダムな階に居座る。
 * 倒すまでは何度その階に来ても待ちかまえている。倒してギルドに報告すると報酬がもらえる。
 */
export interface RuinBossDef extends BossDef {
  id: string;
  icon: string;
  /** ギルドの依頼書に書かれる説明 */
  desc: string;
  /** 報酬のゴールド（居座る階が深いほど上乗せされる。bountyReward） */
  gold: number;
}

export const RUIN_BOSSES: RuinBossDef[] = [
  {
    id: 'kingslime',
    icon: '🟢',
    name: 'キングスライム',
    desc: 'おうかんを かぶった 大きなスライム。おしつぶされると とてもいたい。',
    base: 'slime',
    hp: 30,
    dmg: 2.4,
    scale: 2.4,
    minions: ['slime', 'slime', 'slime'],
    gold: 1200,
  },
  {
    id: 'goblinking',
    icon: '👑',
    name: 'ゴブリンの王',
    desc: 'とりでを 作った ゴブリンの王。て下をつれて おそってくる。',
    base: 'goblin',
    hp: 18,
    dmg: 1.6,
    scale: 1.8,
    minions: ['goblin', 'goblin', 'goblin'],
    gold: 1400,
  },
  {
    id: 'bonelord',
    icon: '💀',
    name: 'がいこつの王',
    desc: 'ほろびた国の 王。がいこつの けらいを したがえている。',
    base: 'skeleton',
    hp: 13,
    dmg: 1.5,
    scale: 1.8,
    minions: ['skeleton', 'skeleton', 'ghost'],
    gold: 1600,
  },
  {
    id: 'wraith',
    icon: '👻',
    name: 'ゴーストの王',
    desc: 'いせきを さまよう ゴーストたちの王。火の玉を 3つ 同時に うつ。',
    base: 'ghost',
    hp: 16,
    dmg: 1.3,
    scale: 1.9,
    minions: ['ghost', 'bat', 'bat'],
    gold: 1600,
  },
  {
    id: 'colossus',
    icon: '🗿',
    name: 'きょだいゴーレム',
    desc: 'たからを まもる、大昔の きょだいゴーレム。道に 立ちはだかる。',
    base: 'golem',
    hp: 5.5,
    dmg: 1.4,
    scale: 1.55,
    minions: ['golem', 'skeleton'],
    gold: 1800,
  },
];

export function ruinBossById(id: string): RuinBossDef | undefined {
  return RUIN_BOSSES.find((b) => b.id === id);
}

/** 討伐依頼のボスが居座る階の候補（地下1階と、秘宝のある最深部は除く） */
export const BOUNTY_FLOORS = [2, 3, 4, 5, 6, 7, 8, 9];

/** 討伐依頼の報酬。ゴールドは深い階ほど増える。ほかに竜炎石と、ボスのもとになった魔物の素材 */
export function bountyReward(b: RuinBossDef, floor: number): { gold: number; flame: number; mats: number } {
  return { gold: b.gold + 150 * floor, flame: 2 + Math.floor(floor / 4), mats: 4 };
}

/** ボスの魔物の定義（危険度による強化は Enemy 側でかかる） */
export function bossEnemyDef(b: BossDef): EnemyDef {
  const base = enemyDef(b.base);
  return {
    ...base,
    name: b.name,
    hp: Math.round(base.hp * b.hp),
    dmg: Math.round(base.dmg * b.dmg),
    exp: base.exp * 8,
    gold: [base.gold[0] * 8, base.gold[1] * 8],
    w: Math.round(base.w * b.scale),
    h: Math.round(base.h * b.scale),
    height: Math.round(base.height * b.scale),
    scale: b.scale,
    boss: true,
    look: b.look,
    intro: b.intro,
    outro: b.outro,
  };
}
