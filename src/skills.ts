import { tr } from './i18n';

export type SkillKind = 'active' | 'passive';

/** パラメタ：こうげき（けん・たて）、まりょく（つえ・まほう）、ぼうぎょ（ダメージをへらす）、うん（かいしん・おとす率・ゴールド） */
export type Stat = 'atk' | 'mag' | 'def' | 'luck';
export const STATS: Stat[] = ['atk', 'mag', 'def', 'luck'];
export const STAT_NAME: Record<Stat, string> = {
  get atk() { return tr('こうげき', 'ATK'); },
  get mag() { return tr('まりょく', 'MAG'); },
  get def() { return tr('ぼうぎょ', 'DEF'); },
  get luck() { return tr('うん', 'LCK'); },
};
export const STAT_ICON: Record<Stat, string> = { atk: '⚔️', mag: '🔮', def: '🛡️', luck: '🍀' };

/** 会心の一撃（ダメージ1.5倍）の確率。基本5%、運1につき +0.5%、最大50% */
export function critRate(luck: number): number {
  return Math.min(0.5, 0.05 + luck * 0.005);
}

/** 敵が回復薬・エーテル・鉱石を落とす確率の倍率（運40で2倍） */
export function dropMult(luck: number): number {
  return 1 + luck / 40;
}

/** 敵が落とすゴールドの倍率（運1につき +1%） */
export function goldMult(luck: number): number {
  return 1 + luck / 100;
}

/** うんの効果の説明 */
export function luckText(luck: number): string {
  return tr(
    `かいしん ${Math.round(critRate(luck) * 100)}%・おとす率 ×${dropMult(luck).toFixed(2)}・ゴールド +${Math.round((goldMult(luck) - 1) * 100)}%`,
    `Crit ${Math.round(critRate(luck) * 100)}% · Drops ×${dropMult(luck).toFixed(2)} · Gold +${Math.round((goldMult(luck) - 1) * 100)}%`,
  );
}

/** わざのしゅるい。あうぶき（けん・つえ・たて）をそうびしているときだけ使える */
export type School = 'sword' | 'magic' | 'shield';
export const SCHOOL_NAME: Record<School, string> = {
  get sword() { return tr('けん', 'Sword'); },
  get magic() { return tr('まほう', 'Magic'); },
  get shield() { return tr('たて', 'Shield'); },
};
/** 系統ごとに必要な武器の種類（equipment.ts の WeaponType） */
export const SCHOOL_WEAPON: Record<School, 'sword' | 'staff' | 'shield'> = { sword: 'sword', magic: 'staff', shield: 'shield' };

export interface SkillDef {
  id: string;
  name: string;
  kind: SkillKind;
  /** 本がこのレベルに達すると覚える */
  lv: number;
  /** 使用時の消費MP */
  mp: number;
  /** クールタイム(秒) */
  cd: number;
  icon: string;
  desc: string;
  /** 2段階の書の1段目：使うと、このフロアにいる間ずっとこの状態になる */
  stance?: string;
  /** 2段階の書の2段目：この状態のときだけ使える */
  needs?: string;
}

/**
 * 2段階の書の「状態」。1段目の技で入り、そのフロアにいる間（階段を降りる・町へ戻るまで）続く。
 * 状態そのものにも小さな効果があり、状態のあいだは2段目の技が何度でも使える
 */
export interface StanceDef {
  id: string;
  name: string;
  icon: string;
  color: string;
  /** パラメタを 15% 上げる */
  boost: Stat;
}
export const STANCE_BOOST = 0.15;
export const STANCES: Record<string, StanceDef> = {
  kenki: { id: 'kenki', get name() { return tr('けんき', 'Sword Aura'); }, icon: '⚜️', color: '#ff7a50', boost: 'atk' },
  manaflow: { id: 'manaflow', get name() { return tr('まりょくぜんかい', 'Mana Surge'); }, icon: '💠', color: '#b890ff', boost: 'mag' },
  oath: { id: 'oath', get name() { return tr('まもりのちかい', "Guardian's Oath"); }, icon: '🔰', color: '#fff0a0', boost: 'def' },
};

/** 状態の効果の説明（例：「こうげき +15%」） */
export function stanceText(st: StanceDef): string {
  return `${STAT_NAME[st.boost]} +${Math.round(STANCE_BOOST * 100)}%`;
}

export type BookKind = 'stat' | 'tech';
export const BOOK_KIND_NAME: Record<BookKind, string> = {
  get stat() { return tr('のうりょく', 'Stat'); },
  get tech() { return tr('わざ', 'Skill'); },
};

export interface BookDef {
  id: string;
  name: string;
  kind: BookKind;
  /** 1 = 初級, 2 = 中級, 3 = 上級, 4 = 二段 */
  tier: number;
  source: 'start' | 'shop' | 'dungeon';
  price: number;
  /** shop: この危険度の階に到達すると入荷 / dungeon: この危険度以上の階の宝箱に出現 */
  minFloor: number;
  color: string;
  desc: string;
  maxLv: number;
  /** 技の書：収録スキル */
  skills: string[];
  /** 技の書：系統 */
  school?: School;
  /** パラメタの書：レベル1つごとに増える値 */
  stat?: { key: Stat; perLv: number };
}

export const TIER_NAME: Record<number, string> = {
  0: '',
  get 1() { return tr('初級', 'Novice'); },
  get 2() { return tr('中級', 'Adept'); },
  get 3() { return tr('上級', 'Master'); },
  get 4() { return tr('二だん', 'Twin'); },
};

const SKILL_LIST: SkillDef[] = [
  // ---- けん（こうげきで つよさが決まる。けんを そうびしているときだけ使える）
  { id: 'smash', get name() { return tr('つよい一げき', 'Power Slash'); }, kind: 'active', lv: 1, mp: 6, cd: 1, icon: '💥', get desc() { return tr('力をこめて 前をなぎはらう。ふつうより 広く重い一げき。', 'Sweep ahead with full force. Wider and heavier than a normal strike.'); } },
  { id: 'spin', get name() { return tr('かいてんぎり', 'Whirlwind Slash'); }, kind: 'active', lv: 2, mp: 15, cd: 2, icon: '🌀', get desc() { return tr('まわりの てきを まとめてきって、ふきとばす。', 'Slash all nearby foes and knock them back.'); } },
  { id: 'dash', get name() { return tr('はやて', 'Gale Step'); }, kind: 'active', lv: 3, mp: 10, cd: 8, icon: '👟', get desc() { return tr('4秒のあいだ、とても速く 走れる。', 'Run much faster for 4 seconds.'); } },
  { id: 'wave', get name() { return tr('つるぎの波', 'Blade Wave'); }, kind: 'active', lv: 1, mp: 12, cd: 1, icon: '🌙', get desc() { return tr('きった波を とばす。てきを つきぬけて まっすぐ進む。', 'Launch a piercing slash wave straight ahead.'); } },
  { id: 'combo', get name() { return tr('れんぞくぎり', 'Swift Combo'); }, kind: 'passive', lv: 2, mp: 0, cd: 0, icon: '⚡', get desc() { return tr('けんの ふつうこうげきが 速くなる。', 'Increases normal sword attack speed.'); } },
  { id: 'rush', get name() { return tr('とっしんぎり', 'Dash Slash'); }, kind: 'active', lv: 4, mp: 14, cd: 3, icon: '🏃', get desc() { return tr('前へ とっしんして、通ったてきを きる。とっしん中は むてき。', 'Charge forward, slicing enemies in your path. Invulnerable while dashing.'); } },
  { id: 'flame', get name() { return tr('ほのおのわ', 'Flame Ring'); }, kind: 'active', lv: 1, mp: 30, cd: 8, icon: '🔥', get desc() { return tr('4秒のあいだ、まわりに ほのおを出して、ちかづく てきを もやす。', 'Surround yourself with flames for 4s, burning nearby foes.'); } },
  { id: 'evade', get name() { return tr('みきり', 'Evasion'); }, kind: 'passive', lv: 3, mp: 0, cd: 0, icon: '👁️', get desc() { return tr('20%の かくりつで、てきの こうげきを よける。', '20% chance to dodge incoming enemy attacks.'); } },
  { id: 'blades', get name() { return tr('ひっさつ・千のやいば', 'Ultimate: Thousand Blades'); }, kind: 'active', lv: 5, mp: 40, cd: 14, icon: '⚔️', get desc() { return tr('1.5秒のあいだ、まわりの てきを たくさんの やいばで きりまくる。', 'Unleash a storm of blades around you for 1.5 seconds.'); } },
  // ---- まほう（まりょくで つよさが決まる。つえを そうびしているときだけ使える）
  { id: 'firebolt', get name() { return tr('火の玉', 'Fireball'); }, kind: 'active', lv: 1, mp: 6, cd: 0.5, icon: '☄️', get desc() { return tr('向いている 方向へ 火の玉を とばす。', 'Hurl a fireball in the direction you are facing.'); } },
  { id: 'heal', get name() { return tr('ヒール', 'Heal'); }, kind: 'active', lv: 2, mp: 20, cd: 3, icon: '💚', get desc() { return tr('HPを かいふくする。まりょくが高いほど たくさん かいふく。', 'Restore HP. Higher MAG heals more.'); } },
  { id: 'mpregen', get name() { return tr('MPのめぐり', 'Mana Flow'); }, kind: 'passive', lv: 3, mp: 0, cd: 0, icon: '🔷', get desc() { return tr('MPが しぜんに かいふくする速さが 3倍になる。', 'Triples natural MP regeneration speed.'); } },
  { id: 'bolt', get name() { return tr('サンダー', 'Thunder'); }, kind: 'active', lv: 1, mp: 18, cd: 1.5, icon: '🌩️', get desc() { return tr('いちばん近い てきに かみなりを落とし、近くのてきへ 2回まで つなぐ。', 'Strike the nearest foe with lightning that chains up to 2 times.'); } },
  { id: 'regen', get name() { return tr('しぜんかいふく', 'Regeneration'); }, kind: 'passive', lv: 2, mp: 0, cd: 0, icon: '🌿', get desc() { return tr('HPが 少しずつ じどうで かいふくする。', 'Slowly regenerates HP over time.'); } },
  { id: 'barrier', get name() { return tr('まほうバリア', 'Magic Barrier'); }, kind: 'active', lv: 4, mp: 25, cd: 12, icon: '🔮', get desc() { return tr('3秒のあいだ、どんな ダメージも ふせぐ。', 'Block all incoming damage for 3 seconds.'); } },
  { id: 'frost', get name() { return tr('こおりのわ', 'Frost Ring'); }, kind: 'active', lv: 1, mp: 28, cd: 9, icon: '❄️', get desc() { return tr('まわりの てきに ダメージをあたえ、2.5秒のあいだ こおらせる。', 'Damage nearby enemies and freeze them for 2.5 seconds.'); } },
  { id: 'focus', get name() { return tr('MPせつやく', 'Mana Saver'); }, kind: 'passive', lv: 3, mp: 0, cd: 0, icon: '✴️', get desc() { return tr('まほうで つかうMPが 25%へる。', 'Reduces MP cost of magic skills by 25%.'); } },
  { id: 'storm', get name() { return tr('サンダーストーム', 'Thunderstorm'); }, kind: 'active', lv: 5, mp: 50, cd: 15, icon: '⛈️', get desc() { return tr('まわりにいる すべての てきに 強い かみなりを 落とす。', 'Call down mighty lightning on all nearby enemies.'); } },
  // ---- たて（ぼうぎょと こうげきで つよさが決まる。たてを そうびしているときだけ使える）
  { id: 'shieldbash', get name() { return tr('たてアタック', 'Shield Bash'); }, kind: 'active', lv: 1, mp: 8, cd: 1.2, icon: '🛡️', get desc() { return tr('たてで 前のてきを ふきとばし、1.5秒うごけなくする。ぼうぎょが高いほど強い。', 'Knock foes back and stun them for 1.5s. Scales with DEF.'); } },
  { id: 'ironwall', get name() { return tr('てっぺき', 'Iron Wall'); }, kind: 'active', lv: 2, mp: 18, cd: 12, icon: '🧱', get desc() { return tr('5秒のあいだ、ぼうぎょが 2倍になる。', 'Double your DEF for 5 seconds.'); } },
  { id: 'counter', get name() { return tr('はんげき', 'Counter Guard'); }, kind: 'passive', lv: 3, mp: 0, cd: 0, icon: '💢', get desc() { return tr('ダメージを受けると、たてで おし返して まわりのてきに ダメージ。', 'When hit, bash back with your shield to damage nearby foes.'); } },
  { id: 'charge', get name() { return tr('たてとっしん', 'Shield Charge'); }, kind: 'active', lv: 1, mp: 14, cd: 3, icon: '🐗', get desc() { return tr('たてをかまえて とっしんし、てきを ふきとばして うごけなくする。とっしん中は むてき。', 'Charge shield-first, knocking back and stunning foes. Invulnerable while charging.'); } },
  { id: 'sturdy', get name() { return tr('どっしり', 'Steadfast'); }, kind: 'passive', lv: 2, mp: 0, cd: 0, icon: '⛰️', get desc() { return tr('こうげきを受けても ふきとばされず、そのあと むてき時間が 長くなる。', 'Immune to knockback and grants longer invulnerability after taking damage.'); } },
  { id: 'reflect', get name() { return tr('はんしゃのたて', 'Reflect Shield'); }, kind: 'active', lv: 4, mp: 20, cd: 10, icon: '🪞', get desc() { return tr('4秒のあいだ、てきの とびどうぐを 2倍の強さで はね返す。', 'Reflect enemy projectiles back at double power for 4 seconds.'); } },
  { id: 'sanctuary', get name() { return tr('いやしのわ', 'Healing Circle'); }, kind: 'active', lv: 1, mp: 30, cd: 14, icon: '✨', get desc() { return tr('6秒のあいだ、足もとに わを作る。HPが少しずつ かいふくし、てきを おし返す。', 'Create a sanctuary at your feet for 6s that heals HP and repels foes.'); } },
  { id: 'fortress', get name() { return tr('ようさい', 'Fortress'); }, kind: 'passive', lv: 3, mp: 0, cd: 0, icon: '🏰', get desc() { return tr('ぼうぎょの 30%ぶんが、こうげきに たされる。', 'Adds 30% of your DEF to ATK.'); } },
  { id: 'bulwark', get name() { return tr('ひっさつ・むてきのたて', 'Ultimate: Invincible Aegis'); }, kind: 'active', lv: 5, mp: 40, cd: 16, icon: '🌟', get desc() { return tr('2.5秒のあいだ すべてのこうげきを ふせぎ、さいごに しょうげき波を 出す。', 'Block all attacks for 2.5s, then unleash a shockwave.'); } },
  // ---- 2だんわざの書（1だん目で じょうたいに入り、そのかいのあいだ 2だん目が使える）
  { id: 'kenkiup', get name() { return tr('けんきアップ', 'Sword Aura'); }, kind: 'active', lv: 1, mp: 20, cd: 1, icon: '⚜️', stance: 'kenki', get desc() { return tr('【1だん目】このかいでは こうげきが15%上がり、2だん目の「まわるけん」が使える。', '[Stage 1] +15% ATK on this floor and unlocks Stage 2: Orbiting Blades.'); } },
  { id: 'zantetsu', get name() { return tr('まわるけん', 'Orbiting Blades'); }, kind: 'active', lv: 3, mp: 22, cd: 2.5, icon: '🗡️', needs: 'kenki', get desc() { return tr('【2だん目】けんきのときだけ使える。まわるけんを3本出す（最大6本）。てきに当たると消える。', '[Stage 2] Requires Sword Aura. Summon 3 orbiting blades (max 6) that vanish on hit.'); } },
  { id: 'manaup', get name() { return tr('まりょくぜんかい', 'Mana Surge'); }, kind: 'active', lv: 1, mp: 20, cd: 1, icon: '💠', stance: 'manaflow', get desc() { return tr('【1だん目】このかいでは まりょくが15%上がり、2だん目の「メテオ」が使える。', '[Stage 1] +15% MAG on this floor and unlocks Stage 2: Meteor.'); } },
  { id: 'meteor', get name() { return tr('メテオ', 'Meteor'); }, kind: 'active', lv: 3, mp: 32, cd: 4, icon: '🌋', needs: 'manaflow', get desc() { return tr('【2だん目】まりょくぜんかいのときだけ使える。てき3体に いん石を落とし、ふきとばす。', '[Stage 2] Requires Mana Surge. Drop meteors on 3 foes, knocking them back.'); } },
  { id: 'oathup', get name() { return tr('まもりのちかい', "Guardian's Oath"); }, kind: 'active', lv: 1, mp: 20, cd: 1, icon: '🔰', stance: 'oath', get desc() { return tr('【1だん目】このかいでは ぼうぎょが15%上がり、2だん目の「さばきのたて」が使える。', "[Stage 1] +15% DEF on this floor and unlocks Stage 2: Shield of Judgment."); } },
  { id: 'judgment', get name() { return tr('さばきのたて', 'Shield of Judgment'); }, kind: 'active', lv: 3, mp: 26, cd: 4, icon: '🔆', needs: 'oath', get desc() { return tr('【2だん目】まもりのちかいのときだけ使える。光の波で まわりのてきを 2秒うごけなくする。', "[Stage 2] Requires Guardian's Oath. Light wave stuns nearby foes for 2s."); } },
];

export const SKILLS: Record<string, SkillDef> = Object.fromEntries(SKILL_LIST.map((s) => [s.id, s]));

/**
 * 技の予備動作（秒）と、そのあいだ体にまとう光の色。予備動作が終わった瞬間に技が出る。
 * すばやい技は短く、大技ほど長い。身を守る技（魔法障壁など）は短めにしてある。
 */
const SKILL_CAST: Record<string, [number, string]> = {
  smash: [0.18, '#ffd080'],
  spin: [0.22, '#ffffff'],
  dash: [0.1, '#e8f4ff'],
  wave: [0.16, '#c8e0ff'],
  rush: [0.18, '#ffe0a0'],
  flame: [0.3, '#ff8030'],
  blades: [0.45, '#ffffff'],
  firebolt: [0.15, '#ff9a50'],
  heal: [0.28, '#7af07a'],
  barrier: [0.12, '#c8a0ff'],
  bolt: [0.25, '#bfefff'],
  frost: [0.32, '#a8e8ff'],
  storm: [0.5, '#bfefff'],
  shieldbash: [0.18, '#f0e8d8'],
  ironwall: [0.2, '#a8c8f0'],
  charge: [0.18, '#f0e8d8'],
  reflect: [0.15, '#ffe080'],
  sanctuary: [0.35, '#fff0a0'],
  bulwark: [0.25, '#ffe080'],
  zantetsu: [0.3, '#ff9a70'],
  meteor: [0.45, '#ff8030'],
  judgment: [0.4, '#fff0a0'],
};

/** 技の予備動作の長さと光の色（2段階の書の1段目は 0.4 秒、状態の色） */
export function skillCast(id: string): { t: number; color: string } {
  const c = SKILL_CAST[id];
  if (c) return { t: c[0], color: c[1] };
  const st = SKILLS[id]?.stance;
  return { t: 0.4, color: st ? STANCES[st].color : '#ffffff' };
}

/** パラメタの書を作る。初級は Lv3 まで +2 ずつ、中級は Lv4 まで +3 ずつ、上級は Lv5 まで +4 ずつ */
function statBook(stat: Stat, tier: 1 | 2 | 3, jaName: string, enName: string, color: string, jaDesc: string, enDesc: string): BookDef {
  const src: BookDef['source'] = tier === 3 ? 'dungeon' : 'shop';
  return {
    id: `${stat}${tier}`,
    get name() { return tr(`${jaName}・${TIER_NAME[tier]}`, `${enName}: ${TIER_NAME[tier]}`); },
    kind: 'stat',
    tier,
    source: src,
    price: [0, 200, 600, 0][tier],
    minFloor: [0, 0, 3, 4][tier],
    color,
    get desc() { return tr(jaDesc, enDesc); },
    maxLv: tier + 2,
    skills: [],
    stat: { key: stat, perLv: tier + 1 },
  };
}

function techBook(school: School, tier: 1 | 2 | 3 | 4, jaName: string, enName: string, color: string, jaDesc: string, enDesc: string, skills: string[]): BookDef {
  return {
    id: `${school}${tier}`,
    get name() { return tr(`${jaName}・${TIER_NAME[tier]}`, `${enName}: ${TIER_NAME[tier]}`); },
    kind: 'tech',
    tier,
    source: tier >= 3 ? 'dungeon' : school === 'sword' && tier === 1 ? 'start' : 'shop',
    price: [0, 300, 650, 0, 0][tier],
    minFloor: [0, 0, 3, 5, 5][tier],
    color,
    get desc() { return tr(jaDesc, enDesc); },
    maxLv: Math.max(...skills.map((s) => SKILLS[s].lv)),
    skills,
    school,
  };
}

export const BOOKS: BookDef[] = [
  // ---- わざの書
  techBook('sword', 1, 'けんの書', 'Tome of the Sword', '#a83a32', 'かけだしの けん士が さいしょに読む本。', 'The first book every aspiring swordsman reads.', ['smash', 'spin', 'dash']),
  techBook('sword', 2, 'けんの書', 'Tome of the Sword', '#c0402a', '王国の キシ団に つたわる けんの本。', 'Swordsmanship passed down by the royal knights.', ['wave', 'combo', 'rush']),
  techBook('sword', 3, 'けんの書', 'Tome of the Sword', '#e04a20', 'でんせつの けん士が のこした ひみつの本。', 'Secret techniques left behind by a legendary blademaster.', ['flame', 'evade', 'blades']),
  techBook('magic', 1, 'まほうの書', 'Tome of Magic', '#5a4ab0', 'まほう学校の にゅうもん書。', 'An introductory textbook from the academy of magic.', ['firebolt', 'heal', 'mpregen']),
  techBook('magic', 2, 'まほうの書', 'Tome of Magic', '#3a6ac8', 'おうきゅうの まほうつかいの ノート。', 'Spell notes penned by a royal court mage.', ['bolt', 'regen', 'barrier']),
  techBook('magic', 3, 'まほうの書', 'Tome of Magic', '#3ab0d0', '空のしんでんに あった すごいまほうの本。', 'Arcane spells recovered from the Sky Temple.', ['frost', 'focus', 'storm']),
  techBook('shield', 1, 'たての書', 'Tome of the Shield', '#8a7a5a', 'お城の門を まもる へいしの本。', 'A manual for guards defending the castle gates.', ['shieldbash', 'ironwall', 'counter']),
  techBook('shield', 2, 'たての書', 'Tome of the Shield', '#7a8a9a', '重いよろいの キシ団の たての本。', 'Shield arts of the heavy-armored knight order.', ['charge', 'sturdy', 'reflect']),
  techBook('shield', 3, 'たての書', 'Tome of the Shield', '#c8a040', 'せいなる キシの ちかいが 書かれた本。', 'Sacred vows of the paladins, inscribed in steel.', ['sanctuary', 'fortress', 'bulwark']),
  // ---- 2だんわざの書（きけんど5のかいから）
  techBook('sword', 4, 'けんの書', 'Tome of the Sword', '#ff5a3a', 'けんきを出してから はなつ、2だんわざの本。', 'A Twin-tier tome: awaken Sword Aura to unleash Stage 2.', ['kenkiup', 'zantetsu']),
  techBook('magic', 4, 'まほうの書', 'Tome of Magic', '#8a50e0', 'まりょくを上げてから つかう、2だんわざの本。', 'A Twin-tier tome: surge with mana to call down Stage 2.', ['manaup', 'meteor']),
  techBook('shield', 4, 'たての書', 'Tome of the Shield', '#e8d070', 'ちかいを立ててから つかう、2だんわざの本。', 'A Twin-tier tome: swear an oath to invoke Stage 2.', ['oathup', 'judgment']),
  // ---- のうりょくの書
  statBook('atk', 1, '力の書', 'Tome of Might', '#b8603a', '読むだけで うでに 力がわいてくる。', 'Merely reading it fills your arms with strength.',),
  statBook('atk', 2, '力の書', 'Tome of Might', '#c84a2a', 'つよい体を つくる コツが書いた本。', 'Secrets to forging a mighty, battle-hardened body.',),
  statBook('atk', 3, '力の書', 'Tome of Might', '#d83018', 'むかしの 戦う神の 力がやどる本。', 'A tome infused with the might of an ancient war god.',),
  statBook('mag', 1, 'まりょくの書', 'Tome of Wisdom', '#7a5ac8', 'まりょくの 使いかたが 書かれた本。', 'Fundamentals of channeling magical energy.',),
  statBook('mag', 2, 'まりょくの書', 'Tome of Wisdom', '#6a3ad0', '大けんじゃの じゅぎょうノート。', 'Lecture notes written by a great archsage.',),
  statBook('mag', 3, 'まりょくの書', 'Tome of Wisdom', '#8a20e0', '星のふしぎな力が 書かれた本。', 'Mysteries of astral power drawn from the stars.',),
  statBook('def', 1, 'まもりの書', 'Tome of Guard', '#5a7a9a', '身をまもる コツが 書かれた本。', 'Practical lessons in parrying and guarding.',),
  statBook('def', 2, 'まもりの書', 'Tome of Guard', '#4a6aa8', 'お城をまもる キシの 本。', 'Defensive treatises of the royal castle guard.',),
  statBook('def', 3, 'まもりの書', 'Tome of Guard', '#2a50b8', 'ぜったいに 負けない とりで の本。', 'Teachings of an impregnable fortress that never fell.',),
  statBook('luck', 1, '幸運の書', 'Tome of Fortune', '#58a848', '四つ葉のクローバーが はさまった本。', 'A book with a four-leaf clover pressed inside.',),
  statBook('luck', 2, '幸運の書', 'Tome of Fortune', '#3a9a6a', '大しょうにんが いつも持っていた本。', 'A lucky ledger kept by a legendary merchant.',),
  statBook('luck', 3, '幸運の書', 'Tome of Fortune', '#d8b030', 'めがみの 幸運が こめられた 金の本。', 'A gilded tome blessed by the goddess of fortune.',),
];

export const START_BOOK = 'sword1';

export function bookById(id: string): BookDef {
  return BOOKS.find((b) => b.id === id) ?? BOOKS[0];
}

export function isBook(id: string): boolean {
  return BOOKS.some((b) => b.id === id);
}

/** 本の最大レベル */
export function bookMaxLv(b: BookDef): number {
  return b.maxLv;
}

/** レベル lv の本を次のレベルへ上げるのに必要なSP */
export function lvUpCost(lv: number): number {
  // Lv0→1 は SP 1、それ以降は今のレベルと同じ SP
  if (lv < 1) return 1;
  return lv;
}

/** スキルを収録している本 */
export function bookOfSkill(skillId: string): BookDef | undefined {
  return BOOKS.find((b) => b.skills.includes(skillId));
}

/** 魔術かどうか（魔力解放の対象） */
export function isMagic(skillId: string): boolean {
  return bookOfSkill(skillId)?.school === 'magic';
}

/** 本のしゅるいの見出し（例：「けんのわざ・初級」「こうげき・中級」） */
export function bookTag(b: BookDef): string {
  if (b.kind === 'tech' && b.school) {
    return tr(`${SCHOOL_NAME[b.school]}のわざ・${TIER_NAME[b.tier]}`, `${SCHOOL_NAME[b.school]} · ${TIER_NAME[b.tier]}`);
  }
  return tr(`${STAT_NAME[b.stat!.key]}・${TIER_NAME[b.tier]}`, `${STAT_NAME[b.stat!.key]} · ${TIER_NAME[b.tier]}`);
}

/** 本の中身の短い説明（道具屋や本だなで使う） */
export function bookSummary(b: BookDef): string {
  if (b.kind === 'stat' && b.stat) {
    return tr(
      `Lv1ごとに ${STAT_NAME[b.stat.key]} +${b.stat.perLv}（最大 +${b.stat.perLv * b.maxLv}）`,
      `${STAT_NAME[b.stat.key]} +${b.stat.perLv} per Lv (max +${b.stat.perLv * b.maxLv})`,
    );
  }
  return b.skills.map((s) => `Lv${SKILLS[s].lv} ${SKILLS[s].icon}${SKILLS[s].name}`).join(tr('・', ' · '));
}

/** 古いいせきのたから。手に入れてから、まぼろしの本のうつしだと分かる */
export function treasureName(): string {
  return tr('ゼロの書・アカシャ', 'Tome of Zero: Akasha');
}

/** なぞの本（ダンジョンでひろい、まだしらべていない本） */
export const UNIDENTIFIED_COLOR = '#6a3a8a';
export function unidentifiedName(): string {
  return tr('なぞの本', 'Mystery Book');
}
/** 道具屋でのしらべ代金は本のしゅるいで変わる */
const APPRAISE_PRICE: Record<BookKind, number> = { stat: 150, tech: 350 };
/** てんしゅが感じとる本の力 */
const APPRAISE_HINT: Record<BookKind, string> = {
  get stat() { return tr('ちいさな力', 'Faint power'); },
  get tech() { return tr('つよい力', 'Strong power'); },
};
/** 浅い階で出る初級の本は、力が弱いので安い */
const APPRAISE_LOW: Record<BookKind, number> = { stat: 50, tech: 80 };
export function appraiseHint(b: BookDef): string {
  return b.tier === 1 ? tr('ほのかな力', 'Subtle power') : APPRAISE_HINT[b.kind];
}
export function appraisePrice(b: BookDef): number {
  return (b.tier === 1 ? APPRAISE_LOW : APPRAISE_PRICE)[b.kind];
}

/** ダンジョンでしか見つからない本を道具屋が買い取る値段 */
const DUNGEON_SELL: Record<BookKind, number> = { stat: 300, tech: 500 };

/** 道具屋が本を買い取る値段。店で売っている本は売値の半額。最初の本は売れない（0） */
export function sellPrice(b: BookDef): number {
  if (b.source === 'start') return 0;
  if (b.source === 'shop') return Math.floor(b.price / 2);
  return DUNGEON_SELL[b.kind];
}

/** Lv0 からレベル lv まで上げるのに使った SP の合計 */
export function spSpent(lv: number): number {
  let sp = 0;
  for (let l = 0; l < lv; l++) sp += lvUpCost(l);
  return sp;
}
