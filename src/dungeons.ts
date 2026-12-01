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
  { name: 'E', title: '見習いハンター', color: '#b8b0a0' },
  { name: 'D', title: '駆け出しハンター', color: '#7ad07a', praise: [
    'ランクD への昇格、おめでとうございます！',
    '新人さんだったあなたが、もう立派なハンターの仲間入りですね。わたしも自分のことのようにうれしいです。',
  ] },
  { name: 'C', title: '一人前のハンター', color: '#6ab4f0', praise: [
    'ランクC への昇格、おめでとうございます！',
    'もう、どこへ出しても恥ずかしくない一人前のハンターです。町のみなさんも、あなたの話でもちきりなんですよ。',
  ] },
  { name: 'B', title: '熟練のハンター', color: '#c890ff', praise: [
    'ランクB への昇格、本当におめでとうございます！',
    'ここまで来られるハンターは、ほんのひと握りです。古代遺跡の封印札、今日からあなたには開かれますよ。',
  ] },
  { name: 'S', title: '伝説のハンター', color: '#ffd84a', praise: [
    'ランクS……！ おめでとうございます！ 伝説のハンターの誕生です。',
    '町が不安なときだからこそ、胸を張ってお祝いさせてください。あなたは、このギルドの誇りです。',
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
    name: '森の洞窟',
    icon: '🌲',
    rank: 0,
    depths: [1, 2, 3],
    desc: '町はずれの森にぽっかり開いた洞窟。見習いハンターの腕試しの場。',
    tint: '#b8dca4',
    from: 'guild',
    reward: 200,
  },
  {
    id: 'sewer',
    name: '地下水路',
    icon: '💧',
    rank: 1,
    depths: [3, 4, 5],
    desc: '古い都の下を走る石造りの水路。迷いこんだ骸骨がうろついている。',
    tint: '#a4c4e0',
    from: 'guild',
    reward: 400,
  },
  {
    id: 'mine',
    name: '灼熱の坑道',
    icon: '🌋',
    rank: 2,
    depths: [5, 6, 7, 8],
    desc: '火山のふもとの廃坑。奥ではゴーレムが鉱石を守っている。',
    tint: '#f2b890',
    from: 'guild',
    reward: 700,
  },
  {
    id: 'ruins',
    name: '古代遺跡',
    icon: '🏛️',
    rank: RANK_B,
    depths: [7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
    desc: 'まぼろしのスキルブックが眠ると噂される遺跡。ギルドはランクB以上のハンターにしか立ち入りを許していない。',
    from: 'ruin',
    final: true,
    checkpoints: [4, 7],
  },
  // ---- 昇格試験
  {
    id: 'trial1',
    name: '昇格試験・試練の岩屋',
    icon: '📜',
    rank: 0,
    depths: [3, 4],
    desc: 'Dランクへの昇格試験。奥で待つゴブリンの親分を倒せ。',
    tint: '#d8c4ec',
    from: 'guild',
    requires: 'forest',
    trial: { base: 'goblin', name: 'ゴブリンの親分', hp: 7, dmg: 1.3, scale: 1.6, minions: ['goblin', 'goblin'] },
  },
  {
    id: 'trial2',
    name: '昇格試験・骸骨の聖堂',
    icon: '📜',
    rank: 1,
    depths: [5, 6],
    desc: 'Cランクへの昇格試験。聖堂を守る骸骨の騎士を倒せ。',
    tint: '#d8c4ec',
    from: 'guild',
    requires: 'sewer',
    trial: { base: 'skeleton', name: '骸骨の騎士', hp: 7, dmg: 1.3, scale: 1.6, minions: ['skeleton', 'ghost'] },
  },
  {
    id: 'trial3',
    name: '昇格試験・巨像の間',
    icon: '📜',
    rank: 2,
    depths: [8, 9],
    desc: 'Bランクへの昇格試験。古代の巨像を打ち砕け。合格すれば古代遺跡に入れる。',
    tint: '#d8c4ec',
    from: 'guild',
    requires: 'mine',
    trial: { base: 'golem', name: '古代の巨像', hp: 4, dmg: 1.25, scale: 1.35, minions: ['ghost', 'skeleton', 'ghost'] },
  },
];

/** 序章のダンジョン：最初のスキルブックが眠っている */
export const ARCHIVE_ID = 'archive';
DUNGEONS.push({
  id: ARCHIVE_ID,
  name: '忘れられた書庫',
  icon: '📚',
  rank: 0,
  depths: [1],
  desc: '森の奥に埋もれた古い書庫。師匠の書きつけに名前があった。',
  tint: '#d8c8a0',
  from: 'guild',
  story: true,
  shelves: 14,
});

/** 第1幕のダンジョン：蒐集教団の隠れ家 */
export const HIDEOUT_ID = 'hideout';
DUNGEONS.push({
  id: HIDEOUT_ID,
  name: '霧の谷の館',
  icon: '🏚️',
  rank: 2,
  depths: [5, 6, 7],
  desc: '霧にかくれた古い館。蒐集教団が、奪った本を運びこんでいる。',
  tint: '#c0a8d8',
  from: 'guild',
  story: true,
  shelves: 12,
  foes: ['cultist', 'cultist', 'cultmage', 'bat'],
  arena: { base: 'cultist', name: '写し手ヴェルム', hp: 11, dmg: 1.3, scale: 1.25, minions: ['cultist', 'cultmage'], look: 'officer', intro: 'officerMeet', outro: 'officerWin' },
});

/** 第3幕のダンジョン：賢者たちが第零書をほどいた図書館 */
export const LIBRARY_ID = 'library';
DUNGEONS.push({
  id: LIBRARY_ID,
  name: '沈める図書館',
  icon: '🌊',
  rank: RANK_S,
  depths: [10, 10, 11, 11],
  desc: '北の湖の底に沈んだ、古代の図書館。賢者たちが一冊の本をほどいた場所。',
  tint: '#8cc0e8',
  from: 'guild',
  story: true,
  shelves: 30,
  foes: ['ghost', 'golem', 'skeleton', 'cultmage', 'cultist'],
  arena: { base: 'golem', name: '書架の番人', hp: 5.5, dmg: 1.3, scale: 1.5, minions: ['ghost', 'ghost'], intro: 'libMeet', outro: 'truth' },
});

/** 第4幕のダンジョン：教主が第零書を組み直している塔 */
export const TOWER_ID = 'tower';
DUNGEONS.push({
  id: TOWER_ID,
  name: '書の塔',
  icon: '🗼',
  rank: RANK_S,
  depths: [11, 11, 12],
  desc: '蒐集教団の本拠。世界じゅうから吸いあげられた技が、頂へと集まっていく。',
  tint: '#d0a8f0',
  from: 'guild',
  story: true,
  shelves: 24,
  foes: ['cultist', 'cultmage', 'cultist', 'ghost'],
  arena: { base: 'cultmage', name: '教主オルド', hp: 85, dmg: 1.2, scale: 1.35, minions: [], look: 'pope', intro: 'popeMeet', outro: 'popeFall' },
});

/** 古代遺跡の最深部で待つ大蒐集家 */
export const GRIEF: BossDef = { base: 'cultmage', name: '大蒐集家グリーフ', hp: 20, dmg: 1.3, scale: 1.3, minions: ['cultist', 'cultist'], look: 'grief', intro: 'griefMeet', outro: 'griefWin' };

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
    desc: '遺跡の湿った広間でぶくぶくと太った、王冠のような頭のスライム。押しつぶされると骨まで溶かされる。',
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
    desc: '遺跡に砦を築いたゴブリンたちの王。荒っぽい手下を引き連れて、迷いこんだハンターを襲う。',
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
    name: '亡国の騎士王',
    desc: '遺跡とともに滅んだ国の王。いまも骸骨の近衛兵を従え、玉座の間を離れようとしない。',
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
    name: '怨霊の大公',
    desc: '遺跡にさまよう霊たちの主。一度に三つの火の玉を放つ。近づくほどに冷気が強くなる。',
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
    name: '遺跡の守護神像',
    desc: '秘宝を守るために造られた最古の巨像。目覚めたまま遺跡の通り道に立ちはだかっている。',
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
