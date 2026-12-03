import { tr } from './i18n';
import { BOOKS, SKILLS, START_BOOK, isBook, lvUpCost, spSpent } from './skills';
import { eqSellPrice } from './equipment';
import { BOUNTY_FLOORS, DUNGEONS, FIELD_DUNGEONS, RANK_B, RANK_S, RUINS, rankDef, ruinBossById } from './dungeons';
import { START_MINUTES } from './daytime';
import { LEGACY_SEEN, canRead } from './story';

export const HOTBAR_SIZE = 5;
/** 持ち歩けるスキルブックの数 */
export const MAX_CARRY = 3;

/** セーブデータの版。2 = スキルブックの系統（パラメタ・技）ができた版 */
export const SAVE_VER = 2;

/** 未鑑定の本。no は拾った順の通し番号（鑑定するまで変わらない） */
export interface UnidentifiedBook {
  no: number;
  book: string;
}

/** ギルドの討伐依頼。boss は RUIN_BOSSES の id、floor は古代遺跡の何階に居座っているか */
export interface Bounty {
  boss: string;
  floor: number;
  /** ギルドで受注した。受注するまではボスは遺跡に現れない */
  accepted: boolean;
  /** 倒した（ギルドに報告すると報酬がもらえる） */
  done: boolean;
}

export interface SaveData {
  ver: number;
  gold: number;
  /** 銀行に預けているゴールド。倒れても減らない */
  bank: number;
  /** 未使用の経験値 (SPに変換できる) */
  exp: number;
  sp: number;
  /** これまでにEXPから変換したSPの数 (変換コストが上がる) */
  spBought: number;
  /** 持っているすべての本 */
  books: string[];
  /** かばんに入れて持ち歩いている本（最大 MAX_CARRY 冊）。残りは家の本棚にある */
  carried: string[];
  /** 本ごとのレベル。本はレベル0（効果なし）から始まる */
  bookLv: Record<string, number>;
  /**
   * ダンジョンで拾ったまま、まだ鑑定していない本。正体が分からず使えない。
   * 持っている本と同じ本のこともある。かばんの枠は使わない。
   * （以前は「呪われた本」と呼んでいたので、セーブの項目名は cursed のまま）
   */
  cursed: UnidentifiedBook[];
  /** これまでに拾った未鑑定の本の数（通し番号に使う） */
  curseSeq: number;
  /** 同じ本の予備（本の id → 冊数）。道具屋で売れる */
  spares: Record<string, number>;
  /** 覚えたスキル（本のレベルから決まる） */
  learned: string[];
  hotbar: (string | null)[];
  /** 装備中の武器・防具と、持っている武器・防具 */
  weapon: string;
  armor: string;
  weapons: string[];
  armors: string[];
  /** 鍛冶で鍛えた段階（装備の id → +n） */
  plus: Record<string, number>;
  /** 持っている鉱石（鉱石の id → 個数） */
  ores: Record<string, number>;
  /** 持っている魔物の素材（素材の id → 個数）。武器作成に使う */
  mats: Record<string, number>;
  potions: number;
  ethers: number;
  /** これまでに到達した最も高い危険度（店の入荷などが決まる） */
  maxFloor: number;
  /** 古代遺跡の秘宝を手に入れた */
  cleared: boolean;
  /** ハンターギルドのランク（0 = E … 3 = B, 4 = S） */
  rank: number;
  /** ギルドの受付嬢に昇格を祝ってもらったランク（rank より低ければ、次にギルドへ行ったときに祝われる） */
  greeted: number;
  /** 最後の階まで踏破したダンジョン */
  conquered: string[];
  /** ダンジョンごとに到達した最も深い階 */
  reached: Record<string, number>;
  /** ゲーム内の時刻（冒険を始めてからの通算の分。何日目かと時刻はここから決まる） */
  minutes: number;
  /** ギルドに出ている討伐依頼（ギルドを開くと出る。受注するまでボスは現れない） */
  bounty: Bounty | null;
  /** これまでに報告した討伐依頼の数 */
  bounties: number;
  /** 見終わった物語の場面（story.ts の SceneId）。いまの幕と目的はここから決まる */
  seen: string[];
  /** 索引に写した本（一度でも正体が分かって手に入れた本）。売っても消えない */
  codex: string[];
  /** かなえた町の人の頼みごと（requests.ts の id） */
  requests: string[];
  /** 見終わった操作チュートリアル（tutorial.ts の id） */
  tutorials?: string[];
  /** 古いセーブから移行したときの知らせ（一度表示したら消す） */
  notice?: string;
}

export function newSave(): SaveData {
  return {
    ver: SAVE_VER,
    gold: 100,
    bank: 0,
    exp: 0,
    sp: 3,
    spBought: 0,
    books: [],
    carried: [],
    bookLv: {},
    cursed: [],
    curseSeq: 0,
    spares: {},
    learned: [],
    hotbar: Array(HOTBAR_SIZE).fill(null),
    weapon: 'dagger',
    armor: 'cloth',
    weapons: ['dagger'],
    armors: ['cloth'],
    plus: {},
    ores: {},
    mats: {},
    potions: 2,
    ethers: 1,
    maxFloor: 0,
    cleared: false,
    rank: 0,
    greeted: 0,
    conquered: [],
    reached: {},
    minutes: START_MINUTES,
    bounty: null,
    bounties: 0,
    seen: [],
    codex: [],
    requests: [],
    tutorials: [],
  };
}

/** 銀行の利息：階段を1つ降りるたびに預金の BANK_RATE（1回あたり BANK_INTEREST_CAP G まで） */
export const BANK_RATE = 0.02;
export const BANK_INTEREST_CAP = 200;

export function bankInterest(bank: number): number {
  return Math.min(BANK_INTEREST_CAP, Math.floor(bank * BANK_RATE));
}

/** n個目のSPを得るのに必要なEXP */
export function spCost(n: number): number {
  return 25 + 12 * n;
}

const KEY = 'skillbook-hunter-save-v1';
const CLEAR_KEY = 'skillbook-hunter-cleared';

/** ストレージに書けなかったときのセーブ。ページを閉じるまで、倒れたときのやりなおしに使う */
let memory: string | null = null;

/** セーブする。ストレージに書けなければメモリに残し、false を返す */
export function saveGame(d: SaveData): boolean {
  const s = JSON.stringify(d);
  try {
    localStorage.setItem(KEY, s);
    memory = null;
    return true;
  } catch {
    memory = s;
    return false;
  }
}

export function loadGame(): SaveData | null {
  try {
    const s = memory ?? localStorage.getItem(KEY);
    if (!s) return null;
    const raw = JSON.parse(s) as Partial<SaveData>;
    const d = { ...newSave(), ...raw };
    d.bank = Math.max(0, Math.floor(Number(d.bank) || 0));
    d.minutes = Math.max(0, Number(d.minutes) || START_MINUTES);
    if ((raw.ver ?? 1) < SAVE_VER) migrateV1(d, raw);
    migrateCut(d);
    migrateCursed(d, raw);
    if (raw.rank === undefined) migrateGuild(d);
    d.rank = Math.max(0, Math.min(RANK_S, Math.floor(Number(d.rank) || 0)));
    // お祝いができる前のセーブは、いまのランクまで祝ってもらったことにする
    d.greeted = Math.min(d.rank, Math.max(0, Math.floor(Number(raw.greeted ?? d.rank) || 0)));
    d.conquered = (d.conquered ?? []).filter((id) => DUNGEONS.some((x) => x.id === id));
    d.reached = { ...(d.reached ?? {}) };
    const b = d.bounty;
    d.bounty = b && ruinBossById(b.boss) && BOUNTY_FLOORS.includes(b.floor) ? { boss: b.boss, floor: b.floor, accepted: b.accepted ?? true, done: !!b.done } : null;
    d.bounties = Math.max(0, Math.floor(Number(d.bounties) || 0));
    d.books = d.books.filter(isBook);
    d.carried = d.carried.filter((b) => d.books.includes(b)).slice(0, MAX_CARRY);
    // 物語ができる前のセーブは、序章を終えたことにする
    d.seen = Array.isArray(raw.seen) ? raw.seen.filter((x) => typeof x === 'string') : [...LEGACY_SEEN];
    // 序章で最初の本を手に入れるまでは、本が1冊もない
    if (d.books.length === 0 && canRead(d)) {
      d.books = [START_BOOK];
      d.carried = [START_BOOK];
    }
    d.requests = Array.isArray(raw.requests) ? raw.requests.filter((x) => typeof x === 'string') : [];
    d.tutorials = Array.isArray(raw.tutorials) ? raw.tutorials.filter((x) => typeof x === 'string') : [];
    d.codex = [...new Set([...(Array.isArray(raw.codex) ? raw.codex.filter(isBook) : []), ...d.books])];
    d.spares = Object.fromEntries(Object.entries(d.spares ?? {}).filter(([id, n]) => d.books.includes(id) && n > 0));
    // 本のレベルで覚えるスキルをそろえる
    for (const id of d.books) {
      const b = BOOKS.find((x) => x.id === id);
      if (!b) continue;
      d.bookLv[id] = Math.min(b.maxLv, d.bookLv[id] ?? 0);
      for (const s of b.skills) if (SKILLS[s].lv <= d.bookLv[id] && !d.learned.includes(s)) d.learned.push(s);
    }
    d.learned = d.learned.filter((s) => SKILLS[s]);
    d.hotbar = Array.from({ length: HOTBAR_SIZE }, (_, i) => {
      const id = d.hotbar[i] ?? null;
      return id && d.learned.includes(id) && SKILLS[id].kind === 'active' ? id : null;
    });
    return d;
  } catch {
    return null;
  }
}

/**
 * 呪われた本をそろえる。呪われた本を「持っている本」として扱っていた版のセーブは、
 * 本の一覧から外して呪われた本の山へ移す。
 */
function migrateCursed(d: SaveData, raw: Partial<SaveData>) {
  const old = raw as { cursed?: unknown[]; cursedNo?: Record<string, number> };
  const list: UnidentifiedBook[] = [];
  (old.cursed ?? []).forEach((c, i) => {
    if (typeof c === 'string') {
      if (!isBook(c)) return;
      d.books = d.books.filter((b) => b !== c);
      d.carried = d.carried.filter((b) => b !== c);
      delete d.bookLv[c];
      list.push({ no: old.cursedNo?.[c] ?? i + 1, book: c });
    } else if (c && typeof c === 'object' && isBook((c as UnidentifiedBook).book)) {
      list.push({ no: Number((c as UnidentifiedBook).no) || i + 1, book: (c as UnidentifiedBook).book });
    }
  });
  d.cursed = list;
  d.curseSeq = Math.max(d.curseSeq || 0, Object.keys(old.cursedNo ?? {}).length, ...list.map((c) => c.no));
  delete (d as { cursedNo?: unknown }).cursedNo;
}

/**
 * ハンターギルドができる前のセーブ。古代遺跡でたどり着いた階（= 危険度）から、ランクを認定する。
 * 秘宝を手に入れていれば S、遺跡の地下7階まで行っていれば遺跡に入れる B。
 */
function migrateGuild(d: SaveData) {
  const m = d.maxFloor;
  d.rank = d.cleared ? RANK_S : m >= 7 ? RANK_B : m >= 5 ? 2 : m >= 3 ? 1 : 0;
  // 認定したランクより下のダンジョンは踏破したことにする
  d.conquered = FIELD_DUNGEONS.filter((x) => x.rank < d.rank).map((x) => x.id);
  d.reached = {};
  // 遺跡の途中の階から挑めるのは、遺跡に入れるランクのときだけ（旧版の階をそのまま引き継ぐ）
  if (d.rank >= RANK_B) d.reached[RUINS.id] = Math.min(RUINS.depths.length, m);
  if (m > 0) {
    const r = rankDef(d.rank);
    d.notice =
      (d.notice ? d.notice + ' ' : '') +
      tr(
        `町に ハンターギルドが できた！ ランク ${r.name}（${r.title}）に なったよ。ギルドから いろんな場所へ 出発できる。`,
        `The Hunter Guild has opened in town! You are Rank ${r.name} (${r.title}). You can depart to dungeons from the Guild.`,
      );
  }
}

/**
 * 弓と窮地の書がなくなる前のセーブ。なくなった本と装備は、道具屋・武器防具屋の買い取り値ぶんのゴールドに替え、
 * 本のレベル上げに使った SP を返す。未鑑定のままの本は消える。
 */
const CUT_BOOKS: Record<string, { name: string; gold: number }> = {
  bow1: { get name() { return tr('弓術の書・初級', 'Tome of Archery: Novice'); }, gold: 150 },
  bow2: { get name() { return tr('弓術の書・中級', 'Tome of Archery: Adept'); }, gold: 325 },
  bow3: { get name() { return tr('弓術の書・上級', 'Tome of Archery: Master'); }, gold: 500 },
  bow4: { get name() { return tr('弓術の書・二段', 'Tome of Archery: Twin'); }, gold: 500 },
  rage: { get name() { return tr('背水の書', 'Tome of Desperation'); }, gold: 400 },
  endure: { get name() { return tr('不屈の書', 'Tome of Endurance'); }, gold: 400 },
  awaken: { get name() { return tr('覚醒の書', 'Tome of Awakening'); }, gold: 400 },
  reckless: { get name() { return tr('捨て身の書', 'Tome of Recklessness'); }, gold: 400 },
  aegis: { get name() { return tr('魔盾の書', 'Tome of Aegis'); }, gold: 400 },
  fortune: { get name() { return tr('起死回生の書', 'Tome of Revival'); }, gold: 400 },
};
const CUT_WEAPONS: Record<string, { name: string; price: number }> = {
  shortbow: { get name() { return tr('狩人の弓', "Hunter's Bow"); }, price: 160 },
  longbow: { get name() { return tr('イチイの長弓', 'Yew Longbow'); }, price: 520 },
  spiritbow: { get name() { return tr('精霊樹の弓', 'Spiritwood Bow'); }, price: 1350 },
  bonebow: { get name() { return tr('白骨の弓', 'Bone Bow'); }, price: 880 },
};

function migrateCut(d: SaveData) {
  let gold = 0;
  let sp = 0;
  const names: string[] = [];
  for (const [id, cut] of Object.entries(CUT_BOOKS)) {
    const n = (d.books.includes(id) ? 1 : 0) + (d.spares?.[id] ?? 0);
    if (n > 0) {
      gold += cut.gold * n;
      sp += spSpent(d.bookLv?.[id] ?? 0);
      names.push(n > 1 ? `${cut.name}×${n}` : cut.name);
    }
    d.books = d.books.filter((b) => b !== id);
    d.carried = d.carried.filter((b) => b !== id);
    delete d.bookLv?.[id];
    delete d.spares?.[id];
  }
  for (const [id, cut] of Object.entries(CUT_WEAPONS)) {
    if (d.weapons.includes(id)) {
      gold += eqSellPrice(cut.price, d.plus?.[id] ?? 0);
      names.push(cut.name);
    }
    d.weapons = d.weapons.filter((w) => w !== id);
    delete d.plus?.[id];
    if (d.weapon === id) d.weapon = 'dagger';
  }
  if (!d.weapons.includes('dagger')) d.weapons.unshift('dagger');
  // 未鑑定の本（古い版では本の id の文字列のこともある）。この後 migrateCursed で形をそろえる
  const cursedBook = (c: unknown) => (typeof c === 'string' ? c : (c as UnidentifiedBook | null)?.book ?? '');
  const cursed = (d.cursed ?? []) as unknown[];
  const lostCursed = cursed.filter((c) => CUT_BOOKS[cursedBook(c)]).length;
  d.cursed = cursed.filter((c) => !CUT_BOOKS[cursedBook(c)]) as UnidentifiedBook[];
  if (names.length === 0 && lostCursed === 0) return;
  d.gold += gold;
  d.sp += sp;
  let msg = tr('ゆみと ピンチの書は この世界から なくなったよ。', 'Bows and crisis tomes have been removed from the game.');
  if (names.length) {
    msg += tr(
      `${names.join('・')}のお金 ${gold} G${sp > 0 ? ` と SP ${sp}` : ''} が もどってきた。`,
      ` Refunded ${gold} G${sp > 0 ? ` and ${sp} SP` : ''} for ${names.join(', ')}.`,
    );
  }
  if (lostCursed) msg += tr(`なぞの本のうち ${lostCursed} さつは 消えてしまった。`, ` ${lostCursed} Mystery Book(s) vanished.`);
  d.notice = (d.notice ? d.notice + ' ' : '') + msg;
}

/** 旧版（ver 1）の本の値段。道具屋で買った本は代金を返す */
const V1_SHOP_PRICE: Record<string, number> = { healer: 250, sword: 350, guard: 600 };

/**
 * 旧版のセーブを新しいスキルブックの仕組みへ移す。
 * 本はすべて新しい仕組みのものに入れ替わるので、本のレベル上げに使ったSPと、道具屋で本を買った代金を返す。
 */
function migrateV1(d: SaveData, raw: Partial<SaveData>) {
  const oldBooks = raw.books ?? [];
  const oldLv = raw.bookLv ?? {};
  let sp = 0;
  let gold = 0;
  for (const id of oldBooks) {
    for (let lv = 1; lv < (oldLv[id] ?? 1); lv++) sp += lvUpCost(lv);
    gold += V1_SHOP_PRICE[id] ?? 0;
  }
  // 装備と鍛えた段階はそのまま引き継ぐ（鎧は新しい「防御力」で計算される）
  d.ver = SAVE_VER;
  d.books = [START_BOOK];
  d.carried = [START_BOOK];
  d.bookLv = { [START_BOOK]: 1 };
  d.learned = ['smash'];
  d.hotbar = ['smash', ...Array(HOTBAR_SIZE - 1).fill(null)];
  d.sp += sp;
  d.gold += gold;
  d.notice = tr(
    `スキルブックが「のうりょく・わざ」の 2しゅるいに なった！ 『けんの書・初級』を うけとり、SP ${sp} と ${gold} G が もどってきた。`,
    `Skillbooks now come in Stat & Skill types! Received Tome of the Sword: Novice and refunded ${sp} SP and ${gold} G.`,
  );
}

export function hasSave(): boolean {
  return loadGame() !== null;
}

/** ゲームクリア済み（終章 epilogue 到達済み）かを返す */
export function isGameCleared(save: SaveData | null = loadGame()): boolean {
  if (save?.seen.includes('epilogue')) return true;
  try {
    return localStorage.getItem(CLEAR_KEY) === '1';
  } catch {
    return false;
  }
}

/** ゲームクリア済みを記録する（タイトル画面のクレジット解禁用） */
export function markGameCleared(): void {
  try {
    localStorage.setItem(CLEAR_KEY, '1');
  } catch {
    // ignore
  }
}
