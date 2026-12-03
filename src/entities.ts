import { tr } from './i18n';
import { MAX_HP, MAX_MP } from './constants';
import type { HunterDir } from './art';
import type { SceneId } from './story';

/** 蒐集教団の者の姿（省略すると、ふつうの教団員） */
export type CultLook = 'officer' | 'grief' | 'pope';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * 敵の攻撃。予備動作（wind）→ 攻撃（strike）→ 隙（rest）の順に進み、cd 秒おいて次の攻撃に入る。
 * lunge: 向いた方へ飛びかかる（ぶつかるとダメージ）/ swing: 武器を振る（前方の円）/
 * slam: 両腕をたたきつける（前方の大きな円）/ shoot: 火の玉を撃つ。
 * 予備動作の前半はプレイヤーの方へ向きを合わせ、後半は向きが固まる（そこでよけられる）。
 */
export interface AttackDef {
  kind: 'lunge' | 'swing' | 'slam' | 'shoot';
  /** この距離まで近づくと攻撃を始める */
  range: number;
  wind: number;
  strike: number;
  rest: number;
  cd: number;
  /** lunge: 飛びかかる速さ */
  speed?: number;
  /** swing・slam: 当たる円の中心が体からどれだけ前か・円の半径 */
  reach?: number;
  radius?: number;
}

export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  dmg: number;
  speed: number;
  exp: number;
  gold: [number, number];
  minFloor: number;
  maxFloor: number;
  w: number;
  h: number;
  /** 見た目の高さ（ワールド単位。頭上の表示位置に使う） */
  height: number;
  flying?: boolean;
  ranged?: boolean;
  color: string;
  attack: AttackDef;
  /** 見た目の大きさの倍率（昇格試験のボス） */
  scale?: number;
  /** ボス */
  boss?: boolean;
  /** 教団の者の姿 */
  look?: CultLook;
  /** 戦う前と、倒したあとの会話（物語のボス） */
  intro?: SceneId;
  outro?: SceneId;
}

export const ENEMIES: EnemyDef[] = [
  { id: 'slime', get name() { return tr('スライム', 'Slime'); }, hp: 22, dmg: 8, speed: 55, exp: 5, gold: [2, 6], minFloor: 1, maxFloor: 6, w: 20, h: 14, height: 18, color: '#52b84a', attack: { kind: 'lunge', range: 80, wind: 0.55, strike: 0.3, rest: 0.5, cd: 0.7, speed: 250 } },
  { id: 'bat', get name() { return tr('コウモリ', 'Bat'); }, hp: 14, dmg: 6, speed: 100, exp: 6, gold: [1, 4], minFloor: 1, maxFloor: 7, w: 18, h: 12, height: 30, flying: true, color: '#7a5aa0', attack: { kind: 'lunge', range: 90, wind: 0.4, strike: 0.26, rest: 0.4, cd: 0.6, speed: 330 } },
  { id: 'goblin', get name() { return tr('ゴブリン', 'Goblin'); }, hp: 38, dmg: 11, speed: 80, exp: 12, gold: [5, 12], minFloor: 2, maxFloor: 99, w: 18, h: 14, height: 32, color: '#6aa84f', attack: { kind: 'swing', range: 40, wind: 0.45, strike: 0.16, rest: 0.45, cd: 0.45, reach: 16, radius: 20 } },
  { id: 'skeleton', get name() { return tr('スケルトン', 'Skeleton'); }, hp: 55, dmg: 14, speed: 70, exp: 18, gold: [6, 15], minFloor: 3, maxFloor: 99, w: 18, h: 14, height: 36, color: '#e8e4d0', attack: { kind: 'swing', range: 44, wind: 0.5, strike: 0.16, rest: 0.5, cd: 0.55, reach: 18, radius: 22 } },
  { id: 'ghost', get name() { return tr('ゴースト', 'Ghost'); }, hp: 40, dmg: 13, speed: 55, exp: 22, gold: [8, 18], minFloor: 4, maxFloor: 99, w: 18, h: 14, height: 36, flying: true, ranged: true, color: '#d8e0ff', attack: { kind: 'shoot', range: 300, wind: 0.55, strike: 0.1, rest: 0.3, cd: 1.6 } },
  { id: 'golem', get name() { return tr('ゴーレム', 'Golem'); }, hp: 160, dmg: 22, speed: 42, exp: 50, gold: [20, 40], minFloor: 6, maxFloor: 99, w: 34, h: 22, height: 62, color: '#8a8a94', attack: { kind: 'slam', range: 56, wind: 0.85, strike: 0.14, rest: 0.75, cd: 0.9, reach: 22, radius: 44 } },
  // コレクター団（物語の場面と、きりの谷のやかたに出る）
  { id: 'cultist', get name() { return tr('団員', 'Collector'); }, hp: 46, dmg: 13, speed: 76, exp: 18, gold: [8, 16], minFloor: 999, maxFloor: 999, w: 18, h: 14, height: 38, color: '#6a4a8a', attack: { kind: 'swing', range: 42, wind: 0.48, strike: 0.16, rest: 0.5, cd: 0.6, reach: 17, radius: 21 } },
  { id: 'cultmage', get name() { return tr('団のまほうつかい', 'Collector Mage'); }, hp: 36, dmg: 12, speed: 56, exp: 20, gold: [8, 18], minFloor: 999, maxFloor: 999, w: 18, h: 14, height: 38, ranged: true, color: '#8a5ac0', attack: { kind: 'shoot', range: 280, wind: 0.6, strike: 0.1, rest: 0.35, cd: 1.7 } },
];

export function enemyDef(id: string): EnemyDef {
  return ENEMIES.find((e) => e.id === id) ?? ENEMIES[0];
}

export class Player implements Box {
  x = 0;
  y = 0;
  w = 18;
  h = 14;
  facing: 1 | -1 = 1;
  /** 見た目の向き（横・下・上） */
  dir: HunterDir = 'side';
  aimX = 1;
  aimY = 0;
  moving = false;
  anim = 0;
  hp = MAX_HP;
  mp = MAX_MP;
  invuln = 0;
  attackCd = 0;
  attackAnim = 0;
  /** 攻撃動作の長さ（振りの進み具合の計算に使う） */
  attackDur = 1;
  /** 通常攻撃の予備動作の残り時間（0 なら予備動作中でない）。終わると攻撃が出る */
  windup = 0;
  windDur = 1;
  /** 予備動作中の技（null なら技の予備動作中でない）と、その残り時間 */
  castId: string | null = null;
  castT = 0;
  castDur = 1;
  speedBuff = 0;
  barrier = 0;
  /** 座って休んでいるか */
  sitting = false;
  /** 座る動きの進み具合（0 立っている 〜 1 座りきった） */
  sitT = 0;
  kbx = 0;
  kby = 0;
}

/** 感情アイコンを出しておく時間（秒） */
export const EMOTE_DUR = { '!': 1.1, '?': 1.6 } as const;

export class Enemy implements Box {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  dmg: number;
  speed: number;
  exp: number;
  facing: 1 | -1 = 1;
  /** 見た目の向き：横・下（正面）・上（背中） */
  dir: HunterDir = 'side';
  anim = Math.random();
  stun = 0;
  flash = 0;
  kbx = 0;
  kby = 0;
  wanderT = 0;
  wx = 0;
  wy = 0;
  /** 攻撃の段階。none: 追いかける / wind: 予備動作 / strike: 攻撃 / rest: 攻撃のあとの隙 */
  atk: 'none' | 'wind' | 'strike' | 'rest' = 'none';
  /** いまの段階に入ってからの時間（秒） */
  atkT = 0;
  /** 次の攻撃を始められるまでの時間 */
  atkCd = 0.3 + Math.random() * 0.6;
  /** 攻撃の向き（長さ1） */
  ax = 1;
  ay = 0;
  /** この攻撃がもう当たったか */
  atkHit = false;
  aggro = false;
  /** 頭上の感情アイコン。! = 気づいた / ? = 見失った */
  emote: '!' | '?' | null = null;
  /** 感情アイコンを出してからの時間（秒） */
  emoteT = 0;
  /** 仲間に呼ばれて気づくまでの残り時間（0 なら呼ばれていない） */
  callT = 0;
  /** 気づいた瞬間に驚いて立ち止まる残り時間 */
  startle = 0;
  alive = true;
  seed = Math.random() * 10;

  /** depth: その階の危険度 */
  constructor(public def: EnemyDef, x: number, y: number, depth: number) {
    this.x = x;
    this.y = y;
    this.w = def.w;
    this.h = def.h;
    const f = Math.max(0, depth - 1);
    this.maxHp = this.hp = Math.round(def.hp * (1 + 0.22 * f));
    this.dmg = Math.round(def.dmg * (1 + 0.1 * f));
    this.speed = def.speed;
    // 飛び道具の敵は、気づいてすぐには撃たない
    if (def.attack.kind === 'shoot') this.atkCd = 1.5 + Math.random();
    this.exp = Math.round(def.exp * (1 + 0.15 * f));
  }
}

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dmg: number;
  life: number;
  maxLife: number;
  from: 'player' | 'enemy';
  /** wave: 剣閃 / orb: 杖の魔力弾 / fireball: 火の玉（敵も使う） */
  kind: 'wave' | 'orb' | 'fireball';
  /** 貫通する弾が当たった敵（同じ敵に二度当たらないように）。あれば貫通する */
  hits?: Enemy[];
}

export type EffectType = 'slash' | 'ring' | 'particle' | 'bolt' | 'after' | 'icon' | 'fall';

export interface Effect {
  type: EffectType;
  x: number;
  y: number;
  t: number;
  dur: number;
  ang?: number;
  r0?: number;
  r1?: number;
  color?: string;
  vx?: number;
  vy?: number;
  size?: number;
  pts?: { x: number; y: number }[];
  facing?: 1 | -1;
  dir?: HunterDir;
  /** type === 'icon' で表示するアイテム種別（省略時は 'book'） */
  icon?: 'book' | 'potion' | 'ether';
}

/** 予告のあとに炸裂する床の光（教主オルドの攻撃） */
export interface Hazard {
  x: number;
  y: number;
  r: number;
  t: number;
  dur: number;
  dmg: number;
}

/** 敵への攻撃種別（ダンジョン内の漫画オノマトペ選択に使う） */
export type HitKind = 'slash' | 'heavy' | 'multi' | 'bash' | 'orb' | 'fire' | 'bolt' | 'frost' | 'counter';

/** フローティング文字の演出種別 */
export type FloatStyle = 'normal' | 'comic' | 'crit' | 'hurt' | 'heal' | 'buff';

export interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  t: number;
  dur: number;
  style?: FloatStyle;
  rot?: number;
  scale?: number;
  vx?: number;
  vy?: number;
  stroke?: string;
}

export interface Pickup {
  x: number;
  y: number;
  kind: 'gold' | 'potion' | 'ether' | 'ore' | 'mat';
  /** kind が ore のときの鉱石 id */
  ore?: string;
  /** kind が mat のときの魔物の素材 id */
  mat?: string;
  amount: number;
  t: number;
}

export type ChestContent =
  | { kind: 'gold'; amount: number }
  | { kind: 'potion'; amount: number }
  | { kind: 'ether'; amount: number }
  | { kind: 'ore'; ore: string; amount: number }
  | { kind: 'book'; book: string }
  /** ダンジョンの最後の階にある踏破の宝箱 */
  | { kind: 'conquer'; gold: number; ore: string; ores: number }
  /** 序章の書庫の宝箱：最初のスキルブックが入っている */
  | { kind: 'first' }
  | { kind: 'treasure' };

export interface Chest {
  tx: number;
  ty: number;
  opened: boolean;
  locked: boolean;
  legendary: boolean;
  content: ChestContent;
}

/** ダンジョンの鉱脈。[E] で掘ると鉱石が手に入る */
export interface Vein {
  tx: number;
  ty: number;
  ore: string;
  /** あと何回たたくと崩れるか */
  hits: number;
  mined: boolean;
  /** たたかれて揺れている残り時間（秒） */
  shake?: number;
}
