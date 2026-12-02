export type SkillKind = 'active' | 'passive';

/** パラメタ：こうげき（けん・たて）、まりょく（つえ・まほう）、ぼうぎょ（ダメージをへらす）、うん（かいしん・おとす率・ゴールド） */
export type Stat = 'atk' | 'mag' | 'def' | 'luck';
export const STATS: Stat[] = ['atk', 'mag', 'def', 'luck'];
export const STAT_NAME: Record<Stat, string> = { atk: 'こうげき', mag: 'まりょく', def: 'ぼうぎょ', luck: 'うん' };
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
  return `かいしん ${Math.round(critRate(luck) * 100)}%・おとす率 ×${dropMult(luck).toFixed(2)}・ゴールド +${Math.round((goldMult(luck) - 1) * 100)}%`;
}

/** わざのしゅるい。あうぶき（けん・つえ・たて）をそうびしているときだけ使える */
export type School = 'sword' | 'magic' | 'shield';
export const SCHOOL_NAME: Record<School, string> = { sword: 'けん', magic: 'まほう', shield: 'たて' };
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
  kenki: { id: 'kenki', name: 'けんき', icon: '⚜️', color: '#ff7a50', boost: 'atk' },
  manaflow: { id: 'manaflow', name: 'まりょくぜんかい', icon: '💠', color: '#b890ff', boost: 'mag' },
  oath: { id: 'oath', name: 'まもりのちかい', icon: '🔰', color: '#fff0a0', boost: 'def' },
};

/** 状態の効果の説明（例：「こうげき +15%」） */
export function stanceText(st: StanceDef): string {
  return `${STAT_NAME[st.boost]} +${Math.round(STANCE_BOOST * 100)}%`;
}

export type BookKind = 'stat' | 'tech';
export const BOOK_KIND_NAME: Record<BookKind, string> = { stat: 'のうりょく', tech: 'わざ' };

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

export const TIER_NAME = ['', '初級', '中級', '上級', '二だん'];

const SKILL_LIST: SkillDef[] = [
  // ---- けん（こうげきで つよさが決まる。けんを そうびしているときだけ使える）
  { id: 'smash', name: 'つよい一げき', kind: 'active', lv: 1, mp: 6, cd: 1, icon: '💥', desc: '力をこめて 前をなぎはらう。ふつうより 広く重い一げき。' },
  { id: 'spin', name: 'かいてんぎり', kind: 'active', lv: 2, mp: 15, cd: 2, icon: '🌀', desc: 'まわりの てきを まとめてきって、ふきとばす。' },
  { id: 'dash', name: 'はやて', kind: 'active', lv: 3, mp: 10, cd: 8, icon: '👟', desc: '4秒のあいだ、とても速く 走れる。' },
  { id: 'wave', name: 'つるぎの波', kind: 'active', lv: 1, mp: 12, cd: 1, icon: '🌙', desc: 'きった波を とばす。てきを つきぬけて まっすぐ進む。' },
  { id: 'combo', name: 'れんぞくぎり', kind: 'passive', lv: 2, mp: 0, cd: 0, icon: '⚡', desc: 'けんの ふつうこうげきが 速くなる。' },
  { id: 'rush', name: 'とっしんぎり', kind: 'active', lv: 4, mp: 14, cd: 3, icon: '🏃', desc: '前へ とっしんして、通ったてきを きる。とっしん中は むてき。' },
  { id: 'flame', name: 'ほのおのわ', kind: 'active', lv: 1, mp: 30, cd: 8, icon: '🔥', desc: '4秒のあいだ、まわりに ほのおを出して、ちかづく てきを もやす。' },
  { id: 'evade', name: 'みきり', kind: 'passive', lv: 3, mp: 0, cd: 0, icon: '👁️', desc: '20%の かくりつで、てきの こうげきを よける。' },
  { id: 'blades', name: 'ひっさつ・千のやいば', kind: 'active', lv: 5, mp: 40, cd: 14, icon: '⚔️', desc: '1.5秒のあいだ、まわりの てきを たくさんの やいばで きりまくる。' },
  // ---- まほう（まりょくで つよさが決まる。つえを そうびしているときだけ使える）
  { id: 'firebolt', name: '火の玉', kind: 'active', lv: 1, mp: 6, cd: 0.5, icon: '☄️', desc: '向いている 方向へ 火の玉を とばす。' },
  { id: 'heal', name: 'ヒール', kind: 'active', lv: 2, mp: 20, cd: 3, icon: '💚', desc: 'HPを かいふくする。まりょくが高いほど たくさん かいふく。' },
  { id: 'mpregen', name: 'MPのめぐり', kind: 'passive', lv: 3, mp: 0, cd: 0, icon: '🔷', desc: 'MPが しぜんに かいふくする速さが 3倍になる。' },
  { id: 'bolt', name: 'サンダー', kind: 'active', lv: 1, mp: 18, cd: 1.5, icon: '🌩️', desc: 'いちばん近い てきに かみなりを落とし、近くのてきへ 2回まで つなぐ。' },
  { id: 'regen', name: 'しぜんかいふく', kind: 'passive', lv: 2, mp: 0, cd: 0, icon: '🌿', desc: 'HPが 少しずつ じどうで かいふくする。' },
  { id: 'barrier', name: 'まほうバリア', kind: 'active', lv: 4, mp: 25, cd: 12, icon: '🔮', desc: '3秒のあいだ、どんな ダメージも ふせぐ。' },
  { id: 'frost', name: 'こおりのわ', kind: 'active', lv: 1, mp: 28, cd: 9, icon: '❄️', desc: 'まわりの てきに ダメージをあたえ、2.5秒のあいだ こおらせる。' },
  { id: 'focus', name: 'MPせつやく', kind: 'passive', lv: 3, mp: 0, cd: 0, icon: '✴️', desc: 'まほうで つかうMPが 25%へる。' },
  { id: 'storm', name: 'サンダーストーム', kind: 'active', lv: 5, mp: 50, cd: 15, icon: '⛈️', desc: 'まわりにいる すべての てきに 強い かみなりを 落とす。' },
  // ---- たて（ぼうぎょと こうげきで つよさが決まる。たてを そうびしているときだけ使える）
  { id: 'shieldbash', name: 'たてアタック', kind: 'active', lv: 1, mp: 8, cd: 1.2, icon: '🛡️', desc: 'たてで 前のてきを ふきとばし、1.5秒うごけなくする。ぼうぎょが高いほど強い。' },
  { id: 'ironwall', name: 'てっぺき', kind: 'active', lv: 2, mp: 18, cd: 12, icon: '🧱', desc: '5秒のあいだ、ぼうぎょが 2倍になる。' },
  { id: 'counter', name: 'はんげき', kind: 'passive', lv: 3, mp: 0, cd: 0, icon: '💢', desc: 'ダメージを受けると、たてで おし返して まわりのてきに ダメージ。' },
  { id: 'charge', name: 'たてとっしん', kind: 'active', lv: 1, mp: 14, cd: 3, icon: '🐗', desc: 'たてをかまえて とっしんし、てきを ふきとばして うごけなくする。とっしん中は むてき。' },
  { id: 'sturdy', name: 'どっしり', kind: 'passive', lv: 2, mp: 0, cd: 0, icon: '⛰️', desc: 'こうげきを受けても ふきとばされず、そのあと むてき時間が 長くなる。' },
  { id: 'reflect', name: 'はんしゃのたて', kind: 'active', lv: 4, mp: 20, cd: 10, icon: '🪞', desc: '4秒のあいだ、てきの とびどうぐを 2倍の強さで はね返す。' },
  { id: 'sanctuary', name: 'いやしのわ', kind: 'active', lv: 1, mp: 30, cd: 14, icon: '✨', desc: '6秒のあいだ、足もとに わを作る。HPが少しずつ かいふくし、てきを おし返す。' },
  { id: 'fortress', name: 'ようさい', kind: 'passive', lv: 3, mp: 0, cd: 0, icon: '🏰', desc: 'ぼうぎょの 30%ぶんが、こうげきに たされる。' },
  { id: 'bulwark', name: 'ひっさつ・むてきのたて', kind: 'active', lv: 5, mp: 40, cd: 16, icon: '🌟', desc: '2.5秒のあいだ すべてのこうげきを ふせぎ、さいごに しょうげき波を 出す。' },
  // ---- 2だんわざの書（1だん目で じょうたいに入り、そのかいのあいだ 2だん目が使える）
  { id: 'kenkiup', name: 'けんきアップ', kind: 'active', lv: 1, mp: 20, cd: 1, icon: '⚜️', stance: 'kenki', desc: '【1だん目】このかいでは こうげきが15%上がり、2だん目の「まわるけん」が使える。' },
  { id: 'zantetsu', name: 'まわるけん', kind: 'active', lv: 3, mp: 22, cd: 2.5, icon: '🗡️', needs: 'kenki', desc: '【2だん目】けんきのときだけ使える。まわるけんを3本出す（最大6本）。てきに当たると消える。' },
  { id: 'manaup', name: 'まりょくぜんかい', kind: 'active', lv: 1, mp: 20, cd: 1, icon: '💠', stance: 'manaflow', desc: '【1だん目】このかいでは まりょくが15%上がり、2だん目の「メテオ」が使える。' },
  { id: 'meteor', name: 'メテオ', kind: 'active', lv: 3, mp: 32, cd: 4, icon: '🌋', needs: 'manaflow', desc: '【2だん目】まりょくぜんかいのときだけ使える。てき3体に いん石を落とし、ふきとばす。' },
  { id: 'oathup', name: 'まもりのちかい', kind: 'active', lv: 1, mp: 20, cd: 1, icon: '🔰', stance: 'oath', desc: '【1だん目】このかいでは ぼうぎょが15%上がり、2だん目の「さばきのたて」が使える。' },
  { id: 'judgment', name: 'さばきのたて', kind: 'active', lv: 3, mp: 26, cd: 4, icon: '🔆', needs: 'oath', desc: '【2だん目】まもりのちかいのときだけ使える。光の波で まわりのてきを 2秒うごけなくする。' },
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
function statBook(stat: Stat, tier: 1 | 2 | 3, name: string, color: string, desc: string): BookDef {
  const src: BookDef['source'] = tier === 3 ? 'dungeon' : 'shop';
  return {
    id: `${stat}${tier}`,
    name: `${name}・${TIER_NAME[tier]}`,
    kind: 'stat',
    tier,
    source: src,
    price: [0, 200, 600, 0][tier],
    minFloor: [0, 0, 3, 4][tier],
    color,
    desc,
    maxLv: tier + 2,
    skills: [],
    stat: { key: stat, perLv: tier + 1 },
  };
}

function techBook(school: School, tier: 1 | 2 | 3 | 4, name: string, color: string, desc: string, skills: string[]): BookDef {
  return {
    id: `${school}${tier}`,
    name: `${name}・${TIER_NAME[tier]}`,
    kind: 'tech',
    tier,
    source: tier >= 3 ? 'dungeon' : school === 'sword' && tier === 1 ? 'start' : 'shop',
    price: [0, 300, 650, 0, 0][tier],
    minFloor: [0, 0, 3, 5, 5][tier],
    color,
    desc,
    maxLv: Math.max(...skills.map((s) => SKILLS[s].lv)),
    skills,
    school,
  };
}

export const BOOKS: BookDef[] = [
  // ---- わざの書
  techBook('sword', 1, 'けんの書', '#a83a32', 'かけだしの けん士が さいしょに読む本。', ['smash', 'spin', 'dash']),
  techBook('sword', 2, 'けんの書', '#c0402a', '王国の キシ団に つたわる けんの本。', ['wave', 'combo', 'rush']),
  techBook('sword', 3, 'けんの書', '#e04a20', 'でんせつの けん士が のこした ひみつの本。', ['flame', 'evade', 'blades']),
  techBook('magic', 1, 'まほうの書', '#5a4ab0', 'まほう学校の にゅうもん書。', ['firebolt', 'heal', 'mpregen']),
  techBook('magic', 2, 'まほうの書', '#3a6ac8', 'おうきゅうの まほうつかいの ノート。', ['bolt', 'regen', 'barrier']),
  techBook('magic', 3, 'まほうの書', '#3ab0d0', '空のしんでんに あった すごいまほうの本。', ['frost', 'focus', 'storm']),
  techBook('shield', 1, 'たての書', '#8a7a5a', 'お城の門を まもる へいしの本。', ['shieldbash', 'ironwall', 'counter']),
  techBook('shield', 2, 'たての書', '#7a8a9a', '重いよろいの キシ団の たての本。', ['charge', 'sturdy', 'reflect']),
  techBook('shield', 3, 'たての書', '#c8a040', 'せいなる キシの ちかいが 書かれた本。', ['sanctuary', 'fortress', 'bulwark']),
  // ---- 2だんわざの書（きけんど5のかいから）
  techBook('sword', 4, 'けんの書', '#ff5a3a', 'けんきを出してから はなつ、2だんわざの本。', ['kenkiup', 'zantetsu']),
  techBook('magic', 4, 'まほうの書', '#8a50e0', 'まりょくを上げてから つかう、2だんわざの本。', ['manaup', 'meteor']),
  techBook('shield', 4, 'たての書', '#e8d070', 'ちかいを立ててから つかう、2だんわざの本。', ['oathup', 'judgment']),
  // ---- のうりょくの書
  statBook('atk', 1, '力の書', '#b8603a', '読むだけで うでに 力がわいてくる。'),
  statBook('atk', 2, '力の書', '#c84a2a', 'つよい体を つくる コツが書いた本。'),
  statBook('atk', 3, '力の書', '#d83018', 'むかしの 戦う神の 力がやどる本。'),
  statBook('mag', 1, 'まりょくの書', '#7a5ac8', 'まりょくの 使いかたが 書かれた本。'),
  statBook('mag', 2, 'まりょくの書', '#6a3ad0', '大けんじゃの じゅぎょうノート。'),
  statBook('mag', 3, 'まりょくの書', '#8a20e0', '星のふしぎな力が 書かれた本。'),
  statBook('def', 1, 'まもりの書', '#5a7a9a', '身をまもる コツが 書かれた本。'),
  statBook('def', 2, 'まもりの書', '#4a6aa8', 'お城をまもる キシの 本。'),
  statBook('def', 3, 'まもりの書', '#2a50b8', 'ぜったいに 負けない とりで の本。'),
  statBook('luck', 1, '幸運の書', '#58a848', '四つ葉のクローバーが はさまった本。'),
  statBook('luck', 2, '幸運の書', '#3a9a6a', '大しょうにんが いつも持っていた本。'),
  statBook('luck', 3, '幸運の書', '#d8b030', 'めがみの 幸運が こめられた 金の本。'),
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
  if (b.kind === 'tech' && b.school) return `${SCHOOL_NAME[b.school]}のわざ・${TIER_NAME[b.tier]}`;
  return `${STAT_NAME[b.stat!.key]}・${TIER_NAME[b.tier]}`;
}

/** 本の中身の短い説明（道具屋や本だなで使う） */
export function bookSummary(b: BookDef): string {
  if (b.kind === 'stat' && b.stat) return `Lv1ごとに ${STAT_NAME[b.stat.key]} +${b.stat.perLv}（最大 +${b.stat.perLv * b.maxLv}）`;
  return b.skills.map((s) => `Lv${SKILLS[s].lv} ${SKILLS[s].icon}${SKILLS[s].name}`).join('・');
}

/** 古いいせきのたから。手に入れてから、まぼろしの本のうつしだと分かる */
export const TREASURE_NAME = 'ゼロの書・アカシャ';

/** なぞの本（ダンジョンでひろい、まだしらべていない本） */
export const UNIDENTIFIED_COLOR = '#6a3a8a';
export const UNIDENTIFIED_NAME = 'なぞの本';
/** 道具屋でのしらべ代金は本のしゅるいで変わる */
const APPRAISE_PRICE: Record<BookKind, number> = { stat: 150, tech: 350 };
/** てんしゅが感じとる本の力 */
const APPRAISE_HINT: Record<BookKind, string> = { stat: 'ちいさな力', tech: 'つよい力' };
/** 浅い階で出る初級の本は、力が弱いので安い */
const APPRAISE_LOW: Record<BookKind, number> = { stat: 50, tech: 80 };
export function appraiseHint(b: BookDef): string {
  return b.tier === 1 ? 'ほのかな力' : APPRAISE_HINT[b.kind];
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
