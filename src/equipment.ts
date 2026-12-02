/** 武器防具屋で買える装備。剣は攻撃力、杖は魔力、盾と防具は防御力を上げる */
import type { Stat } from './skills';

/** 武器の種類。剣・魔術・盾の技は、それぞれ剣・杖・盾を装備しているときだけ使える */
export type WeaponType = 'sword' | 'staff' | 'shield';
export const WEAPON_TYPE_NAME: Record<WeaponType, string> = { sword: 'けん', staff: 'つえ', shield: 'たて' };
export const WEAPON_TYPE_ICON: Record<WeaponType, string> = { sword: '⚔️', staff: '🪄', shield: '🛡️' };
/** ぶきごとの主なのうりょく */
export const WEAPON_MAIN: Record<WeaponType, Stat> = { sword: 'atk', staff: 'mag', shield: 'def' };

/** 作成した武器の追加効果 */
export type WeaponEffect =
  /** 敵に与えたダメージに比例して体力が回復する */
  | 'drain'
  /** 敵に与えたダメージに比例してMPが回復する */
  | 'soul'
  /** 殴りかかってきた敵にダメージを返す */
  | 'thorns';

/** 与えたダメージのうち、体力・MPとして吸収する割合 */
export const DRAIN_RATE = 0.05;
export const SOUL_RATE = 0.05;
export const VIGOR_RATE = 0.03;
const pct = (r: number) => `${Math.round(r * 100)}%`;

export const WEAPON_EFFECT_TEXT: Record<WeaponEffect, string> = {
  drain: `あたえたダメージの ${pct(DRAIN_RATE)} だけ HPをかいふく`,
  soul: `あたえたダメージの ${pct(SOUL_RATE)} だけ MPをかいふく`,
  thorns: 'こうげきしてきた てきに ぼうぎょぶんの ダメージを返す',
};

/** 作成した防具の追加効果 */
export type ArmorEffect =
  /** 移動が速くなる */
  | 'swift'
  /** 敵に与えたダメージに比例して体力が回復する（吸血の剣より少ない） */
  | 'vigor'
  /** 敵の飛び道具のダメージが半分になる */
  | 'ward'
  /** 吹き飛ばされず、受けるダメージがさらに減る */
  | 'heavy';

export const ARMOR_EFFECT_TEXT: Record<ArmorEffect, string> = {
  swift: '歩くのが +15% 速くなる',
  vigor: `あたえたダメージの ${pct(VIGOR_RATE)} だけ HPをかいふく`,
  ward: 'てきの とびどうぐの ダメージが 半分',
  heavy: 'ふきとばされず、受けるダメージ -10%',
};

/** 鍛冶場で武器・防具を作るのに要るもの */
export interface Recipe {
  gold: number;
  /** 鉱石の id → 個数 */
  ores: Record<string, number>;
  /** 魔物の素材の id → 個数 */
  mats: Record<string, number>;
}

export interface WeaponDef {
  id: string;
  name: string;
  type: WeaponType;
  /** 攻撃力の加算（通常攻撃と剣・盾の技の威力に効く） */
  atk: number;
  /** 魔力の加算（杖） */
  mag?: number;
  /** 防御力の加算（盾） */
  def?: number;
  /** 鍛冶で +1 するごとに主なパラメタ（WEAPON_MAIN）が増える量 */
  up: number;
  price: number;
  /** この危険度の階に到達すると入荷 */
  minFloor: number;
  icon: string;
  desc: string;
  /** 作成専用の武器：売り場では買えず、鍛冶場で素材から作る（price は鍛える代金・買い取り値の基準） */
  craft?: Recipe;
  effect?: WeaponEffect;
}

export interface ArmorDef {
  id: string;
  name: string;
  /** 防御力の加算 */
  def: number;
  /** 鍛冶で +1 するごとに増える防御力 */
  up: number;
  price: number;
  minFloor: number;
  icon: string;
  desc: string;
  /** 作成専用の防具：売り場では買えず、鍛冶場で素材から作る（price は鍛える代金・買い取り値の基準） */
  craft?: Recipe;
  effect?: ArmorEffect;
}

export const WEAPONS: WeaponDef[] = [
  { id: 'dagger', name: 'たびのたんけん', type: 'sword', atk: 0, up: 1, price: 0, minFloor: 0, icon: '🗡️', desc: 'たびに出たときから 使っている 小さなけん。' },
  { id: 'steel', name: 'はがねのけん', type: 'sword', atk: 4, up: 1, price: 180, minFloor: 0, icon: '⚔️', desc: '町のかじやが きたえた、よく切れる けん。' },
  { id: 'mithril', name: 'ミスリルのけん', type: 'sword', atk: 9, up: 2, price: 550, minFloor: 3, icon: '✨', desc: '青白く光る、かるい まほうぎんの けん。' },
  { id: 'dragon', name: 'りゅうのキバのけん', type: 'sword', atk: 15, up: 3, price: 1400, minFloor: 6, icon: '🐉', desc: 'ドラゴンの キバから作った、もえるような けん。' },
  { id: 'oakstaff', name: 'かしのつえ', type: 'staff', atk: 0, mag: 4, up: 1, price: 150, minFloor: 0, icon: '🪄', desc: 'まほう学校の せいとが使う、みどりの石の つえ。' },
  { id: 'magestaff', name: 'まどうしのつえ', type: 'staff', atk: 0, mag: 10, up: 2, price: 520, minFloor: 3, icon: '🔷', desc: '青い石が まりょくを高める、すごい つえ。' },
  { id: 'sagestaff', name: 'けんじゃのつえ', type: 'staff', atk: 0, mag: 17, up: 3, price: 1350, minFloor: 6, icon: '🔮', desc: '大けんじゃが のこした、むらさきの玉が 光るつえ。' },
  { id: 'woodshield', name: '木のたて', type: 'shield', atk: 2, def: 4, up: 1, price: 140, minFloor: 0, icon: '🪵', desc: '鉄で つよくした 丸い木のたて。なぐっても いたい。' },
  { id: 'steelshield', name: 'はがねの大たて', type: 'shield', atk: 5, def: 10, up: 2, price: 500, minFloor: 3, icon: '🛡️', desc: 'ぶあつい はがねで 作った 大きなたて。' },
  { id: 'dragonshield', name: 'りゅうのたて', type: 'shield', atk: 9, def: 18, up: 3, price: 1300, minFloor: 6, icon: '🐲', desc: 'ドラゴンの うろこをはった、ほのおも ふせぐたて。' },
  // ---- 作成専用（鍛冶場で鉱石と魔物の素材から作る。minFloor はレシピを教えてもらえる危険度）
  { id: 'vampblade', name: 'きゅうけつのけん', type: 'sword', atk: 11, up: 2, price: 900, minFloor: 3, icon: '🩸', desc: 'コウモリのはねを まいた 赤いけん。きると HPをすう。', effect: 'drain', craft: { gold: 300, ores: { iron: 4 }, mats: { wing: 6, bone: 3 } } },
  { id: 'soulstaff', name: 'たましいのつえ', type: 'staff', atk: 0, mag: 14, up: 2, price: 950, minFloor: 4, icon: '👻', desc: 'ゴーストの玉を つけたつえ。打ったてきの力を MPにする。', effect: 'soul', craft: { gold: 350, ores: { silver: 2 }, mats: { ecto: 5, jelly: 6 } } },
  { id: 'golemshield', name: 'ゴーレムのたて', type: 'shield', atk: 8, def: 16, up: 3, price: 1200, minFloor: 6, icon: '🗿', desc: 'ゴーレムのコアを うめこんだ、石の大きなたて。', effect: 'thorns', craft: { gold: 500, ores: { silver: 3 }, mats: { core: 3, fang: 5 } } },
];

export const ARMORS: ArmorDef[] = [
  { id: 'cloth', name: 'たび人のふく', def: 0, up: 1, price: 0, minFloor: 0, icon: '👕', desc: '動きやすいけど、まもる力は ない。' },
  { id: 'leather', name: 'かわのよろい', def: 6, up: 1, price: 150, minFloor: 0, icon: '🦺', desc: 'かわを重ねて作った、かるい よろい。' },
  { id: 'chain', name: 'くさりかたびら', def: 12, up: 2, price: 480, minFloor: 3, icon: '⛓️', desc: '細い鉄のわを あんだ よろい。きりつけに 強い。' },
  { id: 'mithrilmail', name: 'ミスリルのよろい', def: 20, up: 3, price: 1300, minFloor: 6, icon: '🥋', desc: 'まほうぎんで 作った、はねのように かるいよろい。' },
  // ---- 作成専用（鍛冶場で鉱石と魔物の素材から作る。minFloor は作り方を教えてもらえる危険度）
  { id: 'wingcloak', name: 'コウモリのマント', def: 8, up: 1, price: 600, minFloor: 2, icon: '🦇', desc: 'コウモリのはねで作った 黒いマント。風のように かるい。', effect: 'swift', craft: { gold: 250, ores: { iron: 3 }, mats: { wing: 5, jelly: 4 } } },
  { id: 'bonemail', name: 'がいこつのよろい', def: 14, up: 2, price: 850, minFloor: 3, icon: '💀', desc: 'ふるいホネを 鉄でとめた よろい。てきから HPをすう。', effect: 'vigor', craft: { gold: 350, ores: { iron: 4 }, mats: { bone: 6, fang: 3 } } },
  { id: 'spiritrobe', name: 'ゴーストのころも', def: 12, up: 2, price: 900, minFloor: 4, icon: '🫧', desc: 'ゴーストの玉を おりこんだ ふく。まほうの弾を よわめる。', effect: 'ward', craft: { gold: 400, ores: { silver: 2 }, mats: { ecto: 6, jelly: 5 } } },
  { id: 'golemmail', name: 'ゴーレムのよろい', def: 24, up: 3, price: 1400, minFloor: 6, icon: '🗿', desc: 'ゴーレムのコアで 動く 石のよろい。とても がんじょう。', effect: 'heavy', craft: { gold: 600, ores: { silver: 3 }, mats: { core: 4, fang: 4 } } },
];

export function weaponById(id: string): WeaponDef {
  return WEAPONS.find((w) => w.id === id) ?? WEAPONS[0];
}

export function armorById(id: string): ArmorDef {
  return ARMORS.find((a) => a.id === id) ?? ARMORS[0];
}

/** 鍛冶で鍛えられる上限 */
export const MAX_PLUS = 10;

/** +n の武器がパラメタ s に足す値。鍛えた分は主なパラメタにだけ乗る */
export function weaponStat(w: WeaponDef, s: Stat, plus: number): number {
  const base = s === 'atk' ? w.atk : s === 'mag' ? (w.mag ?? 0) : s === 'def' ? (w.def ?? 0) : 0;
  return base + (WEAPON_MAIN[w.type] === s ? w.up * plus : 0);
}

const STAT_LABEL: Record<Stat, string> = { atk: 'こうげき', mag: 'まりょく', def: 'ぼうぎょ', luck: 'うん' };

/** 「盾・防御力 +10・攻撃力 +5」のような説明 */
export function weaponStatText(w: WeaponDef, plus: number): string {
  const main = WEAPON_MAIN[w.type];
  const parts = [main, ...(['atk', 'mag', 'def'] as const).filter((k) => k !== main)]
    .map((k) => ({ k, v: weaponStat(w, k, plus) }))
    .filter((x) => x.k === main || x.v > 0)
    .map((x) => `${STAT_LABEL[x.k]} +${x.v}`);
  return `${WEAPON_TYPE_NAME[w.type]}・${parts.join('・')}`;
}

/** +n の防具の防御力 */
export function armorDef(a: ArmorDef, plus: number): number {
  return a.def + a.up * plus;
}

/** 防御力から受けるダメージの倍率を出す（防御力50で半分） */
export function damageRate(def: number): number {
  return 50 / (50 + Math.max(0, def));
}

/** +n から +(n+1) へ鍛える代金（鉱石とは別）。元の値段が高い品ほど高くつく */
export function forgeCost(price: number, plus: number): number {
  return Math.round(((20 + price * 0.15) * (plus + 1)) / 5) * 5;
}

/** 武器防具屋の買い取り値：元の値段と、鍛えるのに払った代金の合計の半額（鉱石は戻らない）。最初の装備は売れない（0） */
export function eqSellPrice(price: number, plus: number): number {
  if (price <= 0) return 0;
  let forged = 0;
  for (let p = 0; p < plus; p++) forged += forgeCost(price, p);
  return Math.floor((price + forged) / 2);
}

/** 「鋼の剣 +2」のような名前 */
export function eqName(name: string, plus: number): string {
  return plus > 0 ? `${name} +${plus}` : name;
}

// ---------------------------------------------------------------- 鉱石（鍛冶の素材）

export interface OreDef {
  id: string;
  name: string;
  icon: string;
  /** 結晶の色（明・暗） */
  color: [string, string];
  /** この危険度の階から掘れる */
  minFloor: number;
  desc: string;
}

export const ORES: OreDef[] = [
  { id: 'iron', name: 'てつこうせき', icon: '🪨', color: ['#d8dce8', '#6a7084'], minFloor: 1, desc: 'そうびづくりの きほんになる、重い石。' },
  { id: 'silver', name: 'まほうぎん', icon: '💎', color: ['#c8f4ff', '#3a90d0'], minFloor: 3, desc: 'まりょくを まとって 青く光る ぎんの石。' },
  { id: 'flame', name: 'ほのおの石', icon: '🔥', color: ['#ffd080', '#d03a20'], minFloor: 6, desc: 'ドラゴンの ほのおが かたまった、あつい石。' },
];

export function oreById(id: string): OreDef {
  return ORES.find((o) => o.id === id) ?? ORES[0];
}

/** +n から +(n+1) へ鍛えるのに要る鉱石。段階が上がるほど深い階の鉱石が要る */
export function forgeOre(plus: number): { ore: OreDef; n: number } {
  if (plus < 2) return { ore: ORES[0], n: plus + 2 }; // +1: 鉄×2, +2: 鉄×3
  if (plus < 4) return { ore: ORES[1], n: plus }; // +3: 魔法銀×2, +4: 魔法銀×3
  return { ore: ORES[2], n: plus - 2 }; // +5: 竜炎石×2, +6: ×3 … +10: ×7
}

// ---------------------------------------------------------------- 魔物の素材（武器作成に使う）

export interface MatDef {
  id: string;
  name: string;
  icon: string;
  /** 落とす魔物（entities.ts の EnemyDef.id） */
  enemy: string;
  /** 見た目の色（明・暗） */
  color: [string, string];
  desc: string;
}

export const MATS: MatDef[] = [
  { id: 'jelly', name: 'スライムゼリー', icon: '🟢', enemy: 'slime', color: ['#b8f0a0', '#3a9a3a'], desc: 'ぷるぷる した、スライムの 体のかけら。' },
  { id: 'wing', name: 'コウモリのはね', icon: '🦇', enemy: 'bat', color: ['#c8a8e8', '#5a3a80'], desc: 'うすくて じょうぶな、コウモリの はね。' },
  { id: 'fang', name: 'ゴブリンのキバ', icon: '🦷', enemy: 'goblin', color: ['#fff8e0', '#b0a070'], desc: 'するどく とがった、ゴブリンの 大きなキバ。' },
  { id: 'bone', name: 'ふるいホネ', icon: '🦴', enemy: 'skeleton', color: ['#f4f0e0', '#a09880'], desc: '何年たっても くずれない、スケルトンの ホネ。' },
  { id: 'ecto', name: 'ゴーストの玉', icon: '🫧', enemy: 'ghost', color: ['#e0f8ff', '#70b0e0'], desc: 'ゴーストを たおすと のこる、ひんやりした 玉。' },
  { id: 'core', name: 'ゴーレムのコア', icon: '🔷', enemy: 'golem', color: ['#a0f0ff', '#2a80b0'], desc: 'ゴーレムを 動かしていた、青く光る コア。' },
];

export function matById(id: string): MatDef {
  return MATS.find((m) => m.id === id) ?? MATS[0];
}

/** 魔物が落とす素材（なければ undefined） */
export function matOfEnemy(enemyId: string): MatDef | undefined {
  return MATS.find((m) => m.enemy === enemyId);
}

/** 魔物が素材を落とす確率（運で上がる前の値）。ゴーレムは落としやすい */
export function matDropRate(enemyId: string): number {
  return enemyId === 'golem' ? 0.5 : 0.22;
}

/** その危険度の階で見つかる鉱石をランダムに選ぶ（危険度が高いほど上位の鉱石が出やすい） */
export function rollOre(floor: number, r: number): OreDef {
  const pool = ORES.filter((o) => o.minFloor <= floor);
  if (pool.length === 0) return ORES[0];
  const weights = pool.map((o, i) => 1 + i * 0.4 + (floor - o.minFloor) * 0.15);
  let x = r * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    x -= weights[i];
    if (x < 0) return pool[i];
  }
  return pool[pool.length - 1];
}
