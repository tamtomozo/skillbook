/**
 * ハンターギルドのランクと、挑めるダンジョンの定義（バランス調整はここ）。
 *
 * ダンジョンの各階には「危険度」がある。敵の強さ・出てくる敵・宝箱の中身・鉱石、
 * 店の入荷（SaveData.maxFloor = これまでに到達した最も高い危険度）はすべて危険度で決まる。
 */
import { tr } from './i18n';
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
  { name: 'E', get title() { return tr('みならいハンター', 'Apprentice Hunter'); }, color: '#b8b0a0' },
  {
    name: 'D',
    get title() { return tr('かけだしハンター', 'Novice Hunter'); },
    color: '#7ad07a',
    get praise() {
      return [
        tr('ランクD おめでとうございます！', 'Congratulations on reaching Rank D!'),
        tr('もう りっぱな ハンターの なかま入りですね。わたしも うれしいです。', "You're officially a full-fledged Hunter now. I'm so happy for you!"),
      ];
    },
  },
  {
    name: 'C',
    get title() { return tr('一人前のハンター', 'Seasoned Hunter'); },
    color: '#6ab4f0',
    get praise() {
      return [
        tr('ランクC おめでとうございます！', 'Congratulations on reaching Rank C!'),
        tr('もう 一人前の ハンターですね。町じゅうで あなたの うわさでもちきりですよ。', 'Everyone in town is talking about your exploits!'),
      ];
    },
  },
  {
    name: 'B',
    get title() { return tr('ベテランハンター', 'Veteran Hunter'); },
    color: '#c890ff',
    get praise() {
      return [
        tr('ランクB おめでとうございます！', 'Congratulations on reaching Rank B!'),
        tr('ここまで 来られる人は ほんのわずか。古いいせきへ 入れますよ。', 'Very few ever make it this far. The Ancient Ruins are now open to you!'),
      ];
    },
  },
  {
    name: 'S',
    get title() { return tr('でんせつのハンター', 'Legendary Hunter'); },
    color: '#ffd84a',
    get praise() {
      return [
        tr('ランクS……！ でんせつの ハンターですね！', 'Rank S...! You are truly a Legendary Hunter!'),
        tr('こんなときだからこそ、おいわい させてください。あなたは ギルドの ほこりです！', 'Even in times like these, please let us celebrate. You are the pride of the Guild!'),
      ];
    },
  },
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
    get name() { return tr('森のどうくつ', 'Forest Cavern'); },
    icon: '🌲',
    rank: 0,
    depths: [1, 2, 3],
    get desc() { return tr('町はずれの 森に あいた どうくつ。さいしょの ぼうけんの 場所。', 'A cavern in the woods outside town. The first stop for any adventurer.'); },
    tint: '#b8dca4',
    from: 'guild',
    reward: 200,
  },
  {
    id: 'sewer',
    get name() { return tr('地下すいろ', 'Underground Canal'); },
    icon: '💧',
    rank: 1,
    depths: [3, 4, 5],
    get desc() { return tr('古い町の 下にある 石の水ろ。スケルトンが うろついている。', 'Stone waterways beneath the old town, prowled by skeletons.'); },
    tint: '#a4c4e0',
    from: 'guild',
    reward: 400,
  },
  {
    id: 'mine',
    get name() { return tr('火山のあな', 'Volcanic Mine'); },
    icon: '🌋',
    rank: 2,
    depths: [5, 6, 7, 8],
    get desc() { return tr('火山の ふもとにある あな。奥では ゴーレムが こうせきを まもっている。', 'Tunnels at the foot of a volcano, where golems guard rich ore.'); },
    tint: '#f2b890',
    from: 'guild',
    reward: 700,
  },
  {
    id: 'ruins',
    get name() { return tr('古いいせき', 'Ancient Ruins'); },
    icon: '🏛️',
    rank: RANK_B,
    depths: [7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
    get desc() { return tr('まぼろしの本が ねむると いわれる いせき。ランクBから 入れる。', 'Ruins rumored to hold the phantom tome. Requires Rank B.'); },
    from: 'ruin',
    final: true,
    checkpoints: [4, 7],
  },
  // ---- ランクアップテスト
  {
    id: 'trial1',
    get name() { return tr('Dテスト・しれんの岩や', 'Rank D Trial: Trial Grotto'); },
    icon: '📜',
    rank: 0,
    depths: [3, 4],
    get desc() { return tr('Dランクへの テスト。奥にいる ゴブリンのおやぶんを たおせ！', 'Promotion trial for Rank D. Defeat the Goblin Chief in the depths!'); },
    tint: '#d8c4ec',
    from: 'guild',
    requires: 'forest',
    trial: { base: 'goblin', get name() { return tr('ゴブリンのおやぶん', 'Goblin Chief'); }, hp: 7, dmg: 1.3, scale: 1.6, minions: ['goblin', 'goblin'] },
  },
  {
    id: 'trial2',
    get name() { return tr('Cテスト・がいこつのへや', 'Rank C Trial: Bone Sanctum'); },
    icon: '📜',
    rank: 1,
    depths: [5, 6],
    get desc() { return tr('Cランクへの テスト。奥にいる がいこつのキシを たおせ！', 'Promotion trial for Rank C. Defeat the Skeleton Knight!'); },
    tint: '#d8c4ec',
    from: 'guild',
    requires: 'sewer',
    trial: { base: 'skeleton', get name() { return tr('がいこつのキシ', 'Skeleton Knight'); }, hp: 7, dmg: 1.3, scale: 1.6, minions: ['skeleton', 'ghost'] },
  },
  {
    id: 'trial3',
    get name() { return tr('Bテスト・きょじんの間', 'Rank B Trial: Hall of Giants'); },
    icon: '📜',
    rank: 2,
    depths: [8, 9],
    get desc() { return tr('Bランクへの テスト。ビッグゴーレムを たおせば 古いいせきに 入れる！', 'Promotion trial for Rank B. Defeat the Giant Golem to unlock the Ancient Ruins!'); },
    tint: '#d8c4ec',
    from: 'guild',
    requires: 'mine',
    trial: { base: 'golem', get name() { return tr('ビッグゴーレム', 'Giant Golem'); }, hp: 4, dmg: 1.25, scale: 1.35, minions: ['ghost', 'skeleton', 'ghost'] },
  },
];

/** 序章のダンジョン：最初のスキルブックが眠っている */
export const ARCHIVE_ID = 'archive';
DUNGEONS.push({
  id: ARCHIVE_ID,
  get name() { return tr('わすれられた書庫', 'Forgotten Archive'); },
  icon: '📚',
  rank: 0,
  depths: [1],
  get desc() { return tr('森の奥に うもれた 古い書庫。ししょうのメモに 書いてあった。', "An ancient archive buried deep in the woods, named in your Master's note."); },
  tint: '#d8c8a0',
  from: 'guild',
  story: true,
  shelves: 14,
});

/** 第1幕のダンジョン：コレクター団のかくれ家 */
export const HIDEOUT_ID = 'hideout';
DUNGEONS.push({
  id: HIDEOUT_ID,
  get name() { return tr('きりの谷のやかた', 'Misty Valley Manor'); },
  icon: '🏚️',
  rank: 2,
  depths: [5, 6, 7],
  get desc() { return tr('きりに かくれた 古いやかた。コレクター団が うばった本を かくしている。', 'An old manor hidden in the mist, where the Collectors stash stolen books.'); },
  tint: '#c0a8d8',
  from: 'guild',
  story: true,
  shelves: 12,
  foes: ['cultist', 'cultist', 'cultmage', 'bat'],
  arena: { base: 'cultist', get name() { return tr('かんぶ ヴェルム', 'Executive Velm'); }, hp: 11, dmg: 1.3, scale: 1.25, minions: ['cultist', 'cultmage'], look: 'officer', intro: 'officerMeet', outro: 'officerWin' },
});

/** 第3幕のダンジョン：けんじゃたちがゼロの書を分けた図書館 */
export const LIBRARY_ID = 'library';
DUNGEONS.push({
  id: LIBRARY_ID,
  get name() { return tr('しずむ図書館', 'Sunken Library'); },
  icon: '🌊',
  rank: RANK_S,
  depths: [10, 10, 11, 11],
  get desc() { return tr('北の みずうみの底に しずんだ 図書館。昔、けんじゃたちが 本を分けた場所。', 'A library beneath the northern lake, where the sages once divided the Tome.'); },
  tint: '#8cc0e8',
  from: 'guild',
  story: true,
  shelves: 30,
  foes: ['ghost', 'golem', 'skeleton', 'cultmage', 'cultist'],
  arena: { base: 'golem', get name() { return tr('図書館のばんにん', 'Library Guardian'); }, hp: 5.5, dmg: 1.3, scale: 1.5, minions: ['ghost', 'ghost'], intro: 'libMeet', outro: 'truth' },
});

/** 第4幕のダンジョン：オルドがゼロの書を作り直しているとう */
export const TOWER_ID = 'tower';
DUNGEONS.push({
  id: TOWER_ID,
  get name() { return tr('書のとう', 'Tower of Tomes'); },
  icon: '🗼',
  rank: RANK_S,
  depths: [11, 11, 12],
  get desc() { return tr('コレクター団の 本きょち。世界じゅうの わざが てっぺんに 集まっている。', "The Collectors' stronghold. Stolen skills from across the world gather at its peak."); },
  tint: '#d0a8f0',
  from: 'guild',
  story: true,
  shelves: 24,
  foes: ['cultist', 'cultmage', 'cultist', 'ghost'],
  arena: { base: 'cultmage', get name() { return tr('団長オルド', 'Leader Ordo'); }, hp: 85, dmg: 1.2, scale: 1.35, minions: [], look: 'pope', intro: 'popeMeet', outro: 'popeFall' },
});

/** 古いいせきの最深部で待つ大コレクター */
export const GRIEF: BossDef = { base: 'cultmage', get name() { return tr('大コレクター グリーフ', 'Grand Collector Grief'); }, hp: 20, dmg: 1.3, scale: 1.3, minions: ['cultist', 'cultist'], look: 'grief', intro: 'griefMeet', outro: 'griefWin' };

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
    get name() { return tr('キングスライム', 'King Slime'); },
    get desc() { return tr('おうかんを かぶった 大きなスライム。おしつぶされると とてもいたい。', 'A giant crowned slime. Getting crushed by it hurts badly.'); },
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
    get name() { return tr('ゴブリンの王', 'Goblin King'); },
    get desc() { return tr('とりでを 作った ゴブリンの王。て下をつれて おそってくる。', 'King of the goblins who built a fort in the ruins. Attacks with minions.'); },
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
    get name() { return tr('がいこつの王', 'Skeleton King'); },
    get desc() { return tr('ほろびた国の 王。がいこつの けらいを したがえている。', 'Monarch of a fallen kingdom, escorted by skeletal retainers.'); },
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
    get name() { return tr('ゴーストの王', 'Wraith Lord'); },
    get desc() { return tr('いせきを さまよう ゴーストたちの王。火の玉を 3つ 同時に うつ。', 'Lord of the spirits haunting the ruins. Fires three fireballs at once.'); },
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
    get name() { return tr('きょだいゴーレム', 'Colossal Golem'); },
    get desc() { return tr('たからを まもる、大昔の きょだいゴーレム。道に 立ちはだかる。', 'An ancient stone colossus guarding the ruins, blocking the path ahead.'); },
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
    get name() { return b.name; },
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
