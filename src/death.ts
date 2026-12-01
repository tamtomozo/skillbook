/** 敵の死亡モーション。倒れた瞬間の姿を1枚の画像に写し取り、敵の種類ごとの動きで描く */
import { drawEnemy, ellipsePath, groundShadow, hoverOf, snapshot } from './art';
import { Enemy } from './entities';

type C = CanvasRenderingContext2D;

/** 倒れた敵 */
export interface Corpse {
  /** 倒れた瞬間の敵の写し（当たり判定も動きもない） */
  e: Enemy;
  /** 倒れてからの時間（秒） */
  t: number;
  /** 倒れる向き（攻撃された方と反対） */
  dir: 1 | -1;
  /** 吹き飛ぶ速さ */
  vx: number;
  vy: number;
  /** 倒れた瞬間の時刻（宙に浮く敵の高さに使う） */
  time0: number;
  seed: number;
  body?: HTMLCanvasElement;
  white?: HTMLCanvasElement;
}

/** 崩れはじめるまでの時間（白く光る。ボスは震えながら長く光る） */
const PRE = 0.08;
const PRE_BOSS = 0.8;
/** 種類ごとの動きの長さ（秒） */
const DUR: Record<string, number> = { slime: 0.65, bat: 0.85, goblin: 0.95, skeleton: 1.05, ghost: 0.95, golem: 1.4, cultist: 0.95, cultmage: 0.95 };
/** 教団の幹部：ひざをつくまでと、消えるまで */
const KNEEL = 0.6;
const KNEEL_FADE = 0.9;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** 0〜1 の決まった乱数（同じ破片はいつも同じ値） */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

export function makeCorpse(e: Enemy, fromX: number, time: number): Corpse {
  const copy: Enemy = Object.assign(Object.create(Enemy.prototype), e);
  copy.alive = false;
  copy.atk = 'none';
  copy.aggro = false;
  copy.emote = null;
  copy.flash = 0;
  // ひるんだ姿（歩きの動きを止める）
  copy.stun = 1;
  copy.wx = copy.wy = 0;
  // 仮の大きな吹き飛びで壁ぎわまで滑らないよう、少し弱める
  return { e: copy, t: 0, dir: e.x < fromX ? -1 : 1, vx: e.kbx * 0.7, vy: e.kby * 0.7, time0: time, seed: e.seed };
}

/** 崩れはじめるまでの時間 */
export const corpsePre = (c: Corpse) => (c.e.def.boss ? PRE_BOSS : PRE);

/** 消えるまでの時間 */
export function corpseDur(c: Corpse): number {
  const d = c.e.def;
  if (d.look) return corpsePre(c) + KNEEL + KNEEL_FADE;
  return corpsePre(c) + (DUR[d.id] ?? 0.9) * (d.boss ? 1.25 : 1);
}

/** 倒したあとの会話や画面を始めてよい時間。教団の幹部は、ひざをついたまま話す */
export const corpseReady = (c: Corpse) => (c.e.def.look ? corpsePre(c) + KNEEL + 0.25 : corpseDur(c));

/** 写し取る範囲（足もとが原点） */
function frame(e: Enemy) {
  const s = e.def.scale ?? 1;
  return { hw: 44 * s, top: e.def.height + 26 * s, bot: 12 * s };
}

function prepare(ctx: C, c: Corpse) {
  if (c.body) return;
  const m = ctx.getTransform();
  const k = Math.hypot(m.a, m.b);
  const { hw, top, bot } = frame(c.e);
  const at: Enemy = Object.assign(Object.create(Enemy.prototype), c.e, { x: 0, y: -c.e.h / 2 });
  const draw = (g: C) => drawEnemy(g, at, c.time0);
  c.body = snapshot(-hw, -top, hw * 2, top + bot, k, draw);
  c.white = snapshot(-hw, -top, hw * 2, top + bot, k, draw, '#ffffff');
}

/** 立ちのぼる光の粒 */
function motes(ctx: C, c: Corpse, k: number, w: number, h: number, color: string) {
  if (k <= 0 || k >= 1) return;
  ctx.fillStyle = color;
  for (let i = 0; i < 16; i++) {
    const d = hash(c.seed + i) * 0.45;
    const f = clamp((k - d) / 0.55);
    if (f <= 0 || f >= 1) continue;
    ctx.globalAlpha = Math.sin(f * Math.PI) * 0.9;
    const x = (hash(c.seed + i * 3.1) - 0.5) * 2 * w + Math.sin(f * 5 + i) * 2;
    const y = -hash(c.seed + i * 5.7) * h - f * 26;
    const s = 1.4 + hash(c.seed + i * 9.3) * 1.4;
    ctx.fillRect(x - s / 2, y - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
}

/** 体をばらばらの破片にして、下へ崩す（tau: 崩れはじめてからの秒数） */
function shatter(ctx: C, c: Corpse, tau: number, alpha: number, nx: number, ny: number, rock: boolean) {
  const { hw, top, bot } = frame(c.e);
  const s = c.e.def.scale ?? 1;
  const cw = (hw * 2) / nx;
  const ch = (top + bot) / ny;
  // 格子の交点をずらして、ふぞろいな破片にする
  const px = (i: number, j: number) => -hw + i * cw + (i > 0 && i < nx ? (hash(c.seed + i * 13 + j * 37) - 0.5) * cw * 0.7 : 0);
  const py = (i: number, j: number) => -top + j * ch + (j > 0 && j < ny ? (hash(c.seed + i * 29 + j * 17) - 0.5) * ch * 0.7 : 0);
  const g = 620 * Math.sqrt(s);
  ctx.globalAlpha = alpha;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const n = c.seed + i * 7.3 + j * 3.7;
      const cx = -hw + (i + 0.5) * cw;
      const cy = -top + (j + 0.5) * ch;
      // 骨は足もとから順に、岩はまちまちに崩れる
      const delay = rock ? hash(n) * 0.3 : ((ny - 1 - j) / ny) * 0.16 + hash(n) * 0.05;
      const f = Math.max(0, tau - delay);
      const ground = (hash(n + 1) * 9 - 5) * s - ch * 0.15;
      const fall = Math.max(0, ground - cy);
      const tf = Math.sqrt((2 * fall) / g);
      let y = cy + Math.min(fall, 0.5 * g * f * f);
      // 地面で一度はねる
      const tb = f - tf;
      if (tb > 0 && tb < 0.22) y -= Math.sin((tb / 0.22) * Math.PI) * Math.min(rock ? 4 : 8, fall * 0.22) * Math.sqrt(s);
      const air = Math.min(f, tf + 0.22);
      const x = cx + ((hash(n + 2) - 0.5) * (rock ? 34 : 60) + c.dir * (rock ? 6 : 20) + cx * 0.4) * air * Math.sqrt(s);
      const rot = (hash(n + 3) - 0.5) * (rock ? 4 : 11) * air;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.translate(-cx, -cy);
      ctx.beginPath();
      ctx.moveTo(px(i, j), py(i, j));
      ctx.lineTo(px(i + 1, j), py(i + 1, j));
      ctx.lineTo(px(i + 1, j + 1), py(i + 1, j + 1));
      ctx.lineTo(px(i, j + 1), py(i, j + 1));
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(c.body!, -hw, -top, hw * 2, top + bot);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

/** 崩れ落ちた岩の土ぼこり */
function dust(ctx: C, c: Corpse, k: number) {
  if (k <= 0 || k >= 1) return;
  const s = c.e.def.scale ?? 1;
  for (let i = 0; i < 9; i++) {
    const a = hash(c.seed + i * 2.3) * Math.PI * 2;
    const r = (10 + 26 * Math.sqrt(k)) * s;
    ctx.fillStyle = `rgba(170,160,145,${0.4 * (1 - k)})`;
    ellipsePath(ctx, Math.cos(a) * r, Math.sin(a) * r * 0.4 - 4 * s - k * 8, (5 + k * 9) * s, (4 + k * 6) * s);
    ctx.fill();
  }
}

export function drawCorpse(ctx: C, c: Corpse, time: number) {
  prepare(ctx, c);
  const e = c.e;
  const s = e.def.scale ?? 1;
  const { hw, top, bot } = frame(e);
  const pre = corpsePre(c);
  const tau = c.t - pre;
  const total = corpseDur(c) - pre;
  const k = clamp(tau / total);
  const blit = (img = c.body!) => ctx.drawImage(img, -hw, -top, hw * 2, top + bot);

  ctx.save();
  ctx.translate(e.x, e.y + e.h / 2);

  // 崩れる前：白く光る。ボスは震えながら、だんだん激しく明滅する
  if (tau < 0) {
    const p = clamp(c.t / pre);
    groundShadow(ctx, 0, 0, e.w * 0.6, e.w * 0.22);
    if (e.def.boss) ctx.translate(Math.sin(time * 75) * (0.6 + p * 1.8), 0);
    blit();
    ctx.globalAlpha = e.def.boss ? (0.2 + 0.7 * p) * (0.5 + 0.5 * Math.sin(time * (18 + 14 * p))) : 0.85 * (1 - p * 0.6);
    blit(c.white);
    ctx.restore();
    return;
  }

  groundShadow(ctx, 0, 0, e.w * 0.6, e.w * 0.22, 0.32 * (1 - k));

  if (e.def.look) {
    // 教団の幹部：ひざをつき（話しているあいだはそのまま）、光になって消える
    const m = 1 - (1 - clamp(tau / KNEEL)) ** 3;
    const f = clamp((tau - KNEEL - 0.3) / (KNEEL_FADE - 0.3));
    ctx.save();
    ctx.beginPath();
    ctx.rect(-hw, -top, hw * 2, top + 2 * s);
    ctx.clip();
    ctx.globalAlpha = 1 - f;
    ctx.translate(c.dir * 1.5 * s * m, 9 * s * m - f * 6);
    ctx.rotate(c.dir * 0.06 * m);
    blit();
    ctx.restore();
    motes(ctx, c, f, 11 * s, 28 * s, '#e0c8ff');
    ctx.restore();
    return;
  }

  switch (e.def.id) {
    case 'slime': {
      // ぷるんと伸び上がってから、水たまりのようにつぶれて消える
      ctx.save();
      if (k < 0.25) {
        const q = Math.sin((k / 0.25) * Math.PI);
        ctx.scale(1 - 0.18 * q, 1 + 0.28 * q);
      } else {
        const m = 1 - (1 - clamp((k - 0.25) / 0.5)) ** 3;
        ctx.scale(1 + 0.75 * m, 1 - 0.86 * m);
      }
      ctx.globalAlpha = 1 - clamp((k - 0.6) / 0.4);
      blit();
      ctx.restore();
      break;
    }
    case 'bat': {
      // きりもみしながら落ち、地面で一度はねる
      const cy = -(hoverOf(e, c.time0) + 6) * s;
      const f = clamp(k / 0.45);
      const hop = k > 0.45 && k < 0.65 ? Math.sin(((k - 0.45) / 0.2) * Math.PI) * 5 * s : 0;
      ctx.save();
      ctx.globalAlpha = 1 - clamp((k - 0.75) / 0.25);
      ctx.translate(c.dir * 12 * clamp(k / 0.65) * s, cy + (-5 * s - cy) * f * f - hop);
      ctx.rotate(c.dir * Math.PI * 3 * f);
      ctx.translate(0, -cy);
      blit();
      ctx.restore();
      break;
    }
    case 'skeleton':
      // 骨がばらばらになって崩れ落ちる
      shatter(ctx, c, tau, 1 - clamp((k - 0.7) / 0.3), 7, 7, false);
      break;
    case 'golem':
      // 岩のかたまりに割れて崩れ落ち、土ぼこりが上がる
      shatter(ctx, c, tau, 1 - clamp((k - 0.75) / 0.25), 6, 6, true);
      dust(ctx, c, clamp((k - 0.12) / 0.6));
      break;
    case 'ghost': {
      // ゆらゆらと細く伸びながら、天へ昇って消える
      const n = 18;
      const sh = (top + bot) / n;
      const ih = c.body!.height / n;
      ctx.save();
      ctx.globalAlpha = (1 - k) ** 1.2;
      ctx.translate(0, -30 * k * k * s);
      ctx.scale(1 - 0.45 * k, 1 + 0.5 * k);
      for (let i = 0; i < n; i++) {
        const dx = Math.sin(i * 0.6 - time * 9) * 5 * k * s;
        ctx.drawImage(c.body!, 0, i * ih, c.body!.width, ih, -hw + dx, -top + i * sh, hw * 2, sh);
      }
      ctx.restore();
      motes(ctx, c, k, 9 * s, 24 * s, '#c8d8ff');
      break;
    }
    default: {
      // ゴブリン・教団員：のけぞって倒れ、光の粒になって消える
      const f = clamp(k / 0.4);
      const a = f * f - (k > 0.4 && k < 0.56 ? Math.sin(((k - 0.4) / 0.16) * Math.PI) * 0.12 : 0);
      ctx.save();
      ctx.globalAlpha = 1 - clamp((k - 0.68) / 0.32);
      ctx.translate(-c.dir * e.def.height * 0.35 * a, -a * 6 * s - Math.sin(f * Math.PI) * 5 * s);
      ctx.rotate((c.dir * Math.PI * a) / 2);
      blit();
      ctx.restore();
      motes(ctx, c, clamp((k - 0.55) / 0.45), e.def.height * 0.5, 8 * s, e.def.id === 'goblin' ? '#a8e080' : '#c0a0f0');
    }
  }
  ctx.restore();
}
