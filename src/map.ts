import { tr } from './i18n';
import { TILE } from './constants';
import { RNG } from './rng';
import { ENEMIES, enemyDef, type Chest, type ChestContent, type EnemyDef, type Vein } from './entities';
import { bossEnemyDef, type BossDef } from './dungeons';
import { rollOre } from './equipment';

export const T = {
  FLOOR: 0,
  WALL: 1,
  STAIRS_DOWN: 2,
  STAIRS_UP: 3,
  GRASS: 4,
  PATH: 5,
  TREE: 6,
  WATER: 7,
  HOUSE: 8,
  SHOP_DOOR: 9,
  ROCK: 11,
  ENTRANCE: 12,
  FLOWER: 13,
  HOME_DOOR: 14,
  /** 自宅の出口（歩いて乗れる） */
  HOME_EXIT: 15,
  SMITHY_DOOR: 16,
  TEMPLE_DOOR: 17,
  BANK_DOOR: 18,
  GUILD_DOOR: 19,
} as const;

const SOLID = new Set<number>([T.WALL, T.TREE, T.WATER, T.HOUSE, T.SHOP_DOOR, T.ROCK, T.ENTRANCE, T.HOME_DOOR, T.SMITHY_DOOR, T.TEMPLE_DOOR, T.BANK_DOOR, T.GUILD_DOOR]);

export class TileMap {
  tiles: Uint8Array;
  explored: Uint8Array;
  /** 未発動の罠 */
  traps = new Set<number>();
  /** 発動済みの罠 */
  sprung = new Set<number>();
  /** 宝箱などタイル以外の障害物 */
  blockers = new Set<number>();
  /** 探索済みの範囲が広がるたびに増える（描画用の形の作り直しに使う） */
  exploredVer = 0;

  constructor(public w: number, public h: number, fill: number) {
    this.tiles = new Uint8Array(w * h).fill(fill);
    this.explored = new Uint8Array(w * h);
  }

  /** 探索済みにする。新しく開けたら true */
  explore(x: number, y: number): boolean {
    if (!this.inBounds(x, y)) return false;
    const k = y * this.w + x;
    if (this.explored[k]) return false;
    this.explored[k] = 1;
    this.exploredVer++;
    return true;
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  key(x: number, y: number): number {
    return y * this.w + x;
  }

  get(x: number, y: number): number {
    return this.inBounds(x, y) ? this.tiles[y * this.w + x] : T.WALL;
  }

  set(x: number, y: number, t: number): void {
    if (this.inBounds(x, y)) this.tiles[y * this.w + x] = t;
  }

  isExplored(x: number, y: number): boolean {
    return this.inBounds(x, y) && this.explored[y * this.w + x] === 1;
  }

  solidAt(tx: number, ty: number): boolean {
    if (!this.inBounds(tx, ty)) return true;
    return SOLID.has(this.tiles[ty * this.w + tx]) || this.blockers.has(ty * this.w + tx);
  }

  /** 中心(x,y)・幅w・高さhの矩形が壁に重なるか */
  boxHits(x: number, y: number, w: number, h: number): boolean {
    const x0 = Math.floor((x - w / 2) / TILE);
    const x1 = Math.floor((x + w / 2) / TILE);
    const y0 = Math.floor((y - h / 2) / TILE);
    const y1 = Math.floor((y + h / 2) / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (this.solidAt(tx, ty)) return true;
      }
    }
    return false;
  }

  hash(x: number, y: number): number {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }
}

export interface Label {
  kind: Building['kind'];
  x: number;
  y: number;
  text: string;
}

/** 町の建物（タイル単位）。見た目は1つの絵としてまとめて描く */
export interface Building {
  kind: 'shop' | 'ruin' | 'home' | 'smithy' | 'temple' | 'bank' | 'guild';
  x: number;
  y: number;
  w: number;
  h: number;
  doorX: number;
}

const center = (tx: number, ty: number) => ({ x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE });

// ---------------------------------------------------------------- 町

export function buildTown() {
  const W = 36;
  const H = 24;
  const m = new TileMap(W, H, T.GRASS);
  m.explored.fill(1);
  const rect = (x: number, y: number, w: number, h: number, t: number) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) m.set(i, j, t);
  };

  // 森の外周
  rect(0, 0, W, 1, T.TREE);
  rect(0, H - 1, W, 1, T.TREE);
  rect(0, 0, 1, H, T.TREE);
  rect(W - 1, 0, 1, H, T.TREE);

  // 道
  rect(11, 5, 1, 4, T.PATH);
  rect(18, 5, 1, 3, T.PATH);
  rect(11, 8, 8, 1, T.PATH);
  rect(13, 8, 1, 11, T.PATH);
  rect(5, 14, 8, 1, T.PATH);
  rect(13, 18, 6, 1, T.PATH);
  rect(18, 17, 1, 2, T.PATH);
  rect(19, 18, 9, 1, T.PATH);
  rect(4, 5, 1, 3, T.PATH);
  rect(4, 8, 7, 1, T.PATH);
  // わが家への道（銀行の前の道から南へ下り、わが家の正面へ回りこむ）
  rect(10, 15, 1, 5, T.PATH);
  rect(5, 20, 6, 1, T.PATH);

  // わが家
  rect(3, 17, 6, 3, T.HOUSE);
  m.set(5, 19, T.HOME_DOOR);
  // 道具屋
  rect(9, 2, 6, 3, T.HOUSE);
  m.set(11, 4, T.SHOP_DOOR);
  // 武器防具屋
  rect(25, 15, 6, 3, T.HOUSE);
  m.set(27, 17, T.SMITHY_DOOR);
  // 神殿（EXPをSPに変える）
  rect(2, 2, 6, 3, T.HOUSE);
  m.set(4, 4, T.TEMPLE_DOOR);
  // 銀行（お金を預ける）
  rect(3, 11, 6, 3, T.HOUSE);
  m.set(5, 13, T.BANK_DOOR);
  // ハンターギルド（ランクの認定・ダンジョンへの出発・昇格試験）
  rect(16, 2, 6, 3, T.HOUSE);
  m.set(18, 4, T.GUILD_DOOR);
  // ダンジョン入口 (岩山)
  rect(15, 14, 7, 3, T.ROCK);
  m.set(15, 14, T.GRASS);
  m.set(21, 14, T.GRASS);
  m.set(18, 16, T.ENTRANCE);
  // 池
  // 楕円の中に中心が入るタイルを水にする（見た目は terrain.ts で楕円として描く）
  for (let y = 4; y <= 11; y++) {
    for (let x = 25; x <= 34; x++) {
      if (((x + 0.5 - 29.5) / 3.4) ** 2 + ((y + 0.5 - 8) / 2.5) ** 2 <= 1) m.set(x, y, T.WATER);
    }
  }

  // 街灯（夜になると灯る）。道のわきの草地に立て、通り抜けられないようにする
  const lamps: { tx: number; ty: number }[] = [
    { tx: 12, ty: 7 },
    { tx: 19, ty: 7 },
    { tx: 3, ty: 7 },
    { tx: 14, ty: 11 },
    { tx: 9, ty: 13 },
    { tx: 14, ty: 17 },
    { tx: 11, ty: 19 },
    { tx: 22, ty: 17 },
  ];
  for (const l of lamps) m.blockers.add(m.key(l.tx, l.ty));

  // 木と花を散らす
  const r = new RNG(20261124);
  const open = (x: number, y: number) => {
    const t = m.get(x, y);
    return t === T.GRASS || t === T.TREE || t === T.FLOWER;
  };
  for (let i = 0; i < 70; i++) {
    const x = r.int(2, W - 3);
    const y = r.int(2, H - 3);
    if (m.get(x, y) !== T.GRASS) continue;
    if (Math.abs(x - 13) < 3 && Math.abs(y - 10) < 3) continue;
    if (m.blockers.has(m.key(x, y))) continue;
    let ok = true;
    for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) if (!open(x + dx, y + dy)) ok = false;
    if (!ok) continue;
    m.set(x, y, r.chance(0.4) ? T.TREE : T.FLOWER);
  }

  // 看板の位置は建物の絵（屋根が上へはみ出す）に合わせている
  const labels: Label[] = [
    { kind: 'shop', x: 12 * TILE, y: 2 * TILE - 52, get text() { return tr('道具屋', 'Item Shop'); } },
    { kind: 'guild', x: 19 * TILE, y: 2 * TILE - 52, get text() { return tr('ハンターギルド', 'Hunter Guild'); } },
    { kind: 'ruin', x: 18.5 * TILE, y: 14 * TILE - 46, get text() { return tr('古いいせき', 'Ancient Ruins'); } },
    { kind: 'home', x: 6 * TILE, y: 17 * TILE - 52, get text() { return tr('わが家', 'Home'); } },
    { kind: 'smithy', x: 28 * TILE, y: 15 * TILE - 52, get text() { return tr('ぶき・ぼうぐ屋', 'Smithy'); } },
    { kind: 'temple', x: 5 * TILE, y: 2 * TILE - 52, get text() { return tr('しんでん', 'Temple'); } },
    { kind: 'bank', x: 6 * TILE, y: 11 * TILE - 52, get text() { return tr('銀行', 'Bank'); } },
  ];
  const buildings: Building[] = [
    { kind: 'shop', x: 9, y: 2, w: 6, h: 3, doorX: 11 },
    { kind: 'guild', x: 16, y: 2, w: 6, h: 3, doorX: 18 },
    { kind: 'ruin', x: 15, y: 14, w: 7, h: 3, doorX: 18 },
    { kind: 'home', x: 3, y: 17, w: 6, h: 3, doorX: 5 },
    { kind: 'smithy', x: 25, y: 15, w: 6, h: 3, doorX: 27 },
    { kind: 'temple', x: 2, y: 2, w: 6, h: 3, doorX: 4 },
    { kind: 'bank', x: 3, y: 11, w: 6, h: 3, doorX: 5 },
  ];

  return { map: m, start: center(13, 10), dungeonFront: center(18, 17), homeFront: center(5, 20), guildFront: center(18, 5), labels, buildings, lamps };
}

// ---------------------------------------------------------------- ダンジョン

interface Room {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

export interface Spawn {
  x: number;
  y: number;
  def: EnemyDef;
}

export interface DungeonResult {
  map: TileMap;
  start: { x: number; y: number };
  chests: Chest[];
  veins: Vein[];
  spawns: Spawn[];
  /** 壁ぎわの本棚（飾り。通り抜けられない） */
  shelves: { tx: number; ty: number }[];
}

/** 階の最後の部屋に置くもの。stairs: 下り階段 / treasure: 秘宝の箱 / conquer: 踏破の宝箱と帰り道 / first: 最初の本の宝箱と帰り道（序章の書庫） */
export type FloorGoal = { kind: 'stairs' } | { kind: 'treasure'; boss?: BossDef } | { kind: 'first' } | { kind: 'conquer'; gold: number };

/**
 * floor: その階の危険度（敵・宝箱・鉱石・罠の強さが決まる）。
 * boss: 討伐依頼のボス。ゴールの部屋とは別の、いちばん広い部屋に手下と居座る。
 * foes: 出てくる敵（省略すると危険度で決まる）。shelfCount: 壁ぎわに並べる本棚の数。goal.boss: 秘宝の箱の前に立つ物語のボス
 */
export function generateDungeon(floor: number, eligibleBooks: string[], goal: FloorGoal = { kind: 'stairs' }, boss?: BossDef, foes?: string[], shelfCount = 0): DungeonResult {
  const rng = new RNG((Date.now() ^ Math.imul(floor, 7919)) >>> 0);
  const W = 56;
  const H = 42;
  const m = new TileMap(W, H, T.WALL);

  // 部屋を配置
  const rooms: Room[] = [];
  for (let tries = 0; tries < 400 && rooms.length < 11; tries++) {
    const w = rng.int(6, 12);
    const h = rng.int(5, 9);
    const x = rng.int(2, W - w - 3);
    const y = rng.int(2, H - h - 3);
    if (rooms.some((r) => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y)) continue;
    rooms.push({ x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) });
  }
  for (const r of rooms) {
    for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) m.set(i, j, T.FLOOR);
  }

  // 通路 (幅2)
  const carveH = (x1: number, x2: number, y: number) => {
    for (let x = Math.min(x1, x2); x <= Math.max(x1, x2) + 1; x++) {
      m.set(x, y, T.FLOOR);
      m.set(x, y + 1, T.FLOOR);
    }
  };
  const carveV = (y1: number, y2: number, x: number) => {
    for (let y = Math.min(y1, y2); y <= Math.max(y1, y2) + 1; y++) {
      m.set(x, y, T.FLOOR);
      m.set(x + 1, y, T.FLOOR);
    }
  };
  const connect = (a: Room, b: Room) => {
    if (rng.chance(0.5)) {
      carveH(a.cx, b.cx, a.cy);
      carveV(a.cy, b.cy, b.cx);
    } else {
      carveV(a.cy, b.cy, a.cx);
      carveH(a.cx, b.cx, b.cy);
    }
  };
  for (let i = 1; i < rooms.length; i++) {
    let best = rooms[0];
    let bestD = Infinity;
    for (let j = 0; j < i; j++) {
      const d = Math.abs(rooms[j].cx - rooms[i].cx) + Math.abs(rooms[j].cy - rooms[i].cy);
      if (d < bestD) {
        bestD = d;
        best = rooms[j];
      }
    }
    connect(rooms[i], best);
  }
  for (let k = 0; k < 2; k++) connect(rng.pick(rooms), rng.pick(rooms));

  // 開始地点
  const startRoom = rooms[0];
  m.set(startRoom.cx, startRoom.cy, T.STAIRS_UP);
  const used = new Set<number>([m.key(startRoom.cx, startRoom.cy), m.key(startRoom.cx, startRoom.cy + 1)]);

  // 開始地点からの距離 (BFS) で一番遠い部屋をゴールにする
  const dist = new Int32Array(W * H).fill(-1);
  const queue = [m.key(startRoom.cx, startRoom.cy)];
  dist[queue[0]] = 0;
  for (let qi = 0; qi < queue.length; qi++) {
    const k = queue[qi];
    const x = k % W;
    const y = Math.floor(k / W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (m.solidAt(nx, ny)) continue;
      const nk = m.key(nx, ny);
      if (dist[nk] >= 0) continue;
      dist[nk] = dist[k] + 1;
      queue.push(nk);
    }
  }
  const others = rooms.slice(1);
  const goalRoom = others.reduce((a, b) => (dist[m.key(b.cx, b.cy)] > dist[m.key(a.cx, a.cy)] ? b : a), others[0] ?? startRoom);
  // 討伐依頼のボスの部屋：ゴールの部屋を除いたいちばん広い部屋（なければゴールの部屋）
  const bossRoom = boss
    ? others.filter((r) => r !== goalRoom).reduce<Room | null>((a, b) => (!a || b.w * b.h > a.w * a.h ? b : a), null) ?? goalRoom
    : null;
  // ボスの立つ所（ゴールの部屋なら階段から少し離す）。体が1タイルより大きいので、まわりにも宝箱や鉱脈を置かない
  const bossAt: [number, number] | null = bossRoom
    ? [bossRoom.cx, bossRoom === goalRoom ? Math.max(bossRoom.y + 1, bossRoom.cy - 2) : bossRoom.cy]
    : null;
  if (bossAt) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) used.add(m.key(bossAt[0] + dx, bossAt[1] + dy));

  const chests: Chest[] = [];
  const addChest = (tx: number, ty: number, locked: boolean, content: ChestContent, legendary = false) => {
    chests.push({ tx, ty, opened: false, locked, legendary, content });
    m.blockers.add(m.key(tx, ty));
    used.add(m.key(tx, ty));
  };

  const isFinal = goal.kind === 'treasure';
  if (isFinal) {
    addChest(goalRoom.cx, goalRoom.cy, false, { kind: 'treasure' }, true);
    // 両わきに守りのゴーレムが立つので、ほかの宝箱や鉱脈を置かない
    for (const dx of [-3, -2, -1, 1, 2, 3]) used.add(m.key(goalRoom.cx + dx, goalRoom.cy));
    // 箱の前に立つボスの場所
    for (const dx of [-1, 0, 1]) for (const dy of [1, 2, 3]) used.add(m.key(goalRoom.cx + dx, goalRoom.cy + dy));
  } else if (goal.kind === 'conquer' || goal.kind === 'first') {
    // 踏破の宝箱（序章では最初の本の宝箱）と、そのそばに町へ戻る階段
    if (goal.kind === 'first') addChest(goalRoom.cx, goalRoom.cy, false, { kind: 'first' });
    else addChest(goalRoom.cx, goalRoom.cy, true, { kind: 'conquer', gold: goal.gold, ore: rollOre(floor, rng.next()).id, ores: 3 });
    m.set(goalRoom.cx, goalRoom.cy + 2, T.STAIRS_UP);
    used.add(m.key(goalRoom.cx, goalRoom.cy + 1));
    used.add(m.key(goalRoom.cx, goalRoom.cy + 2));
    used.add(m.key(goalRoom.cx, goalRoom.cy + 3));
  } else {
    m.set(goalRoom.cx, goalRoom.cy, T.STAIRS_DOWN);
    used.add(m.key(goalRoom.cx, goalRoom.cy));
  }

  const randomSpot = (room: Room): [number, number] | null => {
    for (let i = 0; i < 20; i++) {
      const x = rng.int(room.x + 1, room.x + room.w - 2);
      const y = rng.int(room.y + 1, room.y + room.h - 2);
      if (!used.has(m.key(x, y)) && m.get(x, y) === T.FLOOR) return [x, y];
    }
    return null;
  };

  // 宝箱
  const chestCount = 2 + Math.floor(floor / 3);
  const book = eligibleBooks.length > 0 && rng.chance(0.7) ? rng.pick(eligibleBooks) : null;
  const bookIndex = rng.int(0, chestCount - 1);
  for (let i = 0; i < chestCount && others.length > 0; i++) {
    const spot = randomSpot(rng.pick(others));
    if (!spot) continue;
    const locked = rng.chance(0.3);
    const mult = locked ? 2 : 1;
    let content: ChestContent;
    if (book && i === bookIndex) {
      content = { kind: 'book', book };
    } else {
      const roll = rng.next();
      if (roll < 0.42) content = { kind: 'gold', amount: Math.round(rng.int(20, 45) * (1 + floor * 0.3) * mult) };
      else if (roll < 0.62) content = { kind: 'ore', ore: rollOre(floor, rng.next()).id, amount: rng.int(1, 2) * mult };
      else if (roll < 0.82) content = { kind: 'potion', amount: mult };
      else content = { kind: 'ether', amount: mult };
    }
    addChest(spot[0], spot[1], locked, content);
  }

  // 鉱脈：部屋の奥の壁ぎわ（上が壁の床）に埋まっている
  const veins: Vein[] = [];
  const veinCount = 2 + Math.floor(floor / 3);
  for (let i = 0, tries = 0; i < veinCount && tries < 200 && others.length > 0; tries++) {
    const room = rng.pick(others);
    const x = rng.int(room.x, room.x + room.w - 1);
    const y = room.y;
    const k = m.key(x, y);
    if (m.get(x, y) !== T.FLOOR || m.get(x, y - 1) !== T.WALL || used.has(k)) continue;
    if (used.has(m.key(x - 1, y)) || used.has(m.key(x + 1, y))) continue;
    veins.push({ tx: x, ty: y, ore: rollOre(floor, rng.next()).id, hits: 3, mined: false });
    m.blockers.add(k);
    used.add(k);
    i++;
  }

  // 本棚：鉱脈と同じく、部屋の奥の壁ぎわ。となりあって並んでもよい
  const shelves: { tx: number; ty: number }[] = [];
  for (let tries = 0; shelves.length < shelfCount && tries < shelfCount * 20; tries++) {
    const room = rng.pick(rooms);
    const x = rng.int(room.x, room.x + room.w - 1);
    const k = m.key(x, room.y);
    if (m.get(x, room.y) !== T.FLOOR || m.get(x, room.y - 1) !== T.WALL || used.has(k)) continue;
    shelves.push({ tx: x, ty: room.y });
    m.blockers.add(k);
    used.add(k);
  }

  // 罠
  const trapCount = 3 + floor;
  for (let i = 0, tries = 0; i < trapCount && tries < 300; tries++) {
    const x = rng.int(1, W - 2);
    const y = rng.int(1, H - 2);
    if (m.get(x, y) !== T.FLOOR || used.has(m.key(x, y))) continue;
    if (Math.abs(x - startRoom.cx) < 5 && Math.abs(y - startRoom.cy) < 5) continue;
    m.traps.add(m.key(x, y));
    i++;
  }

  // 敵
  const spawns: Spawn[] = [];
  /** 敵を部屋のタイルに置く。体が壁ぎわではみ出すなら部屋の中へ寄せ、宝箱や鉱脈に埋まるなら置かない */
  const place = (def: EnemyDef, room: Room, [tx, ty]: readonly [number, number]): boolean => {
    const c = center(tx, ty);
    const inside = (v: number, t0: number, n: number, size: number) => Math.max(t0 * TILE + size / 2 + 1, Math.min((t0 + n) * TILE - size / 2 - 1, v));
    const x = inside(c.x, room.x, room.w, def.w);
    const y = inside(c.y, room.y, room.h, def.h);
    if (m.boxHits(x, y, def.w, def.h)) return false;
    spawns.push({ x, y, def });
    used.add(m.key(tx, ty));
    return true;
  };
  /** 敵を部屋の空いた所に置く。大きい敵は、体が収まる所が見つかるまで何度か探す */
  const placeRandom = (def: EnemyDef, room: Room) => {
    for (let i = 0; i < 8; i++) {
      const spot = randomSpot(room);
      if (!spot || place(def, room, spot)) return;
    }
  };
  if (boss && bossRoom && bossAt) {
    // ボスは部屋のまんなか、手下はそのまわり（同じ部屋にふつうの敵は出ない）
    const [bx, by] = bossAt;
    place(bossEnemyDef(boss), bossRoom, bossAt);
    boss.minions.forEach((id, i) => {
      const dx = (i % 2 ? 1 : -1) * (2 + Math.floor(i / 2));
      const dy = i % 2 ? 1 : -1;
      const x = Math.max(bossRoom.x, Math.min(bossRoom.x + bossRoom.w - 1, bx + dx));
      const y = Math.max(bossRoom.y, Math.min(bossRoom.y + bossRoom.h - 1, by + dy));
      const def = enemyDef(id);
      const free = !used.has(m.key(x, y)) && m.get(x, y) === T.FLOOR;
      if (!free || !place(def, bossRoom, [x, y])) placeRandom(def, bossRoom);
    });
  }
  const pool = foes ? foes.map(enemyDef) : ENEMIES.filter((e) => e.minFloor <= floor && e.maxFloor >= floor);
  for (const room of others) {
    if (room === bossRoom) continue;
    // 最初の本の部屋は、宝箱を開けるまで静かにしておく
    if (goal.kind === 'first' && room === goalRoom) continue;
    // 物語のボスの部屋には、手下のほかは出ない
    if (goal.kind === 'treasure' && goal.boss && room === goalRoom) continue;
    const n = rng.int(1, Math.min(5, 2 + Math.floor(floor / 2)));
    for (let i = 0; i < n; i++) placeRandom(rng.pick(pool), room);
  }
  if (goal.kind === 'treasure' && goal.boss) {
    place(bossEnemyDef(goal.boss), goalRoom, [goalRoom.cx, Math.min(goalRoom.y + goalRoom.h - 1, goalRoom.cy + 2)]);
    goal.boss.minions.forEach((id, i) => place(enemyDef(id), goalRoom, [goalRoom.cx + (i % 2 ? 2 : -2), goalRoom.cy]));
  } else if (isFinal) {
    for (const dx of [-2, 2]) place(enemyDef('golem'), goalRoom, [goalRoom.cx + dx, goalRoom.cy]);
  }

  return { map: m, start: center(startRoom.cx, startRoom.cy + 1), chests, veins, spawns, shelves };
}

/**
 * 昇格試験のボスの間。奥にボスと手下、手前に町へ戻る階段がある。
 * （ボスと手下の強さは Enemy を作るときに危険度で決まる）
 */
export function generateArena(boss: BossDef, shelved = false): DungeonResult {
  const W = 26;
  const H = 20;
  const m = new TileMap(W, H, T.WALL);
  const x0 = 3;
  const y0 = 3;
  const x1 = W - 4;
  const y1 = H - 3;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.set(x, y, T.FLOOR);
  // 身を隠せる柱
  for (const [x, y] of [
    [7, 7],
    [18, 7],
    [7, 12],
    [18, 12],
  ]) {
    m.set(x, y, T.WALL);
    m.set(x + 1, y, T.WALL);
  }
  const cx = Math.floor(W / 2);
  m.set(cx, y1 - 1, T.STAIRS_UP);
  m.explored.fill(1);
  const spawns: Spawn[] = [{ ...center(cx, y0 + 2), def: bossEnemyDef(boss) }];
  boss.minions.forEach((id, i) => {
    const dx = (i % 2 ? 1 : -1) * (3 + Math.floor(i / 2) * 2);
    spawns.push({ ...center(cx + dx, y0 + 3 + (i % 2)), def: enemyDef(id) });
  });
  // 奥の壁いっぱいの本棚（物語のボスの間）
  const shelves: { tx: number; ty: number }[] = [];
  if (shelved) {
    for (let x = x0; x <= x1; x++) {
      if (Math.abs(x - cx) < 2) continue;
      shelves.push({ tx: x, ty: y0 });
      m.blockers.add(m.key(x, y0));
    }
  }
  return { map: m, start: center(cx, y1 - 2), chests: [], veins: [], spawns, shelves };
}

// ---------------------------------------------------------------- わが家（室内）

/** 室内の家具（タイル単位）。shelf・bed・box は調べられる */
export interface Furniture {
  kind: 'shelf' | 'bed' | 'table' | 'plant' | 'box';
  x: number;
  y: number;
  w: number;
  h: number;
}

export function buildHome() {
  const W = 14;
  const H = 10;
  const m = new TileMap(W, H, T.FLOOR);
  m.explored.fill(1);
  for (let x = 0; x < W; x++) {
    m.set(x, 0, T.WALL);
    m.set(x, 1, T.WALL);
    m.set(x, H - 1, T.WALL);
  }
  for (let y = 0; y < H; y++) {
    m.set(0, y, T.WALL);
    m.set(W - 1, y, T.WALL);
  }
  m.set(7, H - 1, T.HOME_EXIT);
  const furniture: Furniture[] = [
    { kind: 'shelf', x: 2, y: 2, w: 4, h: 1 },
    { kind: 'bed', x: 10, y: 2, w: 2, h: 2 },
    { kind: 'table', x: 6, y: 5, w: 2, h: 1 },
    { kind: 'plant', x: 12, y: 2, w: 1, h: 1 },
    { kind: 'box', x: 1, y: 5, w: 2, h: 1 },
  ];
  for (const f of furniture) {
    for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) m.blockers.add(m.key(x, y));
  }
  return { map: m, start: center(8, 7), door: center(7, H - 2), furniture };
}
