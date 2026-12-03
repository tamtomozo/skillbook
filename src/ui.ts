import type { BountyResult, Game } from './game';
import type { Input } from './input';
import { MAX_HP, MAX_MP } from './constants';
import { ARCHIVE_ID, DUNGEONS, FIELD_DUNGEONS, RANKS, RANK_B, RUINS, bossEnemyDef, bountyReward, dungeonById, rankDef, ruinBossById, trialFor, type DungeonDef } from './dungeons';
import { BOOKS, BOOK_KIND_NAME, SCHOOL_NAME, SCHOOL_WEAPON, SKILLS, STANCES, STATS, stanceText, STAT_ICON, STAT_NAME, TIER_NAME, bookById, bookMaxLv, bookSummary, bookTag, luckText, lvUpCost, appraiseHint, appraisePrice, sellPrice, UNIDENTIFIED_COLOR, UNIDENTIFIED_NAME, spSpent, type BookKind, type School, type Stat } from './skills';
import { BANK_INTEREST_CAP, BANK_RATE, HOTBAR_SIZE, MAX_CARRY, bankInterest, hasSave, loadGame, spCost } from './state';
import { PHASE_ICON, PHASE_NAME, clockText, dayOf, offText, phaseOf, type SaleTarget } from './daytime';
import type { BookDef } from './skills';
import { Enemy, enemyDef } from './entities';
import { drawBook, drawEnemy, drawHunter, drawShiori } from './art';
import { FRAGMENTS, GAME_TITLE, HEARTS, SPEAKERS, canRead, codexCount, inPrologue, sealedBook, shioriSilent, townLine, type SceneDef, type SpeakerDef } from './story';
import type { TutorialDef } from './tutorial';
import { REQUESTS, REQUEST_NPC_NAME, openRequest, requestNeeds, requestReady, type RequestNpc } from './requests';
import { playBountyFanfare } from './sound';
import { playSe } from './se';
import { brLines, breakLines, glue } from './lines';
import { ARMORS, ARMOR_EFFECT_TEXT, MATS, MAX_PLUS, ORES, WEAPONS, WEAPON_EFFECT_TEXT, WEAPON_TYPE_ICON, WEAPON_TYPE_NAME, armorById, armorDef, damageRate, eqName, eqSellPrice, forgeCost, forgeOre, matById, matOfEnemy, oreById, weaponById, weaponStat, weaponStatText, type ArmorDef, type Recipe, type WeaponDef, type WeaponType } from './equipment';

type SmithyTab = 'shop' | 'forge' | 'craft' | 'sell';

/** ボックスのタブ（装備の持ち替え／鉱石と魔物の素材） */
type BoxTab = 'equip' | 'mats';

type ShopTab = 'buy' | 'sell' | 'appraise';
/** 道具屋のてんしゅのせりふ（タブごと） */
const SHOP_TALK: Record<ShopTab, string> = {
  buy: 'てんしゅ「いらっしゃい！ わざの本も のうりょくの本も そろってるぜ。」',
  sell: 'てんしゅ「本を 売るのかい？ おなじ本が あまってたら 買いいとるぜ。」',
  appraise: 'てんしゅ「なぞの本かい？ 見せてみな。強い本ほど しらべるお金は 高くなるぜ。」',
};
/** スキルブックと装備をまとめたウィンドウのタブ */
export type MenuTab = 'book' | 'codex' | 'equip' | 'items';
/** タブの並び（Tab キーで順に切り替える）と、それぞれを開くキー */
const MENU_TABS: MenuTab[] = ['book', 'codex', 'equip', 'items'];
const MENU_KEY: Record<MenuTab, { code: string; label: string }> = {
  book: { code: 'KeyK', label: 'K' },
  codex: { code: 'KeyB', label: 'B' },
  equip: { code: 'KeyC', label: 'C' },
  items: { code: 'KeyI', label: 'I' },
};
/** 押されたキーで開くタブ（なければ null） */
export function menuTabKey(inp: Input): MenuTab | null {
  return MENU_TABS.find((t) => inp.pressed(MENU_KEY[t].code)) ?? null;
}
type ModalKind = 'title' | 'credits' | 'menu' | 'shop' | 'entrance' | 'help' | 'death' | 'clear' | 'shelf' | 'box' | 'smithy' | 'temple' | 'bank' | 'guild' | 'promo' | 'bounty' | 'congrats' | 'talk' | 'tutorial';
/** 外側のクリックでは閉じない画面（選ばないと進めない画面と、うっかり閉じたくない知らせ） */
const KEEP_ON_OUTSIDE: ModalKind[] = ['title', 'credits', 'death', 'promo', 'clear', 'bounty', 'congrats', 'talk', 'tutorial'];

const STAR_FIELD = Array.from({ length: 56 }, (_, idx) => ({
  x: ((idx * 173 + 29) % 997) / 997,
  y: ((idx * 311 + 53) % 613) / 950,
  r: idx % 5 === 0 ? 2 : 1.3,
  phase: idx * 0.9,
}));

const LIGHT_MOTES = Array.from({ length: 18 }, (_, idx) => ({
  x: ((idx * 137 + 41) % 887) / 887,
  speed: 0.04 + (idx % 4) * 0.015,
  phase: idx * 0.7,
}));

const FLOAT_BOOK_COLORS = ['#e05050', '#50a0ff', '#60c878', '#ffd84a', '#b878ff', '#ff9848'];

function drawBlankGrimoire(c: CanvasRenderingContext2D, cx: number, cy: number, t: number) {
  const bob = Math.sin(t * 2.1) * 3;
  c.save();
  c.translate(cx, cy + bob);
  const aura = c.createRadialGradient(0, 0, 2, 0, 0, 44);
  aura.addColorStop(0, 'rgba(255, 244, 196, 0.55)');
  aura.addColorStop(0.55, 'rgba(143, 216, 255, 0.22)');
  aura.addColorStop(1, 'rgba(143, 216, 255, 0)');
  c.fillStyle = aura;
  c.beginPath();
  c.arc(0, 0, 44, 0, Math.PI * 2);
  c.fill();
  // 金の表紙と開いた白いページ
  c.fillStyle = '#c89a3a';
  c.beginPath();
  c.roundRect(-22, -13, 44, 26, 3);
  c.fill();
  c.fillStyle = '#faf6ee';
  c.fillRect(-19, -11, 18, 22);
  c.fillRect(1, -11, 18, 22);
  c.fillStyle = '#d8cbb8';
  c.fillRect(-1, -11, 2, 22);
  // かすかな光の粒子
  for (let i = 0; i < 4; i++) {
    const py = -14 - ((t * 18 + i * 9) % 26);
    const px = Math.sin(t * 2 + i * 1.7) * 14;
    c.fillStyle = `rgba(255, 240, 170, ${1 - (-py - 14) / 26})`;
    c.fillRect(px - 1, py - 1, 2.5, 2.5);
  }
  c.restore();
}

function drawNightBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, withBooks = true) {
  // 夜明け前の空のグラデーション
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0a0718');
  sky.addColorStop(0.5, '#191334');
  sky.addColorStop(0.82, '#2d1e42');
  sky.addColorStop(1, '#432846');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // きらめく星
  for (const s of STAR_FIELD) {
    const a = 0.28 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.2 + s.phase));
    ctx.fillStyle = `rgba(255, 248, 220, ${a.toFixed(2)})`;
    ctx.fillRect(Math.floor(s.x * w), Math.floor(s.y * h), s.r, s.r);
  }

  // 月と淡い光輪
  const mx = w * 0.82;
  const my = h * 0.19;
  const moonGlow = ctx.createRadialGradient(mx, my, 10, mx, my, 120);
  moonGlow.addColorStop(0, 'rgba(255, 236, 176, 0.35)');
  moonGlow.addColorStop(1, 'rgba(255, 236, 176, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(mx, my, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff0c4';
  ctx.beginPath();
  ctx.arc(mx, my, 22, 0, Math.PI * 2);
  ctx.fill();

  // 遠くの丘と、はじまりの町のシルエット
  const groundY = h * 0.79;
  ctx.fillStyle = '#151026';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, groundY - 12);
  ctx.quadraticCurveTo(w * 0.25, groundY - 48, w * 0.52, groundY - 14);
  ctx.quadraticCurveTo(w * 0.78, groundY + 14, w, groundY - 26);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // 町の家並みシルエット（左右のすみに小さく灯り）
  const huts = [
    [w * 0.08, groundY - 22, 46, 26],
    [w * 0.14, groundY - 30, 38, 34],
    [w * 0.78, groundY - 26, 42, 30],
    [w * 0.85, groundY - 36, 52, 40],
  ];
  for (const [hx, hy, hw, hh] of huts) {
    ctx.fillStyle = '#1b142d';
    ctx.fillRect(hx, hy, hw, hh);
    ctx.beginPath();
    ctx.moveTo(hx - 4, hy);
    ctx.lineTo(hx + hw / 2, hy - 14);
    ctx.lineTo(hx + hw + 4, hy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 210, 110, 0.75)';
    ctx.fillRect(hx + hw * 0.28, hy + 8, 6, 7);
    if (hw > 40) ctx.fillRect(hx + hw * 0.62, hy + 8, 6, 7);
  }

  // 手前の草地
  const grass = ctx.createLinearGradient(0, groundY, 0, h);
  grass.addColorStop(0, '#1e2c26');
  grass.addColorStop(1, '#0e1318');
  ctx.fillStyle = grass;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, groundY + 14);
  ctx.quadraticCurveTo(w * 0.5, groundY - 18, w, groundY + 16);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  if (withBooks) {
    FLOAT_BOOK_COLORS.forEach((col, idx) => {
      const left = idx % 2 === 0;
      const bx = left ? w * (0.1 + idx * 0.055) : w * (0.9 - (idx - 1) * 0.055);
      const by = h * (0.28 + (idx % 3) * 0.16) + Math.sin(t * 1.4 + idx * 1.3) * 9;
      drawBook(ctx, bx, by, col, 24);
    });
  }

  // 舞い上がる光の粒
  for (const m of LIGHT_MOTES) {
    const prog = (t * m.speed + m.phase) % 1;
    const px = m.x * w + Math.sin(t * 1.5 + m.phase) * 14;
    const py = h * (0.92 - prog * 0.78);
    const alpha = Math.sin(prog * Math.PI) * 0.65;
    ctx.fillStyle = `rgba(255, 232, 160, ${alpha.toFixed(2)})`;
    ctx.fillRect(px, py, 2.5, 2.5);
  }
}
/** 討伐完了の演出の時間（ミリ秒）：印が押される・報酬のゴールドを数え始める・数え終わる・終わり（style.css の .bounty-done と合わせる） */
const BOUNTY_FX = { stamp: 750, gold: 1350, goldEnd: 2150, end: 2700 };
/** 昇格のお祝いの時間（ミリ秒）：紋章が現れる・終わり（style.css の .congrats と合わせる） */
const CONGRATS_FX = { badge: 750, end: 2000 };

const CONTROLS = `
<table class="ctrl">
  <tr><td>WASD / 矢印</td><td>あるく</td></tr>
  <tr><td>Shift ＋ あるく</td><td>向きを変えずに あるく</td></tr>
  <tr><td>Space / J</td><td>こうげき（おしっぱなしで れんぞく）</td></tr>
  <tr><td>1 〜 5 / クリック</td><td>わざを つかう</td></tr>
  <tr><td>E / Enter</td><td>しらべる・宝箱・かいだん・おみせ</td></tr>
  <tr><td>K / B / C / I</td><td>本 / ずかん / そうび / アイテム</td></tr>
  <tr><td>T / クリック</td><td>シオリに そうだんする</td></tr>
  <tr><td>Tab</td><td>メニューを開く・きりかえ</td></tr>
  <tr><td>X</td><td>すわる（HPが 少しずつ かいふく）</td></tr>
  <tr><td>Q / R / クリック</td><td>かいふく薬 / エーテル</td></tr>
  <tr><td>Esc</td><td>あそび方・とじる</td></tr>
  <tr><td>外をクリック</td><td>がめんを とじる</td></tr>
</table>`;

export class UI {
  private hpFill: HTMLElement;
  private hpText: HTMLElement;
  private mpFill: HTMLElement;
  private mpText: HTMLElement;
  private locEl: HTMLElement;
  private rankEl: HTMLElement;
  private expEl: HTMLElement;
  private spEl: HTMLElement;
  private goldEl: HTMLElement;
  private slots: { root: HTMLElement; icon: HTMLElement; cost: HTMLElement; cd: HTMLElement }[] = [];
  private potionEl: HTMLElement;
  private etherEl: HTMLElement;
  private logEl: HTMLElement;
  private modal: HTMLElement;

  private kind: ModalKind | null = null;
  private closable = true;
  private onAct: ((act: string, arg: string) => void) | null = null;
  private bookSel = '';
  /** スキルブック・装備ウィンドウでいま開いているタブ */
  private menuTab: MenuTab = 'book';
  /** ボックスで選んでいる装備（"weapon:steel" など） */
  private boxSel = '';
  private boxTab: BoxTab = 'equip';
  /** ボックスで選んでいる鉱石・素材（"ore:iron" など） */
  private boxMatSel = '';
  /** 道具屋で最後に鑑定した本（正体を見せる）と、それが予備になったか */
  private revealed = '';
  private revealedSpare = false;
  /** 道具屋の「買う／売る／鑑定」 */
  private shopTab: ShopTab = 'buy';
  /** 神殿で直前に授かったSPの数 */
  private templeGot = 0;
  /** 売るボタンを一度押した本（もう一度押すと売る） */
  private sellConfirm = '';
  private statEls: Record<Stat, HTMLElement>;
  private stanceEl: HTMLElement;
  private clockEl: HTMLElement;
  private saleEl: HTMLElement;
  private goalEl: HTMLElement;
  private shioriEl: HTMLElement;
  private pageEl: HTMLElement;
  /** 会話の窓：文字を出しきる・次のせりふへ進む */
  private talkNext: (() => void) | null = null;
  /** 操作チュートリアルを開いた時刻（直後のキー誤操作で閉じないように） */
  private tutorialOpenAt = 0;
  private last = new WeakMap<HTMLElement, Record<string, string>>();
  private uiRoot: HTMLElement;

  constructor(private game: Game, root: HTMLElement) {
    this.uiRoot = root;
    const slotHtml = Array.from(
      { length: HOTBAR_SIZE },
      (_, i) => `<div class="slot skill" data-code="Digit${i + 1}"><span class="key">${i + 1}</span><span class="icon"></span><span class="cost"></span><div class="cd"></div></div>`,
    ).join('');
    root.innerHTML = `
      <div class="hud">
        <div class="name"><span class="rank"></span><span class="loc"></span></div>
        <div class="clock"></div>
        <div class="sale"></div>
        <div class="goal"></div>
        <div class="bar hp"><div class="fill"></div><span class="lbl">HP</span><span class="txt"></span></div>
        <div class="bar mp"><div class="fill"></div><span class="lbl">MP</span><span class="txt"></span></div>
        <div class="stats"><span class="exp"></span><span class="sp"></span><span class="gold"></span></div>
        <div class="params"><span class="pa atk"></span><span class="pa mag"></span><span class="pa def"></span><span class="pa luck"></span></div>
        <div class="stance"></div>
      </div>
      <div class="hotbar">
        ${slotHtml}
        <div class="slot page" data-code="KeyG" title="つぎの わざの組"><span class="key">G</span><span class="icon"></span></div>
        <div class="slot item sep" data-code="KeyQ" title="かいふく薬"><span class="key">Q</span><span class="icon">🧪</span><span class="cnt potions"></span></div>
        <div class="slot item" data-code="KeyR" title="エーテル"><span class="key">R</span><span class="icon">💧</span><span class="cnt ethers"></span></div>
        <div class="slot shiori sep" data-code="KeyT" title="シオリに そうだんする"><span class="key">T</span><canvas width="96" height="96"></canvas></div>
      </div>
      <div class="log"></div>
      <div class="help">[K] スキルブック　[B] ずかん<br>[C] そうび　[I] アイテム<br>[X] すわる　[Esc] あそび方</div>
      <div class="modal hidden"></div>`;
    const q = (s: string) => root.querySelector(s) as HTMLElement;
    this.hpFill = q('.bar.hp .fill');
    this.hpText = q('.bar.hp .txt');
    this.mpFill = q('.bar.mp .fill');
    this.mpText = q('.bar.mp .txt');
    this.locEl = q('.hud .loc');
    this.rankEl = q('.hud .rank');
    this.expEl = q('.stats .exp');
    this.spEl = q('.stats .sp');
    this.goldEl = q('.stats .gold');
    this.statEls = { atk: q('.params .atk'), mag: q('.params .mag'), def: q('.params .def'), luck: q('.params .luck') };
    this.stanceEl = q('.hud .stance');
    this.clockEl = q('.hud .clock');
    this.saleEl = q('.hud .sale');
    this.goalEl = q('.hud .goal');
    this.potionEl = q('.cnt.potions');
    this.etherEl = q('.cnt.ethers');
    this.logEl = q('.log');
    this.shioriEl = q('.slot.shiori');
    this.pageEl = q('.slot.page');
    this.drawFace(this.shioriEl.querySelector('canvas')!, SPEAKERS.shiori, 0.5);
    this.modal = q('.modal');
    root.querySelectorAll<HTMLElement>('.slot.skill').forEach((el) => {
      this.slots.push({ root: el, icon: el.querySelector('.icon')!, cost: el.querySelector('.cost')!, cd: el.querySelector('.cd')! });
    });
    // スキル・回復薬・エーテルのアイコンを押しても、割り当てたキーを押したのと同じように使う（戦闘中に遅れないよう、離すのを待たない）
    root.querySelectorAll<HTMLElement>('.slot[data-code]').forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        if (e.button === 0) this.game.input.press(el.dataset.code!);
      });
    });
    this.modal.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (!el || (el instanceof HTMLButtonElement && el.disabled)) return;
      this.onAct?.(el.dataset.act ?? '', el.dataset.arg ?? '');
    });
    // ウィンドウの外側のクリックで、✕ と同じように閉じる（.modal-stack はセールの知らせの左右の余白）。
    // 中で押して外で離したとき（文字の選択など）に閉じないよう、押した場所も見る
    const isOutside = (e: Event) => e.target === this.modal || (e.target as HTMLElement).classList.contains('modal-stack');
    let downOutside = false;
    this.modal.addEventListener('pointerdown', (e) => {
      downOutside = isOutside(e);
    });
    this.modal.addEventListener('click', (e) => {
      if (downOutside && isOutside(e) && this.kind && !KEEP_ON_OUTSIDE.includes(this.kind)) this.onAct?.('close', '');
    });
  }

  // ================================================================ HUD

  private put(el: HTMLElement, key: string, val: string, apply: (v: string) => void) {
    let rec = this.last.get(el);
    if (!rec) {
      rec = {};
      this.last.set(el, rec);
    }
    if (rec[key] !== val) {
      rec[key] = val;
      apply(val);
    }
  }

  private text(el: HTMLElement, v: string) {
    this.put(el, 'text', v, (s) => (el.textContent = s));
  }

  private cls(el: HTMLElement, name: string, on: boolean) {
    this.put(el, 'cls:' + name, String(on), () => el.classList.toggle(name, on));
  }

  update() {
    const g = this.game;
    const d = g.data;
    const p = g.player;
    this.cls(this.uiRoot, 'on-title', !g.started);
    this.put(this.hpFill, 'w', `${((Math.max(0, p.hp) / MAX_HP) * 100).toFixed(1)}%`, (v) => (this.hpFill.style.width = v));
    this.put(this.mpFill, 'w', `${((p.mp / MAX_MP) * 100).toFixed(1)}%`, (v) => (this.mpFill.style.width = v));
    this.text(this.hpText, `${Math.ceil(Math.max(0, p.hp))} / ${MAX_HP}`);
    this.text(this.mpText, `${Math.floor(p.mp)} / ${MAX_MP}`);
    const dg = g.dungeon;
    this.text(this.locEl, g.scene === 'town' ? 'はじまりの町' : g.scene === 'home' ? 'わが家' : !dg ? '' : (dg.trial ?? dg.arena) && g.floor >= dg.depths.length ? `${(dg.trial ?? dg.arena)!.name}のへや` : `${dg.name} 地下${g.floor}かい`);
    const ph = phaseOf(d.minutes);
    this.text(this.clockEl, `${PHASE_ICON[ph]} ${g.day}日目 ${clockText(d.minutes)}（${PHASE_NAME[ph]}）`);
    const sale = g.todaySale();
    this.text(this.saleEl, sale ? `🏷️ ${sale.shop === 'shop' ? '道具屋' : 'ぶき・ぼうぐ屋'}：${sale.name} ${offText(sale.off)}` : '');
    this.cls(this.shioriEl, 'on', g.hasShiori);
    this.text(this.goalEl, g.story ? `📖 ${g.story.goal}` : '');
    const rk = rankDef(d.rank);
    this.text(this.rankEl, `ランク ${rk.name}`);
    this.put(this.rankEl, 'c', rk.color, (v) => this.rankEl.style.setProperty('--rc', v));
    const cost = spCost(d.spBought);
    this.text(this.expEl, `EXP ${d.exp}/${cost}`);
    this.cls(this.expEl, 'ready', d.exp >= cost);
    this.text(this.spEl, `SP ${d.sp}`);
    this.cls(this.spEl, 'ready', d.sp > 0);
    this.text(this.goldEl, `${d.gold} G`);
    this.text(this.potionEl, `×${d.potions}`);
    this.text(this.etherEl, `×${d.ethers}`);
    for (const k of STATS) {
      const v = g.stat(k);
      this.text(this.statEls[k], `${STAT_ICON[k]} ${STAT_NAME[k]} ${v}`);
      this.cls(this.statEls[k], 'up', v > g.baseStat(k));
    }
    const stances = [...g.stances].map((id) => STANCES[id]);
    this.text(this.stanceEl, stances.map((st) => `${st.icon} ${st.name}（${stanceText(st)}）`).join('　'));
    this.cls(this.stanceEl, 'on', stances.length > 0);

    this.slots.forEach((s, i) => {
      const id = g.slotSkill(i);
      const sk = id ? SKILLS[id] : null;
      this.text(s.icon, sk ? sk.icon : '');
      const mp = sk ? g.mpCost(sk.id) : 0;
      this.text(s.cost, sk ? String(mp) : '');
      const block = sk ? g.skillBlock(sk.id) : null;
      const away = !!block;
      this.put(s.root, 'title', sk ? (block ? `${sk.name}（${block}）` : `${sk.name} (MP ${mp})`) : 'あきボタン', (v) => (s.root.title = v));
      this.cls(s.root, 'away', away);
      const cd = sk && sk.cd > 0 ? (g.cooldowns[sk.id] ?? 0) / sk.cd : 0;
      this.put(s.cd, 'h', `${(cd * 100).toFixed(0)}%`, (v) => (s.cd.style.height = v));
      this.cls(s.root, 'nomp', !!sk && p.mp < mp);
      this.cls(s.root, 'empty', !sk);
      // 共鳴のあいだ、まだ使っていない技を光らせる
      this.cls(s.root, 'fresh', g.resonance && !!sk && !g.resUsed.has(sk.id));
    });
    this.cls(this.pageEl, 'on', g.resonance);
    this.text(this.pageEl.querySelector<HTMLElement>('.icon')!, `${g.resPage + 1}/${g.resPages}`);
    this.cls(this.shioriEl, 'silent', shioriSilent(d));
  }

  log(msg: string, color = '#f3ead8') {
    const div = document.createElement('div');
    div.className = 'msg';
    div.style.color = color;
    div.textContent = glue(msg);
    this.logEl.appendChild(div);
    while (this.logEl.children.length > 6) this.logEl.firstElementChild?.remove();
    setTimeout(() => div.classList.add('fade'), 7000);
    setTimeout(() => div.remove(), 8000);
  }

  // ================================================================ モーダル

  get modalOpen(): boolean {
    return this.kind !== null;
  }

  get modalKind(): ModalKind | null {
    return this.kind;
  }

  private open(kind: ModalKind, html: string, onAct: (act: string, arg: string) => void, closable = true) {
    this.kind = kind;
    this.closable = closable;
    this.onAct = onAct;
    this.modal.innerHTML = html;
    // テキストの折り返し調整（必要な場合は glue で整える）
    for (const el of this.modal.querySelectorAll('p, .sdesc, .tips li, .rqask, .rnext, .cx-frag li')) {
      const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = texts.nextNode(); n; n = texts.nextNode()) if (!n.nodeValue!.includes('\n')) n.nodeValue = glue(n.nodeValue!);
    }
    this.modal.classList.remove('hidden');
  }

  close() {
    this.kind = null;
    this.onAct = null;
    this.modal.classList.add('hidden');
    this.modal.innerHTML = '';
    (document.activeElement as HTMLElement | null)?.blur?.();
  }

  handleKeys(inp: Input) {
    if (!this.kind) return;
    // ✕ と同じ片付け（売るときの確認の取り消しなど）をしてから閉じる
    if (this.kind === 'talk') {
      if (inp.pressed('Escape')) this.onAct?.('skip', '');
      else if (inp.pressed('Enter', 'KeyE', 'Space', 'KeyJ')) this.talkNext?.();
    } else if (this.kind === 'credits') {
      if (inp.pressed('Escape')) this.onAct?.('close', '');
      else if (inp.pressed('Enter') && this.modal.querySelector('.credits-screen.done')) this.onAct?.('close', '');
    } else if (this.kind === 'tutorial') {
      if (performance.now() - this.tutorialOpenAt > 250 && inp.pressed('Enter', 'KeyE', 'Space', 'Escape')) this.onAct?.('ok', '');
    } else if (this.closable && inp.pressed('Escape')) this.onAct?.('close', '');
    else if (this.kind === 'bounty' || this.kind === 'congrats') {
      // 演出の途中なら飛ばし、終わっていればギルドの画面に戻る
      if (inp.pressed('Escape', 'Enter', 'KeyE', 'Space')) this.onAct?.('ok', '');
    } else if (this.kind === 'title') {
      const btns = [...this.modal.querySelectorAll<HTMLButtonElement>('.title-btn:not(:disabled)')];
      if (!btns.length) return;
      const move = (delta: number) => {
        const cur = btns.findIndex((b) => b.classList.contains('on'));
        const next = btns[(Math.max(0, cur) + delta + btns.length) % btns.length];
        btns.forEach((b) => b.classList.toggle('on', b === next));
      };
      if (inp.pressed('ArrowUp', 'KeyW')) move(-1);
      else if (inp.pressed('ArrowDown', 'KeyS')) move(1);
      else if (inp.pressed('Enter', 'Space', 'KeyE')) {
        const cur = btns.find((b) => b.classList.contains('on')) ?? btns[0];
        this.onAct?.(cur.dataset.act ?? '', cur.dataset.arg ?? '');
      }
    } else if (this.kind === 'menu') {
      // 開いているタブのキーなら閉じ、ほかのタブのキーならそのタブへ。Tab は次のタブへ順に切り替える
      const tab = menuTabKey(inp);
      if (tab) tab === this.menuTab ? this.close() : this.showMenu(tab);
      else if (inp.pressed('Tab')) this.showMenu(MENU_TABS[(MENU_TABS.indexOf(this.menuTab) + 1) % MENU_TABS.length]);
    }
  }

  showTitle() {
    const save = loadGame();
    const contInfo = save ? `${dayOf(save.minutes)}日目・ランク${rankDef(save.rank).name}` : 'セーブなし';
    const has = save !== null;
    this.logEl.replaceChildren();
    this.uiRoot.classList.add('on-title');
    this.open(
      'title',
      `<div class="title-screen">
        <canvas class="title-bg"></canvas>
        <div class="title-inner">
          <div class="title-hero">
            <div class="title-kicker">📖 消えた本をめぐる ぼうけん</div>
            <h1 class="title-logo">${GAME_TITLE.replace('と', 'と<wbr>')}</h1>
            <p class="title-sub">「スキルゼロ」の ぼうけん者と、まっ白な 本。<br>消えたスキルブックを 集め、まぼろしの本を さがそう！</p>
          </div>
          <div class="title-menu">
            <button class="title-btn ${has ? 'on' : ''}" data-act="cont" ${has ? '' : 'disabled'}>
              <span class="tcur">▶</span><span class="tlbl">つづきから</span><small>${contInfo}</small>
            </button>
            <button class="title-btn ${has ? '' : 'on'}" data-act="new">
              <span class="tcur">▶</span><span class="tlbl">はじめから</span>
            </button>
            <button class="title-btn" data-act="help">
              <span class="tcur">▶</span><span class="tlbl">あそび方</span>
            </button>
            <button class="title-btn" data-act="credits">
              <span class="tcur">▶</span><span class="tlbl">クレジット</span>
            </button>
          </div>
          <div class="title-hint">クリック または [↑↓]＋[Enter] で えらぶ</div>
        </div>
      </div>`,
      (act) => {
        if (act === 'new') {
          if (hasSave() && !confirm('まえの セーブを 消して、さいしょから 始めますか？')) return;
          this.close();
          this.game.newGame();
          this.uiRoot.classList.remove('on-title');
        } else if (act === 'cont') {
          this.close();
          this.game.continueGame();
          this.uiRoot.classList.remove('on-title');
        } else if (act === 'help') {
          this.showHelp(() => this.showTitle());
        } else if (act === 'credits') {
          this.showCredits(() => this.showTitle());
        }
      },
      false,
    );

    const screen = this.modal.querySelector<HTMLElement>('.title-screen');
    if (!screen) return;
    const btns = [...screen.querySelectorAll<HTMLButtonElement>('.title-btn:not(:disabled)')];
    for (const btn of btns) {
      btn.addEventListener('pointerenter', () => {
        btns.forEach((b) => b.classList.toggle('on', b === btn));
      });
    }

    const cv = screen.querySelector<HTMLCanvasElement>('.title-bg');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const wId = save?.weapon ?? 'dagger';
    const aId = save?.armor ?? 'cloth';
    const wType = weaponById(wId).type;

    const drawScene = (now: number) => {
      if (!screen.isConnected) return;
      const w = screen.clientWidth || 960;
      const h = screen.clientHeight || 640;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.floor(w * dpr);
      const ph = Math.floor(h * dpr);
      if (cv.width !== pw || cv.height !== ph) {
        cv.width = pw;
        cv.height = ph;
      }
      const t = now / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      drawNightBackdrop(ctx, w, h, t, true);

      // 下部中央：主人公・白紙のグリモア・シオリ
      const groundY = h * 0.79;
      const stageY = Math.min(h - 46, groundY + 42);
      const scale = Math.max(1.8, Math.min(2.8, h / 230));
      // 地面のほのかな光だまり
      const pool = ctx.createRadialGradient(w / 2, stageY + 6, 8, w / 2, stageY + 6, 130);
      pool.addColorStop(0, 'rgba(255, 232, 160, 0.22)');
      pool.addColorStop(1, 'rgba(255, 232, 160, 0)');
      ctx.fillStyle = pool;
      ctx.fillRect(w / 2 - 140, stageY - 30, 280, 72);

      ctx.save();
      ctx.translate(w / 2 - 68, stageY);
      ctx.scale(scale, scale);
      drawHunter(ctx, 0, 0, {
        facing: 1,
        dir: 'down',
        walk: 0,
        moving: false,
        attack: -1,
        time: t,
        weapon: wId,
        armor: aId,
        wtype: wType,
      });
      ctx.restore();

      drawBlankGrimoire(ctx, w / 2, stageY - 30, t);

      ctx.save();
      ctx.translate(w / 2 + 68, stageY - 38);
      ctx.scale(scale, scale);
      drawShiori(ctx, 0, 0, t, -1, false);
      ctx.restore();

      requestAnimationFrame(drawScene);
    };
    requestAnimationFrame(drawScene);
  }

  /** エンドロール（タイトルやクリア後に遷移） */
  showCredits(onClose?: () => void) {
    const save = this.game.started ? this.game.data : loadGame();
    const wId = save?.weapon ?? 'dagger';
    const aId = save?.armor ?? 'cloth';
    const wType = weaponById(wId).type;

    const townspeople: { name: string; role: string; color: string; icon?: string; shiori?: boolean }[] = [
      { name: 'てんしゅ', role: '道具屋', color: SPEAKERS.shop.color, icon: SPEAKERS.shop.icon },
      { name: 'おやかた', role: 'ぶき・ぼうぐ屋', color: SPEAKERS.smith.color, icon: SPEAKERS.smith.icon },
      { name: 'しんかん', role: 'しんでん', color: SPEAKERS.priest.color, icon: SPEAKERS.priest.icon },
      { name: 'うけつけ', role: 'ハンターギルド', color: SPEAKERS.clerk.color, icon: SPEAKERS.clerk.icon },
      { name: 'ぎんこう員', role: '銀行', color: SPEAKERS.banker.color, icon: SPEAKERS.banker.icon },
      { name: 'ししょう', role: 'そだての師匠', color: SPEAKERS.master.color, icon: SPEAKERS.master.icon },
      { name: 'シオリ', role: 'しおりのようせい', color: SPEAKERS.shiori.color, shiori: true },
    ];

    const enemyCredits: { id: string; role: string; look?: 'officer' | 'grief' | 'pope'; name?: string }[] = [
      { id: 'slime', role: '森のどうくつ ほか' },
      { id: 'bat', role: '暗いどうくつ' },
      { id: 'goblin', role: '森・地下すいろ' },
      { id: 'skeleton', role: '地下すいろ ほか' },
      { id: 'ghost', role: '地下すいろ・いせき' },
      { id: 'golem', role: '火山のあな・いせき' },
      { id: 'cultist', role: 'コレクター団' },
      { id: 'cultmage', role: 'コレクター団' },
      { id: 'cultist', look: 'officer', name: 'かんぶ ヴェルム', role: 'きりの谷のやかた' },
      { id: 'cultmage', look: 'grief', name: '大コレクター グリーフ', role: '古いいせき 最深部' },
      { id: 'cultmage', look: 'pope', name: '団長オルド', role: '書のとう' },
    ];

    const townHtml = townspeople
      .map((p) =>
        p.shiori
          ? `<div class="cr-card" style="--cc:${p.color}"><div class="cr-av"><canvas class="cr-spr" data-spr="shiori" width="112" height="112"></canvas></div><div class="cr-nm">${p.name}</div><div class="cr-rl">${p.role}</div></div>`
          : `<div class="cr-card" style="--cc:${p.color}"><div class="cr-av cr-ico">${p.icon}</div><div class="cr-nm">${p.name}</div><div class="cr-rl">${p.role}</div></div>`,
      )
      .join('');

    const enemyHtml = enemyCredits
      .map((c, idx) => {
        const def = enemyDef(c.id);
        return `<div class="cr-card"><div class="cr-av"><canvas class="cr-spr" data-spr="enemy" data-idx="${idx}" width="112" height="112"></canvas></div><div class="cr-nm">${c.name ?? def.name}</div><div class="cr-rl">${c.role}</div></div>`;
      })
      .join('');

    let fast = false;
    this.open(
      'credits',
      `<div class="credits-screen">
        <canvas class="credits-bg"></canvas>
        <div class="credits-bar">
          <button class="sub credits-speed" data-act="speed">⏩ はや送り</button>
          <button class="sub" data-act="close">もどる <small>[Esc]</small></button>
        </div>
        <div class="credits-viewport">
          <div class="credits-track">
            <header class="credits-head">
              <div class="title-kicker">📖 エンドロール</div>
              <h1 class="credits-logo">${GAME_TITLE.replace('と', 'と<wbr>')}</h1>
            </header>

            <section class="credits-sec">
              <h2>登場人物</h2>

              <div class="credits-sub">
                <h3>街の人々</h3>
                <div class="credits-grid">${townHtml}</div>
              </div>

              <div class="credits-sub">
                <h3>ダンジョンのエネミー</h3>
                <div class="credits-grid">${enemyHtml}</div>
              </div>

              <div class="credits-sub">
                <h3>プレイヤー</h3>
                <div class="cr-player">
                  <div class="cr-av cr-av-lg"><canvas class="cr-spr" data-spr="hero" width="144" height="144"></canvas></div>
                  <div class="cr-player-info">
                    <div class="cr-nm">あなた</div>
                    <div class="cr-rl">「スキルゼロ」の ぼうけん者</div>
                  </div>
                </div>
              </div>
            </section>

            <section class="credits-sec">
              <h2>開発</h2>
              <div class="credits-dev">
                <div class="cr-dev-card">
                  <div class="cr-dev-role">企画・開発</div>
                  <div class="cr-dev-name">タムゾウ</div>
                </div>
                <div class="cr-dev-card">
                  <div class="cr-dev-role">開発パートナー</div>
                  <div class="cr-dev-name">Claude、Gemini</div>
                </div>
              </div>
            </section>

            <footer class="credits-finale">
              <canvas class="cr-trio" width="240" height="140"></canvas>
              <div class="cr-thanks">Thank you for playing</div>
            </footer>
          </div>
        </div>
        <div class="credits-hint">[↓ / Space] はや送り　・　[↑] もどす　・　[Esc] おわる</div>
      </div>`,
      (act) => {
        if (act === 'close') {
          this.close();
          onClose?.();
        } else if (act === 'speed') {
          fast = !fast;
          this.modal.querySelector('.credits-speed')?.classList.toggle('on', fast);
        }
      },
      false,
    );

    const screen = this.modal.querySelector<HTMLElement>('.credits-screen');
    const bg = screen?.querySelector<HTMLCanvasElement>('.credits-bg');
    const viewport = screen?.querySelector<HTMLElement>('.credits-viewport');
    const track = screen?.querySelector<HTMLElement>('.credits-track');
    const finale = screen?.querySelector<HTMLElement>('.credits-finale');
    const hint = screen?.querySelector<HTMLElement>('.credits-hint');
    if (!screen || !bg || !viewport || !track || !finale) return;
    const bgCtx = bg.getContext('2d');
    if (!bgCtx) return;

    const enemyModels = enemyCredits.map((c) => {
      const def = enemyDef(c.id);
      const e = new Enemy({ ...def, look: c.look }, 0, 0, 1);
      e.dir = 'down';
      e.seed = 0;
      e.aggro = !!c.look || c.id === 'cultist' || c.id === 'cultmage';
      return e;
    });
    const sprites = [...track.querySelectorAll<HTMLCanvasElement>('.cr-spr')];
    const trioCv = finale.querySelector<HTMLCanvasElement>('.cr-trio');

    let scrollY: number | null = null;
    let last = performance.now();
    let lastGapVh = 0;

    const syncFinaleGap = (vh: number) => {
      if (lastGapVh === vh) return;
      lastGapVh = vh;
      const need = Math.ceil((vh - finale.offsetHeight) / 2 + 28 - 54);
      finale.style.marginTop = `${Math.max(40, need)}px`;
    };

    const clampY = (y: number, h: number) => {
      const minY = Math.min(0, (h - finale.offsetHeight) / 2 - finale.offsetTop);
      const maxY = h * 0.85;
      return { minY, maxY, y: Math.max(minY, Math.min(maxY, y)) };
    };

    viewport.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (scrollY === null) return;
        const h = viewport.clientHeight || 640;
        syncFinaleGap(h);
        scrollY = clampY(scrollY - e.deltaY * 0.75, h).y;
      },
      { passive: false },
    );

    const drawFrame = (now: number) => {
      if (!screen.isConnected) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const t = now / 1000;

      const w = screen.clientWidth || 960;
      const h = screen.clientHeight || 640;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.floor(w * dpr);
      const ph = Math.floor(h * dpr);
      if (bg.width !== pw || bg.height !== ph) {
        bg.width = pw;
        bg.height = ph;
      }
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawNightBackdrop(bgCtx, w, h, t, false);

      const vh = viewport.clientHeight || h;
      syncFinaleGap(vh);
      if (scrollY === null) scrollY = vh * 0.76;

      const inp = this.game.input;
      const rewind = inp.isDown('ArrowUp', 'KeyW');
      const boost = fast || inp.isDown('Space', 'ArrowDown', 'KeyS');
      if (rewind) scrollY += 180 * dt;
      else scrollY -= (boost ? 190 : 46) * dt;

      const clamped = clampY(scrollY, vh);
      scrollY = clamped.y;
      const isDone = scrollY <= clamped.minY + 0.5;
      screen.classList.toggle('done', isDone);
      if (hint) {
        hint.textContent = isDone
          ? `[Enter / Esc] ${this.game.started ? 'とじる' : 'タイトルへもどる'}`
          : '[↓ / Space] はや送り　・　[↑] もどす　・　[Esc] おわる';
      }
      track.style.transform = `translateY(${scrollY.toFixed(1)}px)`;

      // 表示領域内のスプライトだけ描く
      for (const cv of sprites) {
        const rect = cv.getBoundingClientRect();
        if (rect.bottom < -40 || rect.top > h + 40) continue;
        const c = cv.getContext('2d');
        if (!c) continue;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, cv.width, cv.height);
        const kind = cv.dataset.spr;
        if (kind === 'shiori') {
          c.translate(cv.width / 2, cv.height * 0.54);
          c.scale(cv.width / 34, cv.width / 34);
          drawShiori(c, 0, 0, t, 1, false);
        } else if (kind === 'hero') {
          const s = (cv.height * 0.72) / 48;
          c.translate(cv.width / 2, cv.height * 0.86);
          c.scale(s, s);
          drawHunter(c, 0, 0, {
            facing: 1,
            dir: 'down',
            walk: t * 5.2,
            moving: true,
            attack: -1,
            time: t,
            weapon: wId,
            armor: aId,
            wtype: wType,
          });
        } else if (kind === 'enemy') {
          const idx = Number(cv.dataset.idx);
          const e = enemyModels[idx];
          if (!e) continue;
          const visualH = e.def.id === 'bat' ? 38 : e.def.id === 'ghost' ? 42 : Math.max(24, e.def.height);
          const s = Math.min(2.6, (cv.height * 0.68) / visualH);
          c.translate(cv.width / 2, cv.height * 0.84);
          c.scale(s, s);
          c.translate(0, -e.h / 2);
          drawEnemy(c, e, t);
        }
      }

      if (trioCv) {
        const rect = trioCv.getBoundingClientRect();
        if (rect.bottom >= -40 && rect.top <= h + 40) {
          const c = trioCv.getContext('2d');
          if (c) {
            c.setTransform(1, 0, 0, 1, 0, 0);
            c.clearRect(0, 0, trioCv.width, trioCv.height);
            const tw = trioCv.width;
            const th = trioCv.height;
            const pool = c.createRadialGradient(tw / 2, th - 14, 8, tw / 2, th - 14, 100);
            pool.addColorStop(0, 'rgba(255, 232, 160, 0.22)');
            pool.addColorStop(1, 'rgba(255, 232, 160, 0)');
            c.fillStyle = pool;
            c.fillRect(0, th - 48, tw, 48);

            c.save();
            c.translate(tw / 2 - 42, th - 16);
            c.scale(2.15, 2.15);
            drawHunter(c, 0, 0, {
              facing: 1,
              dir: 'down',
              walk: 0,
              moving: false,
              attack: -1,
              time: t,
              weapon: wId,
              armor: aId,
              wtype: wType,
            });
            c.restore();

            c.save();
            c.translate(tw / 2 + 42, th - 58);
            c.scale(2.15, 2.15);
            drawShiori(c, 0, 0, t, -1, false);
            c.restore();
          }
        }
      }

      requestAnimationFrame(drawFrame);
    };
    requestAnimationFrame(drawFrame);
  }

  showHelp(onClose?: () => void) {
    const inGame = this.game.started;
    this.open(
      'help',
      `<div class="panel help-panel">
        <div class="phead"><h2>❔ あそび方</h2><button class="x" data-act="close">✕</button></div>
        ${CONTROLS}
        <ul class="tips">
          <li>左上の <b>📖</b> に、<b>つぎの もくてき</b>が 出る。こまったら [T] で シオリに 聞こう。</li>
          <li>会話は [E]・[Space]・クリックで すすみ、[Esc] で とばせる。</li>
          <li>手に入れた本は <b>ずかん</b>に のる。たくさん集めると <b>きおくのページ</b>が うかび、物語が すすむ。</li>
          <li><b>ギルド</b>の ランク（E→D→C→B）が 上がると、新しい 場所へ 行ける。<b>古いいせき</b>は ランクBから。</li>
          <li>さいごのかいの <b>クリアの宝箱</b>を 開けると、<b>ランクアップテスト</b>を うけられる。</li>
          <li><b>きけんど</b>が 高いほど てきは 強いけど、宝箱や こうせきも よくなる。おみせの 品ぞろえも ふえるよ。</li>
          <li><b>スキルブック</b>は <b>SP</b>で レベルを 上げると 強くなる（手に入れたときは Lv0）。</li>
          <li><b>のうりょくの書</b>は こうげき・まりょく・ぼうぎょ・うんを 上げる。</li>
          <li><b>わざの書</b>は レベルが上がると わざを おぼえる。<b>けんのわざは けん、まほうは つえ、たてのわざは たて</b>を そうびすると 使える。</li>
          <li><b>2だんわざの書</b>は、1だん目で パワーアップすると 2だん目が 使える。つぎのかいへ いくと 切れる。</li>
          <li><b>こうげき</b>は けん・たての わざ、<b>まりょく</b>は つえ・まほうを 強くする。</li>
          <li><b>ぼうぎょ</b>が 高いほど ダメージが へり、たての わざも 強くなる。<b>うん</b>が 高いと かいしんが出やすく おとす物も ふえる。</li>
          <li><b>SP</b>は てきをたおして 得た <b>EXP</b>を、町の <b>しんでん</b>で かえてもらう。</li>
          <li>宝箱から 拾った本は <b>なぞの本</b>。町の <b>道具屋</b>で しらべてもらうと 使えるようになる。</li>
          <li>同じ本は <b>スペア</b>になり、道具屋で 売れる。使っている本を 売ると、使ったSPが もどり わざは わすれる。</li>
          <li>持ち歩ける本は <b>3さつまで</b>。のこりは <b>家の 本だな</b>に しまっておける（本だなの本は 使えない）。</li>
          <li>HP・MPの上限は <b>100で ずっと同じ</b>。本と そうびで 強くなろう！</li>
          <li><b>ぶき・ぼうぐ屋</b>で 買った品は すぐそうびし、はずした品は <b>家の ボックス</b>に しまう。</li>
          <li><b>きたえる</b>では お金と <b>こうせき</b>で +${MAX_PLUS}まで 強くできる。こうせきは 光る岩を [E] で 3回たたいて ほれる。</li>
          <li><b>つくる</b>では まものの <b>そざい</b>と こうせきから、とくべつな そうびを 作れる。</li>
          <li>[X] で <b>すわる</b>と HPが 少しずつ かいふくする。家の ベッドで 休むと ぜんかいふく＆セーブ（3時間たつ）。</li>
          <li><b>道具屋</b>や <b>ぶき・ぼうぐ屋</b>では、その日だけの <b>わりびきセール</b>が ある。</li>
          <li><b>銀行</b>に あずけた お金には、かいだんを おりるたびに りそくが つく。</li>
          <li>さいごの 戦いでは、すべての本が <b>きょうめい</b>する。[G] で わざを きりかえ、いろいろ使うと ダメージが ふえる！</li>
        </ul>
        <div class="btns">${inGame ? '<button class="sub" data-act="title">🏠 タイトルへもどる</button>' : ''}<button data-act="close">とじる</button></div>
      </div>`,
      (act) => {
        if (act === 'title') {
          if (!confirm('タイトルがめんへ もどりますか？（セーブしていない ぶんは きえます）')) return;
          this.close();
          this.game.returnToTitle();
          return;
        }
        this.close();
        onClose?.();
      },
    );
  }

  showTutorial(def: TutorialDef, onDone: (skipAll: boolean) => void) {
    this.tutorialOpenAt = performance.now();
    const rows = def.rows
      .map((r) => `<tr><td><span class="tkey">${r.keys}</span></td><td>${r.desc}</td></tr>`)
      .join('');
    this.open(
      'tutorial',
      `<div class="panel small-panel tut-panel">
        <div class="tut-badge">⏸️ いちじていし中・そうさガイド</div>
        <h2>${def.icon} ${def.title}</h2>
        <p class="tut-lead">${brLines(def.lead, 26)}</p>
        <table class="ctrl tut-ctrl">${rows}</table>
        ${def.note ? `<p class="note tut-note">${brLines(def.note, 28)}</p>` : ''}
        <div class="btns">
          <button class="sub" data-act="skip">のこりを スキップ</button>
          <button data-act="ok">わかった <small>[Enter / Space]</small></button>
        </div>
      </div>`,
      (act) => {
        this.close();
        onDone(act === 'skip');
      },
      false,
    );
  }

  // ---------------------------------------------------------------- スキルブック

  private skillCard(id: string): string {
    const s = SKILLS[id];
    const d = this.game.data;
    const learned = d.learned.includes(id);
    const carried = this.game.isCarried(this.bookSel);
    // まだ覚えていない技は、名前も効果も伏せておく
    if (!learned) {
      return `
      <div class="skill unlearned hidden ${carried ? '' : 'shelved'}">
        <div class="sicon">❔</div>
        <div class="sinfo">
          <div class="sname"><span class="slv">Lv${s.lv}</span>？？？</div>
          <div class="sdesc">まだ おぼえていない わざ。本の レベルを 上げると わかる。</div>
        </div>
        <div class="sact"><span class="lvreq">本が Lv${s.lv} に<br>なると おぼえる</span></div>
      </div>`;
    }
    const block = this.game.skillBlock(id);
    const mp = this.game.mpCost(id);
    const meta = s.kind === 'active' ? `つかうMP ${mp}${mp < s.mp ? `（もと ${s.mp}）` : ''}・まち時間 ${s.cd}秒` : 'いつもこうか';
    let act: string;
    if (s.kind === 'active') {
      const btns = Array.from(
        { length: HOTBAR_SIZE },
        (_, i) => `<button class="sb ${d.hotbar[i] === id ? 'on' : ''}" data-act="slot" data-arg="${id}:${i}" title="ボタン${i + 1}にセット">${i + 1}</button>`,
      ).join('');
      act = `<div class="slotlbl">${block ?? 'ボタンにセット'}</div><div class="slots">${btns}</div>`;
    } else {
      act = block ? `<span class="lock">おぼえた<br>（${block}）</span>` : `<span class="done">おぼえた</span>`;
    }
    return `
      <div class="skill learned ${carried && !block ? '' : 'shelved'}">
        <div class="sicon">${s.icon}</div>
        <div class="sinfo">
          <div class="sname"><span class="slv">Lv${s.lv}</span>${s.name}<span class="tag ${s.kind}">${s.kind === 'active' ? 'つかう' : 'いつも'}</span></div>
          <div class="smeta">${meta}</div>
          <div class="sdesc">${s.desc}</div>
        </div>
        <div class="sact">${act}</div>
      </div>`;
  }

  /** パラメタの書の、いまのレベルでの効果 */
  private bookEffect(b: BookDef, lv = this.game.bookLv(b.id)): string {
    if (b.stat) return `${STAT_ICON[b.stat.key]} ${STAT_NAME[b.stat.key]} +${b.stat.perLv * lv}`;
    return '';
  }

  /** パラメタの書の詳細（技の書のスキルカードの代わり） */
  private effectCard(b: BookDef): string {
    const g = this.game;
    const lv = g.bookLv(b.id);
    const carried = g.isCarried(b.id);
    const cur = lv < 1 ? 'なし' : this.bookEffect(b);
    const rows = Array.from({ length: b.maxLv }, (_, i) => {
      const n = i + 1;
      return `<li class="${n <= lv ? 'on' : ''} ${n === lv ? 'cur' : ''}"><span class="n">Lv${n}</span>${this.bookEffect(b, n).replace(/^\S+ /, '')}</li>`;
    }).join('');
    // 効果がないときだけ、その理由を知らせる
    let state = '';
    if (sealedBook(g.data, b.id)) state = '<span class="lock">本の力が うばわれて こうかがない</span>';
    else if (!carried) state = '<span class="lock">本だなに あるので こうかがない</span>';
    else if (lv < 1) state = '<span class="lock">Lv0なので こうかがない。SPで レベルを上げよう</span>';
    return `
      <div class="effect-card ${b.kind}">
        <div class="ecur"><div class="elbl">いまの こうか</div><div class="eval">${cur}</div>${b.stat?.key === 'luck' ? `<div class="elbl">うんの合計 ${g.stat('luck')}：${luckText(g.stat('luck'))}</div>` : ''}${state}</div>
        <ul class="elv">${rows}</ul>
      </div>`;
  }

  /** スキルブックと装備をまとめたウィンドウ。tab を省くと前回のタブで開く */
  showMenu(tab: MenuTab = this.menuTab) {
    this.menuTab = tab;
    const g = this.game;
    const d = g.data;
    const tabBtn = (id: MenuTab, label: string) =>
      `<button class="tab ${tab === id ? 'on' : ''}" data-act="mtab" data-arg="${id}">${label} <small>[${MENU_KEY[id].label}]</small></button>`;
    const stats = `<div class="pstats">
            <span>SP <b class="spv">${d.sp}</b></span>
            <span>EXP <b>${d.exp}</b> / ${spCost(d.spBought)}</span>
          </div>`;
    this.open(
      'menu',
      `<div class="panel book-panel">
        <div class="phead">
          <div class="tabs mtabs">${tabBtn('book', '📖 スキルブック')}${tabBtn('codex', '🗂️ ずかん')}${tabBtn('equip', '🛡️ そうび')}${tabBtn('items', '🧪 アイテム')}</div>
          ${stats}
          <button class="x" data-act="close">✕</button>
        </div>
        ${tab === 'codex' ? '' : `<div class="bparams">${this.menuParams()}</div>`}
        ${tab === 'book' ? this.bookTab() : tab === 'codex' ? this.codexTab() : tab === 'equip' ? this.equipTab() : this.itemsTab()}
      </div>`,
      (act, arg) => {
        if (act === 'close') return this.close();
        if (act === 'mtab') return this.showMenu(MENU_TABS.find((t) => t === arg) ?? 'book');
        if (act === 'use') {
          if (arg === 'ether') g.useEther();
          else g.usePotion();
          return this.showMenu();
        }
        if (act === 'book') this.bookSel = arg;
        else if (act === 'lvup') g.levelUpBook(arg);
        else if (act === 'slot') {
          const [id, i] = arg.split(':');
          g.assignSlot(id, Number(i));
        }
        const scroll = this.modal.querySelector('.book-detail')?.scrollTop ?? 0;
        const keepScroll = act !== 'book';
        this.showMenu();
        const det = this.modal.querySelector('.book-detail');
        if (det && keepScroll) det.scrollTop = scroll;
      },
    );
  }

  /** 索引のタブの中身：物語の目的と、これまでに写した本（まだの本は、系統と手がかりだけ） */
  private codexTab(): string {
    const g = this.game;
    const d = g.data;
    const st = g.story;
    const { n, all } = codexCount(d);
    const where = (b: BookDef) => {
      const r = REQUESTS.find((x) => x.book === b.id && !d.requests.includes(x.id));
      const p = place(b);
      return r ? `${p}／${REQUEST_NPC_NAME[r.npc]}` : p;
    };
    const place = (b: BookDef) =>
      b.source === 'dungeon' ? `宝箱・きけんど${b.minFloor}〜` : b.source === 'start' ? 'わすれられた書庫' : b.minFloor > 0 ? `道具屋・きけんど${b.minFloor}〜` : '道具屋';
    const entry = (b: BookDef) =>
      d.codex.includes(b.id)
        ? `<li class="cx on" style="--c:${b.color}" title="${b.desc}"><span class="bk" style="--c:${b.color}"></span><span class="cn">${b.name}</span><small>${d.books.includes(b.id) ? `Lv${g.bookLv(b.id)}/${bookMaxLv(b)}` : '手ばなした'}</small></li>`
        : `<li class="cx"><span class="bk"></span><span class="cn">？？？<em>${TIER_NAME[b.tier]}</em></span><small>${where(b)}</small></li>`;
    const group = (title: string, list: BookDef[]) => {
      const got = list.filter((b) => d.codex.includes(b.id)).length;
      return `<section><h4>${title}<small>${got} / ${list.length}</small></h4><ul>${[...list].sort((a, b) => a.tier - b.tier).map(entry).join('')}</ul></section>`;
    };
    const tech = (s: School) => BOOKS.filter((b) => b.school === s);
    const stat = (s: Stat) => BOOKS.filter((b) => b.stat?.key === s);
    return `
        <div class="codex">
          <div class="cx-story"><div class="cx-ch">${st?.chapter ?? ''}</div><div class="cx-goal">📖 ${st?.goal ?? ''}</div></div>
          <div class="cx-count"><span>うつした本 <b>${n}</b> / ${all}</span><div class="cx-bar"><i style="width:${((n / all) * 100).toFixed(1)}%"></i></div></div>
          <ul class="cx-frag">${FRAGMENTS.map((f) => (d.seen.includes(f.scene) ? `<li class="on">${f.text}</li>` : `<li>？？？<small>${f.hint}</small></li>`)).join('')}</ul>
          <div class="cx-body">
            ${(['sword', 'magic', 'shield'] as School[]).map((s) => group(`${SCHOOL_NAME[s]}のわざ`, tech(s))).join('')}
          </div>
          <div class="cx-body stat">
            ${STATS.map((s) => group(`${STAT_ICON[s]} ${STAT_NAME[s]}`, stat(s))).join('')}
          </div>
        </div>`;
  }

  // ---------------------------------------------------------------- 会話

  /** 会話の場面を見せる。最後まで進めるか飛ばすと、閉じて onEnd を呼ぶ */
  showTalk(scene: SceneDef, onEnd?: () => void) {
    let i = -1;
    let shown = 0;
    let typing = false;
    const finish = () => {
      this.talkNext = null;
      this.close();
      onEnd?.();
    };
    this.open(
      'talk',
      `<div class="talk ${scene.dark ? 'dark' : ''}" data-act="next">
        <button class="tskip sub" data-act="skip">とばす <small>[Esc]</small></button>
        <div class="tbox">
          <div class="tface"><canvas width="192" height="192"></canvas><span class="ticon"></span></div>
          <div class="tmain"><div class="tname"></div><div class="ttext"></div></div>
          <div class="tmore">▼</div>
        </div>
      </div>`,
      (act) => {
        if (act === 'skip') finish();
        else if (act === 'next') this.talkNext?.();
      },
      false,
    );
    const root = this.modal.querySelector<HTMLElement>('.talk')!;
    const q = (s: string) => root.querySelector<HTMLElement>(s)!;
    const textEl = q('.ttext');
    // 1行に入る文字数を窓の幅から求めて、句読点で改行する
    let body = '';
    const layout = () => {
      const em = textEl.clientWidth / parseFloat(getComputedStyle(textEl).fontSize);
      body = breakLines(scene.lines[i][1], Math.max(8, em - 0.5)).join('\n');
    };
    const say = () => {
      const sp: SpeakerDef = SPEAKERS[scene.lines[i][0]];
      root.style.setProperty('--tc', sp.color);
      q('.tbox').classList.toggle('narr', !sp.name);
      q('.tname').textContent = sp.name;
      q('.ticon').textContent = sp.art ? '' : sp.icon ?? '';
      q('.tface').classList.toggle('hide', !sp.art && !sp.icon);
      textEl.textContent = '';
      layout();
      shown = 0;
      typing = true;
    };
    const next = () => {
      if (typing) {
        typing = false;
        textEl.textContent = body;
      } else if (i + 1 < scene.lines.length) {
        i++;
        say();
      } else return finish();
      root.classList.toggle('typing', typing);
    };
    this.talkNext = next;
    next();
    const cv = root.querySelector('canvas')!;
    let last = performance.now();
    const tick = (now: number) => {
      if (!root.isConnected) return;
      if (typing) {
        shown += Math.min(100, now - last) * 0.045;
        const c = [...body];
        textEl.textContent = c.slice(0, Math.floor(shown)).join('');
        if (shown >= c.length) {
          typing = false;
          root.classList.remove('typing');
        }
      }
      last = now;
      this.drawFace(cv, SPEAKERS[scene.lines[i][0]], now / 1000);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /** 会話の窓に出す姿 */
  private drawFace(cv: HTMLCanvasElement, sp: SpeakerDef, time: number) {
    const ctx = cv.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (sp.art === 'shiori') {
      ctx.translate(cv.width / 2, cv.height * 0.54);
      ctx.scale(cv.width / 32, cv.width / 32);
      drawShiori(ctx, 0, 0, time);
    } else if (sp.art === 'cultist' || sp.art === 'officer' || sp.art === 'grief' || sp.art === 'pope') {
      const e = new Enemy({ ...enemyDef(sp.art === 'grief' || sp.art === 'pope' ? 'cultmage' : 'cultist'), look: sp.art === 'cultist' ? undefined : sp.art }, 0, 0, 1);
      e.dir = 'down';
      e.seed = 0;
      e.aggro = true;
      ctx.translate(cv.width / 2, cv.height + 56);
      ctx.scale(5.2, 5.2);
      ctx.translate(0, -e.h / 2);
      drawEnemy(ctx, e, time);
    } else if (sp.art === 'hero') {
      // 胸から上が大きく入るように、足もとは窓の下へはみ出させる
      ctx.translate(cv.width / 2, cv.height + 70);
      ctx.scale(5.2, 5.2);
      const d = this.game.data;
      drawHunter(ctx, 0, 0, { facing: 1, dir: 'down', walk: 0, moving: false, attack: -1, time, weapon: d.weapon, armor: d.armor, wtype: this.game.weaponType });
    }
  }

  /** 消費アイテムのタブの中身（その場で使える） */
  private itemsTab(): string {
    const g = this.game;
    const d = g.data;
    const p = g.player;
    const items = [
      { id: 'potion', icon: '🧪', name: 'かいふく薬', key: 'Q', desc: 'HPを 50 かいふく。', have: d.potions, now: `HP ${Math.ceil(p.hp)} / ${MAX_HP}`, full: p.hp >= MAX_HP, fullTxt: 'HPは まんたん' },
      { id: 'ether', icon: '💧', name: 'エーテル', key: 'R', desc: 'MPを 50 かいふく。', have: d.ethers, now: `MP ${Math.floor(p.mp)} / ${MAX_MP}`, full: p.mp >= MAX_MP, fullTxt: 'MPは まんたん' },
    ];
    const rows = items
      .map((it) => {
        const act =
          it.have <= 0
            ? '<span class="lock">持っていない</span>'
            : it.full
              ? `<span class="done">${it.fullTxt}</span>`
              : `<button data-act="use" data-arg="${it.id}">つかう</button>`;
        return `<div class="srow ${it.have <= 0 ? 'learned' : ''}">
          <div class="sicon">${it.icon}</div>
          <div class="sinfo"><div class="sname">${it.name} <small>×${it.have}</small><span class="ikey">[${it.key}]</span></div><div class="sdesc">${it.desc}<br><small>いまの ${it.now}</small></div></div>
          <div class="sact">${act}</div>
        </div>`;
      })
      .join('');
    return `<div class="shop-list item-list">${rows}</div>`;
  }

  /** タブの外に出す、パラメタの合計（そのうち装備による分も添える） */
  private menuParams(): string {
    const g = this.game;
    const d = g.data;
    const w = weaponById(d.weapon);
    const a = armorById(d.armor);
    const fromEq = (k: Stat) => weaponStat(w, k, g.plusOf(w.id)) + (k === 'def' ? armorDef(a, g.plusOf(a.id)) : 0);
    const cut = Math.round((1 - damageRate(g.stat('def'))) * 100);
    return (
      STATS.map((k) => {
        const v = g.stat(k);
        const eq = fromEq(k);
        return `<span class="${v > g.baseStat(k) ? 'up' : ''}" ${k === 'luck' ? `title="${luckText(v)}"` : ''}>${STAT_ICON[k]} ${STAT_NAME[k]} <b>+${v}</b>${eq > 0 ? `<small class="peq">そうび +${eq}</small>` : ''}</span>`;
      }).join('') + `<span class="luckfx">うけるダメージ -${cut}%　${luckText(g.stat('luck'))}</span>`
    );
  }

  /** スキルブックのタブの中身 */
  private bookTab(): string {
    const g = this.game;
    const d = g.data;
    // かばんに入れている本だけを載せる（本棚の本・未鑑定の本は載せない）
    if (!d.carried.includes(this.bookSel)) this.bookSel = d.carried[0] ?? '';
    const item = (b: BookDef) => {
      const lv = g.bookLv(b.id);
      const max = bookMaxLv(b);
      const learnable = lv < max && d.sp >= lvUpCost(lv);
      return `<li class="${b.id === this.bookSel ? 'sel' : ''}" data-act="book" data-arg="${b.id}">
          <span class="bk" style="--c:${b.color}"></span><span class="bn">${b.name}<i class="kmini ${b.kind}">${BOOK_KIND_NAME[b.kind]}</i></span>
          ${learnable ? '<span class="dot" title="レベルを 上げられる"></span>' : ''}<small>${sealedBook(d, b.id) ? '<i class="spare sealed">うばわれた</i>' : g.sparesOf(b.id) ? `<i class="spare">スペア${g.sparesOf(b.id)}</i>` : ''}Lv${lv}/${max}</small></li>`;
    };
    const inBag = d.carried.map(bookById);
    const list = `<li class="group">🎒 かばん ${inBag.length} / ${MAX_CARRY}</li>` + inBag.map(item).join('');
    const detail = this.bookSel
      ? this.bookDetail(bookById(this.bookSel))
      : canRead(d)
        ? '<p class="note">かばんに 本が ないよ。家の 本だなで 入れよう。</p>'
        : '<p class="note">本を 1さつも 持っていない。あなたは どんな本を 読んでも わざを おぼえられない。</p>';
    const slots = d.hotbar
      .map((id, i) => `<div class="hslot"><span class="k">${i + 1}</span>${id ? `${SKILLS[id].icon} ${SKILLS[id].name}` : '<em>あき</em>'}</div>`)
      .join('');
    return `
        <div class="book-body">
          <ul class="book-list">
            ${list}
          </ul>
          <div class="book-detail">
            ${detail}
          </div>
        </div>
        <div class="hotbar-edit"><span class="hl">わざボタン</span>${slots}</div>`;
  }

  /** スキルブックの右側：選んだ本の詳細 */
  private bookDetail(book: BookDef): string {
    const g = this.game;
    const d = g.data;
    const lv = g.bookLv(book.id);
    const max = bookMaxLv(book);
    const lvCost = lvUpCost(lv);
    const track = Array.from({ length: max }, (_, i) => {
      const n = i + 1;
      let icons: string;
      if (book.kind === 'tech')
        icons = book.skills.filter((id) => SKILLS[id].lv === n).map((id) => (d.learned.includes(id) ? SKILLS[id].icon : '❔')).join('') || '・';
      else icons = `+${(book.stat?.perLv ?? 0) * n}`;
      return `<div class="lvstep ${n <= lv ? 'on' : ''} ${n === lv ? 'cur' : ''} ${book.kind}"><span class="n">Lv${n}</span><span class="i">${icons}</span></div>`;
    }).join('');
    const lvAct =
      lv >= max
        ? ''
        : `<button data-act="lvup" data-arg="${book.id}" ${d.sp >= lvCost ? '' : 'disabled'}>レベルアップ <small>SP ${lvCost}</small></button>`;
    const wt = book.school ? SCHOOL_WEAPON[book.school] : null;
    // 使える武器を装備していないときだけ知らせる
    const need = wt && g.weaponType !== wt
      ? `<div class="wneed ng">${WEAPON_TYPE_ICON[wt]} ${WEAPON_TYPE_NAME[wt]}を そうびすると 使えるよ</div>`
      : '';
    const body = book.kind === 'tech' ? need + book.skills.map((id) => this.skillCard(id)).join('') : this.effectCard(book);
    const head = `<div class="bhead" style="--c:${book.color}">
              <h3>${book.name}<span class="ktag ${book.kind}">${bookTag(book)}</span><span class="blv">Lv ${lv} / ${max}</span></h3><p>${book.desc}</p>
              <div class="lvrow"><div class="lvtrack">${track}</div><div class="lvact">${lvAct}</div></div>
              ${g.sparesOf(book.id) ? `<div class="lvnext">同じ本の スペアが <b>${g.sparesOf(book.id)}さつ</b> ある（道具屋で ${sellPrice(book)} G で 売れる）</div>` : ''}
            </div>`;
    return head + body;
  }

  // ---------------------------------------------------------------- 装備

  /** 装備のタブの中身（見るだけ。持ち替えはわが家のボックス、鍛えるのは町の武器防具屋） */
  private equipTab(): string {
    const g = this.game;
    const d = g.data;
    const w = weaponById(d.weapon);
    const a = armorById(d.armor);
    const wp = g.plusOf(w.id);
    const ap = g.plusOf(a.id);
    const plusTxt = (p: number) => `<span class="eplus">きたえ +${p} / ${MAX_PLUS}</span>`;
    const card = (slot: string, icon: string, name: string, plus: number, stat: string, fx: string | undefined, desc: string) => `
      <div class="eqcard">
        <div class="eslot">${slot}</div>
        <div class="sicon">${icon}</div>
        <div class="sinfo">
          <div class="sname">${eqName(name, plus)}${plusTxt(plus)}</div>
          <div class="estat">${stat}</div>
          ${fx ? `<div class="efx">✨ ${fx}</div>` : ''}
          <div class="sdesc">${desc}</div>
        </div>
      </div>`;
    return `
        <div class="equip-body">
          <section>
            <h4>ぶき</h4>
            ${card('ぶき', w.icon, w.name, wp, weaponStatText(w, wp), w.effect && WEAPON_EFFECT_TEXT[w.effect], w.desc)}
          </section>
          <section>
            <h4>ぼうぐ</h4>
            ${card('ぼうぐ', a.icon, a.name, ap, `ぼうぎょ +${armorDef(a, ap)}`, a.effect && ARMOR_EFFECT_TEXT[a.effect], a.desc)}
          </section>
        </div>
`;
  }

  // ---------------------------------------------------------------- 本棚

  private shelfCard(b: BookDef, carried: boolean, full: boolean): string {
    const d = this.game.data;
    const lv = this.game.bookLv(b.id);
    const spares = this.game.sparesOf(b.id);
    const skills =
      b.kind === 'tech'
        ? b.skills
            .map((id) => {
              const sk = SKILLS[id];
              const l = d.learned.includes(id);
              return l
                ? `<span class="sk on" title="${sk.name}（おぼえている）">${sk.icon}${sk.name}</span>`
                : `<span class="sk" title="Lv${sk.lv}でおぼえる">❔？？？</span>`;
            })
            .join('')
        : `<span class="sk ${lv >= 1 ? 'on' : ''}">${lv >= 1 ? this.bookEffect(b) : 'こうかなし（Lv0）'}</span>`;
    const btn = carried
      ? `<button class="sub" data-act="store" data-arg="${b.id}">本だなへ</button>`
      : `<button data-act="carry" data-arg="${b.id}" ${full ? 'disabled' : ''}>かばんへ</button>`;
    const name = `${b.name} <small class="blv">Lv${lv}/${bookMaxLv(b)}</small><span class="ktag ${b.kind}">${bookTag(b)}</span>${spares ? `<i class="spare">スペア${spares}</i>` : ''}`;
    return `<div class="bcard" style="--c:${b.color}">
      <div class="spine"></div>
      <div class="binfo"><div class="bname">${name}</div><div class="bskills">${skills}</div></div>
      <div class="bact">${btn}</div>
    </div>`;
  }

  showShelf() {
    const g = this.game;
    const d = g.data;
    const owned = BOOKS.filter((b) => d.books.includes(b.id));
    const bag = d.carried.map(bookById);
    const shelf = owned.filter((b) => !d.carried.includes(b.id));
    const full = bag.length >= MAX_CARRY;
    const bagHtml =
      bag.map((b) => this.shelfCard(b, true, full)).join('') +
      Array.from({ length: MAX_CARRY - bag.length }, () => '<div class="bcard empty">あき</div>').join('');
    // 未鑑定の本も本棚に並べる（正体が分かるまでかばんには入れられない）
    const unidHtml = d.cursed
      .map((c) => {
        const b = bookById(c.book);
        return `<div class="bcard cursed" style="--c:${UNIDENTIFIED_COLOR}">
      <div class="spine"></div>
      <div class="binfo"><div class="bname">${UNIDENTIFIED_NAME}<span class="ktag unid">わからない</span></div><div class="bskills"><span class="sk">${appraiseHint(b)}を かんじる</span></div></div>
      <div class="bact"><small class="unid-hint">道具屋で しらべる</small></div>
    </div>`;
      })
      .join('');
    const shelfHtml = shelf.length || unidHtml ? shelf.map((b) => this.shelfCard(b, false, full)).join('') + unidHtml : '<p class="note">本だなは 空っぽだ。</p>';
    this.open(
      'shelf',
      `<div class="panel shelf-panel">
        <div class="phead"><h2>📚 本だな</h2><button class="x" data-act="close">✕</button></div>
        <p class="note">持ち歩ける本は ${MAX_CARRY}さつまで。本だなにある本は 使えないよ。${d.cursed.length ? `<br>なぞの本は 道具屋で しらべてもらうと 使えるようになるよ。` : ''}</p>
        <div class="shelf-body">
          <section><h4>🎒 かばん（持ち歩く本）</h4>${bagHtml}</section>
          <section><h4>📚 本だな</h4>${shelfHtml}</section>
        </div>
      </div>`,
      (act, arg) => {
        if (act === 'close') return this.close();
        if (act === 'carry') g.carryBook(arg);
        else if (act === 'store') g.storeBook(arg);
        this.showShelf();
      },
    );
  }

  // ---------------------------------------------------------------- ボックス（わが家）

  /** わが家のボックス：装備していない武器・防具をしまっておき、ここで持ち替える。鉱石と魔物の素材も見られる（スキルブックと同じ、左に一覧・右に詳細） */
  showBox() {
    const mats = this.boxTab === 'mats';
    const tabBtn = (id: BoxTab, label: string) => `<button class="tab ${this.boxTab === id ? 'on' : ''}" data-act="tab" data-arg="${id}">${label}</button>`;
    const { list, detail } = mats ? this.boxMats() : this.boxEquip();
    this.open(
      'box',
      `<div class="panel book-panel box-panel">
        <div class="phead"><h2>📦 ボックス</h2><button class="x" data-act="close">✕</button></div>
        <div class="tabs">${tabBtn('equip', '🛡️ そうび')}${tabBtn('mats', '🪨 こうせき・そざい')}</div>
        ${mats ? '' : `<div class="bparams">${this.menuParams()}</div>`}
        <div class="book-body">
          <ul class="book-list">${list}</ul>
          <div class="book-detail">${detail}</div>
        </div>
      </div>`,
      (act, arg) => {
        if (act === 'close') return this.close();
        if (act === 'tab') {
          this.boxTab = arg === 'mats' ? 'mats' : 'equip';
          return this.showBox();
        }
        if (act === 'sel') {
          if (mats) this.boxMatSel = arg;
          else this.boxSel = arg;
        } else if (act === 'equip') this.boxSwap(arg);
        const scroll = this.modal.querySelector('.book-list')?.scrollTop ?? 0;
        this.showBox();
        const nl = this.modal.querySelector('.book-list');
        if (nl) nl.scrollTop = scroll;
      },
    );
  }

  /** ボックスで選んだ装備（"weapon:steel" など）に持ち替える */
  private boxSwap(key: string) {
    const g = this.game;
    const d = g.data;
    const [kind, id] = key.split(':');
    const k = kind === 'armor' ? 'armor' : 'weapon';
    const prev = k === 'weapon' ? weaponById(d.weapon) : armorById(d.armor);
    g.equip(k, id);
    const now = k === 'weapon' ? weaponById(d.weapon) : armorById(d.armor);
    if (now.id === id && prev.id !== id) this.log(`${eqName(now.name, g.plusOf(now.id))}を そうびし、${eqName(prev.name, g.plusOf(prev.id))}を ボックスにしまった。`);
  }

  /** ボックスの「装備」タブ：一覧と、選んだ品の詳細 */
  private boxEquip(): { list: string; detail: string } {
    const g = this.game;
    const d = g.data;
    const cw = weaponById(d.weapon);
    const ca = armorById(d.armor);
    const cwp = g.plusOf(cw.id);
    const cap = g.plusOf(ca.id);
    const boxW = WEAPONS.filter((x) => d.weapons.includes(x.id) && x.id !== d.weapon);
    const boxA = ARMORS.filter((x) => d.armors.includes(x.id) && x.id !== d.armor);

    // 一覧の並び（"weapon:id" / "armor:id"）。選んでいる品がなくなっていたら、しまってある最初の品を選ぶ
    const keys = [`weapon:${cw.id}`, `armor:${ca.id}`, ...boxW.map((x) => `weapon:${x.id}`), ...boxA.map((x) => `armor:${x.id}`)];
    if (!keys.includes(this.boxSel)) this.boxSel = keys[2] ?? keys[0];

    const item = (key: string, icon: string, name: string, plus: number, stat: string, worn: boolean) =>
      `<li class="${key === this.boxSel ? 'sel' : ''}" data-act="sel" data-arg="${key}">
          <span class="eqi">${icon}</span><span class="bn">${eqName(name, plus)}${worn ? '<i class="eqtag">そうび中</i>' : ''}</span><small>${stat}</small></li>`;
    const wItem = (x: WeaponDef, worn: boolean) => item(`weapon:${x.id}`, x.icon, x.name, g.plusOf(x.id), weaponStatText(x, g.plusOf(x.id)), worn);
    const aItem = (x: ArmorDef, worn: boolean) => item(`armor:${x.id}`, x.icon, x.name, g.plusOf(x.id), `ぼうぎょ +${armorDef(x, g.plusOf(x.id))}`, worn);
    const list =
      `<li class="group">いまの そうび</li>${wItem(cw, true)}${aItem(ca, true)}` +
      `<li class="group">📦 ぶき（${boxW.length}）</li>${boxW.map((x) => wItem(x, false)).join('') || '<li class="none">しまっている ぶきはない</li>'}` +
      `<li class="group">📦 ぼうぐ（${boxA.length}）</li>${boxA.map((x) => aItem(x, false)).join('') || '<li class="none">しまっている ぼうぐはない</li>'}`;

    return { list, detail: this.boxDetail(this.boxSel, cw, cwp, ca, cap) };
  }

  /** ボックスの「鉱石・素材」タブ：持っている鉱石と魔物の素材の一覧と、選んだ品の詳細 */
  private boxMats(): { list: string; detail: string } {
    const g = this.game;
    const ores = ORES.filter((x) => g.oreOf(x.id) > 0);
    const mats = MATS.filter((x) => g.matOf(x.id) > 0);
    const keys = [...ores.map((x) => `ore:${x.id}`), ...mats.map((x) => `mat:${x.id}`)];
    if (!keys.includes(this.boxMatSel)) this.boxMatSel = keys[0] ?? '';
    const item = (key: string, icon: string, name: string, n: number) =>
      `<li class="matrow ${key === this.boxMatSel ? 'sel' : ''}" data-act="sel" data-arg="${key}"><span class="eqi">${icon}</span><span class="bn">${name}</span><b class="num">×${n}</b></li>`;
    const list =
      `<li class="group">🪨 こうせき</li>${ores.map((x) => item(`ore:${x.id}`, x.icon, x.name, g.oreOf(x.id))).join('') || '<li class="none">こうせきを 持っていない</li>'}` +
      `<li class="group">🦴 まものの そざい</li>${mats.map((x) => item(`mat:${x.id}`, x.icon, x.name, g.matOf(x.id))).join('') || '<li class="none">そざいを 持っていない</li>'}`;
    const detail = this.boxMatSel
      ? this.boxMatDetail(this.boxMatSel)
      : '<p class="note">こうせきも そざいも まだ ないよ。こうせきは 光る岩や宝箱から、そざいは まものから 手に入るよ。</p>';
    return { list, detail };
  }

  /** ボックスの右側：選んだ鉱石・素材の数と、手に入れ方、使いみち */
  private boxMatDetail(key: string): string {
    const g = this.game;
    const d = g.data;
    const [kind, id] = key.split(':');
    const isOre = kind === 'ore';
    const x = isOre ? oreById(id) : matById(id);
    const have = isOre ? g.oreOf(x.id) : g.matOf(x.id);
    const from = isOre ? `きけんど${oreById(id).minFloor}以上の 光る岩・まもの・宝箱` : `${enemyDef(matById(id).enemy).name}を たおすと ときどき おとす`;
    const chip = (n: number) => `<span class="oreneed ${have >= n ? 'ok' : 'short'}">${x.icon} ${have}/${n}</span>`;
    const row = (icon: string, name: string, right: string, cls = '') => `<li class="${cls}"><span class="eqi">${icon}</span><span>${name}</span>${right}</li>`;

    const forge = isOre
      ? Array.from({ length: MAX_PLUS }, (_, p) => ({ p, need: forgeOre(p) }))
          .filter(({ need }) => need.ore.id === x.id)
          .map(({ p, need }) => row('⚒️', `そうびを +${p + 1} に きたえる`, chip(need.n)))
          .join('')
      : '';
    // 作り方をまだ教わっていない装備は名前を伏せる
    const craft = [...WEAPONS, ...ARMORS]
      .map((e) => ({ e, n: e.craft?.[isOre ? 'ores' : 'mats'][x.id] ?? 0 }))
      .filter(({ n }) => n > 0)
      .map(({ e, n }) => {
        if (d.weapons.includes(e.id) || d.armors.includes(e.id)) return row(e.icon, e.name, '<span class="done">つくった！</span>');
        if (d.maxFloor < e.minFloor) return row('❔', '？？？', `<span class="lock">きけんど${e.minFloor}に 行くと 作り方がわかる</span>`, 'locked');
        return row(e.icon, e.name, chip(n));
      })
      .join('');
    return `<div class="bhead" style="--c:${x.color[1]}">
              <h3><span class="eqi">${x.icon}</span>${x.name}<span class="blv">×${have}</span></h3>
              <p>${x.desc}</p>
              <p>とり方：${from}</p>
            </div>
            ${forge ? `<h4>そうびを きたえる</h4><ul class="matuse">${forge}</ul>` : ''}
            ${craft ? `<h4>そうびを つくる</h4><ul class="matuse">${craft}</ul>` : ''}`;
  }

  /** ボックスの右側：選んだ装備の詳細と、いまの装備との比べ */
  private boxDetail(key: string, cw: WeaponDef, cwp: number, ca: ArmorDef, cap: number): string {
    const g = this.game;
    const [kind, id] = key.split(':');
    const isW = kind === 'weapon';
    const x = isW ? weaponById(id) : armorById(id);
    const p = g.plusOf(x.id);
    const worn = x.id === (isW ? cw.id : ca.id);
    const stat = isW ? `${WEAPON_TYPE_ICON[(x as WeaponDef).type]} ${weaponStatText(x as WeaponDef, p)}` : `ぼうぎょ +${armorDef(x as ArmorDef, p)}`;
    const fx = isW ? (x as WeaponDef).effect && WEAPON_EFFECT_TEXT[(x as WeaponDef).effect!] : (x as ArmorDef).effect && ARMOR_EFFECT_TEXT[(x as ArmorDef).effect!];

    // いまの装備と比べたパラメタの増減と、武器の種類が変わるときに使える技の系統
    let cmp = '';
    if (!worn) {
      const gain: Partial<Record<Stat, number>> = {};
      if (isW) for (const k of STATS) gain[k] = weaponStat(x as WeaponDef, k, p) - weaponStat(cw, k, cwp);
      else gain.def = armorDef(x as ArmorDef, p) - armorDef(ca, cap);
      const chips = STATS.filter((k) => gain[k])
        .map((k) => `<span class="cmp ${gain[k]! > 0 ? 'up' : 'down'}">${STAT_NAME[k]} ${gain[k]! > 0 ? '+' : ''}${gain[k]}</span>`)
        .join('');
      const techOf = (t: WeaponType) => {
        const sc = (Object.keys(SCHOOL_WEAPON) as School[]).find((k) => SCHOOL_WEAPON[k] === t)!;
        return sc === 'magic' ? SCHOOL_NAME[sc] : `${SCHOOL_NAME[sc]}のわざ`;
      };
      const t = isW ? (x as WeaponDef).type : null;
      const swap = t && t !== cw.type ? `<span class="cmp swap">${WEAPON_TYPE_ICON[t]} ${techOf(t)}が 使える（${techOf(cw.type)}は 使えない）</span>` : '';
      const now = isW ? eqName(cw.name, cwp) : eqName(ca.name, cap);
      cmp = `<h4>いまの そうび（${now}）と くらべると</h4><div class="cmps">${chips || '<span class="cmp">のうりょくは 同じ</span>'}${swap}</div>`;
    }
    const act = worn ? '<span class="done">そうび中</span>' : `<button data-act="equip" data-arg="${key}">そうびする</button>`;
    return `<div class="bhead">
              <h3><span class="eqi">${x.icon}</span>${eqName(x.name, p)}<span class="blv">${isW ? 'ぶき' : 'ぼうぐ'}</span></h3>
              <p>${x.desc}</p>
              <div class="lvrow"><div class="estat">${stat}<span class="eplus">きたえ +${p} / ${MAX_PLUS}</span></div><div class="lvact">${act}</div></div>
              ${fx ? `<div class="efx">✨ ${fx}</div>` : ''}
            </div>
            ${cmp}`;
  }

  // ---------------------------------------------------------------- セール

  /** 値段の表示。セールで安くなっていれば元の値段に線を引く */
  private priceHtml(target: SaleTarget, base: number): string {
    const now = this.game.priceOf(target, base);
    return now < base ? `<s class="was">${base}</s> <b class="salep">${now}</b> G` : `${base} G`;
  }

  /** お店の上に出す今日のセールの知らせ */
  /** 取引画面の上に、今日のセールを別ウィンドウで添える（セールがない日はそのまま） */
  private withSale(shop: 'shop' | 'smithy', panel: string): string {
    const s = this.game.todaySale();
    if (!s) return panel;
    const win =
      s.shop === shop
        ? `<div class="salewin">🏷️ きょうだけ セール！ <b>${s.name}</b>が<b>${offText(s.off)}</b>！</div>`
        : `<div class="salewin other">🏷️ きょうは ${s.shop === 'shop' ? '道具屋' : 'ぶき・ぼうぐ屋'}で ${s.name}が ${offText(s.off)} らしい。</div>`;
    return `<div class="modal-stack">${win}${panel}</div>`;
  }

  // ---------------------------------------------------------------- 道具屋

  showShop() {
    if (this.game.meetHeart('shop', () => this.showShop())) return;
    const g = this.game;
    const d = g.data;
    const items = [
      { id: 'potion', icon: '🧪', name: 'かいふく薬', desc: 'HPを 50 かいふく。[Q]でつかう', price: 30, have: d.potions },
      { id: 'ether', icon: '💧', name: 'エーテル', desc: 'MPを 50 かいふく。[R]でつかう', price: 40, have: d.ethers },
    ];
    const itemRows = items
      .map(
        (it) => `<div class="srow">
          <div class="sicon">${it.icon}</div>
          <div class="sinfo"><div class="sname">${it.name} <small>もち数 ${it.have}</small></div><div class="sdesc">${it.desc}</div></div>
          <div class="sact"><button data-act="buy" data-arg="${it.id}" ${d.gold >= g.priceOf('item', it.price) ? '' : 'disabled'}>${this.priceHtml('item', it.price)}</button></div>
        </div>`,
      )
      .join('');
    const bookRow = (b: BookDef) => {
      const owned = d.books.includes(b.id);
      const locked = d.maxFloor < b.minFloor;
      const act = owned
        ? '<span class="done">もっている</span>'
        : !canRead(d)
        ? '<span class="lock">いまの あなたには<br>読めない</span>'
        : locked
          ? `<span class="lock">きけんど${b.minFloor}に<br>行くと 入る</span>`
          : `<button data-act="buybook" data-arg="${b.id}" ${d.gold >= g.priceOf('book', b.price) ? '' : 'disabled'}>${this.priceHtml('book', b.price)}</button>`;
      return `<div class="srow ${owned ? 'learned' : ''}">
          <div class="sicon book" style="--c:${b.color}">📕</div>
          <div class="sinfo"><div class="sname">${b.name}<span class="ktag ${b.kind}">${bookTag(b)}</span></div><div class="sdesc">${b.desc}<br><small>${b.kind === 'tech' ? 'わざ' : 'こうか'}: ${locked ? '？？？' : bookSummary(b)}</small></div></div>
          <div class="sact">${act}</div>
        </div>`;
    };
    const shopBooks = BOOKS.filter((b) => b.source === 'shop');
    const bookRows = (kind: BookKind) =>
      shopBooks
        .filter((b) => b.kind === kind)
        .sort((a, b) => a.tier - b.tier)
        .map(bookRow)
        .join('');
    const tabBtn = (id: ShopTab, label: string) => `<button class="tab ${this.shopTab === id ? 'on' : ''}" data-act="tab" data-arg="${id}">${label}</button>`;
    const tabs = `<div class="tabs">${tabBtn('buy', '🛒 かう')}${tabBtn('sell', '💰 本を売る')}${tabBtn('appraise', `🔍 本しらべ${d.cursed.length ? ` (${d.cursed.length})` : ''}`)}</div>`;
    const buyList = `
          <h4>どうぐ</h4>${itemRows}
          <h4>わざの書</h4>${bookRows('tech')}
          <h4>のうりょくの書</h4>${bookRows('stat')}
          <p class="note">上級や 二だんの本は 宝箱で 見つかるよ。宝箱の本は「本しらべ」で しらべると 使える。</p>`;
    const sellRow = (b: BookDef) => {
      const price = sellPrice(b);
      const lv = g.bookLv(b.id);
      const spares = g.sparesOf(b.id);
      const sp = spSpent(lv);
      const where = d.carried.includes(b.id) ? '🎒 かばん' : '📚 本だな';
      const confirm = (key: string, label: string) =>
        this.sellConfirm === key ? `<button class="danger" data-act="sell" data-arg="${key}">ほんとうに 売る？<br><small>${price} G</small></button>` : `<button data-act="ask" data-arg="${key}">${label}<br><small>${price} G</small></button>`;
      let act: string;
      if (price <= 0) act = '<span class="lock">さいしょの本なので<br>売れない</span>';
      else {
        act = '';
        if (spares > 0) act += `<button data-act="sellspare" data-arg="${b.id}">スペアを売る<br><small>${price} G</small></button>`;
        act += confirm(`main:${b.id}`, spares > 0 ? '使ってる本を売る' : '売る');
      }
      const note =
        price <= 0
          ? ''
          : spares > 0
            ? `スペアが ${spares}さつ ある。スペアを売っても 今の本は そのまま。`
            : `${lv > 0 ? `使った <b>SP ${sp}</b> が もどり、` : ''}${b.kind === 'tech' ? 'おぼえた わざは わすれる' : 'この本の こうかは なくなる'}。`;
      return `<div class="srow sell">
          <div class="sicon book" style="--c:${b.color}">📕</div>
          <div class="sinfo"><div class="sname">${b.name}<span class="ktag ${b.kind}">${bookTag(b)}</span>${spares ? `<i class="spare">スペア${spares}</i>` : ''}</div><div class="sdesc">Lv${lv}/${bookMaxLv(b)}・${where}<br><small>${note}</small></div></div>
          <div class="sact sellact">${act}</div>
        </div>`;
    };
    const owned = BOOKS.filter((b) => d.books.includes(b.id));
    const sellList = `
          <p class="note">おみせの本は 半額、宝箱の本は のうりょく 300 G・わざ 500 G。売った本は また手に入る。</p>
          ${[...owned.filter((b) => g.sparesOf(b.id) > 0), ...owned.filter((b) => g.sparesOf(b.id) === 0)].map(sellRow).join('')}
          ${d.cursed.length ? `<p class="note">なぞの本（${d.cursed.length}さつ）は「本しらべ」で しらべてから 売ろう。</p>` : ''}`;
    this.open(
      'shop',
      this.withSale('shop', `<div class="panel shop-panel">
        <div class="phead"><h2>🏪 道具屋</h2><div class="pstats"><span>お金 <b>${d.gold}</b> G</span></div><button class="x" data-act="close">✕</button></div>
        <p class="npc">${brLines(SHOP_TALK[this.shopTab])}</p>
        ${this.townFolk('shop')}
        ${tabs}
        <div class="shop-list">${this.shopTab === 'buy' ? buyList : this.shopTab === 'sell' ? sellList : this.appraiseList()}
        </div>
      </div>`),
      (act, arg) => {
        if (act === 'close') {
          this.shopTab = 'buy';
          this.sellConfirm = '';
          this.revealed = '';
          return this.close();
        }
        if (act === 'request') return this.finishRequest(arg, () => this.showShop());
        const prev = this.sellConfirm;
        this.sellConfirm = '';
        if (act === 'tab') {
          this.shopTab = arg === 'sell' || arg === 'appraise' ? arg : 'buy';
          this.revealed = '';
        } else if (act === 'appraise') this.appraise(Number(arg));
        else if (act === 'buy') g.buyItem(arg === 'ether' ? 'ether' : 'potion');
        else if (act === 'buybook') g.buyBook(arg);
        else if (act === 'sellspare') g.sellSpare(arg);
        else if (act === 'ask') this.sellConfirm = arg;
        else if (act === 'sell' && prev === arg) g.sellBook(arg.replace(/^main:/, ''));
        const scroll = this.modal.querySelector('.shop-list')?.scrollTop ?? 0;
        this.showShop();
        const nl = this.modal.querySelector('.shop-list');
        if (nl && act !== 'tab') nl.scrollTop = scroll;
      },
    );
  }

  // ---------------------------------------------------------------- 武器防具屋

  private smithyTab: SmithyTab = 'shop';
  /** 装備を売るときの確認中の品（"weapon:steel" など） */
  private eqConfirm = '';

  /** 武器防具屋。売り場・鍛冶場・買い取りのタブがある。forged は直前に鍛えた品（光らせる） */
  showSmithy(tab?: SmithyTab, forged?: string) {
    if (this.game.meetHeart('smith', () => this.showSmithy())) return;
    if (tab) this.smithyTab = tab;
    const g = this.game;
    const d = g.data;
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    const defTxt = (v: number) => `ぼうぎょ +${v}`;
    const w = weaponById(d.weapon);
    const a = armorById(d.armor);
    const wp = g.plusOf(w.id);
    const ap = g.plusOf(a.id);
    const eqnow = `<div class="eqnow"><span>そうび中</span><b>${w.icon} ${eqName(w.name, wp)}</b><small>${weaponStatText(w, wp)}${w.effect ? `・${WEAPON_EFFECT_TEXT[w.effect]}` : ''}</small><b>${a.icon} ${eqName(a.name, ap)}</b><small>${defTxt(armorDef(a, ap))}${a.effect ? `・${ARMOR_EFFECT_TEXT[a.effect]}` : ''}（いまの ダメージ -${pct(1 - damageRate(g.stat('def')))}）</small></div>`;
    const tabBtn = (id: SmithyTab, label: string) => `<button class="tab ${this.smithyTab === id ? 'on' : ''}" data-act="tab" data-arg="${id}">${label}</button>`;
    const tabs = `<div class="tabs">${tabBtn('shop', '🛒 かう')}${tabBtn('forge', '🔨 きたえる')}${tabBtn('craft', '🔧 つくる')}${tabBtn('sell', '💰 売る')}</div>`;

    type Item = { kind: 'weapon' | 'armor'; id: string; icon: string; name: string; desc: string; price: number; minFloor: number; craft?: Recipe; fx?: string; stat: (plus: number) => string };
    const items: Item[] = [
      ...WEAPONS.map((x) => ({ ...x, kind: 'weapon' as const, fx: x.effect && WEAPON_EFFECT_TEXT[x.effect], stat: (p: number) => weaponStatText(x, p) })),
      ...ARMORS.map((x) => ({ ...x, kind: 'armor' as const, fx: x.effect && ARMOR_EFFECT_TEXT[x.effect], stat: (p: number) => defTxt(armorDef(x, p)) })),
    ];
    const owns = (it: Item) => (it.kind === 'weapon' ? d.weapons : d.armors).includes(it.id);
    const wears = (it: Item) => (it.kind === 'weapon' ? d.weapon : d.armor) === it.id;

    let npc: string;
    let section: (kind: 'weapon' | 'armor') => string;
    if (this.smithyTab === 'shop') {
      npc = 'おやかた「けんのわざは けん、まほうは つえ、たてのわざは たてを もっていけよ。かった品は、その場で つけていきな。はずした品は、家のボックスに おくるぜ。」';
      section = (kind) =>
        items
          .filter((it) => it.kind === kind && !it.craft)
          .map((it) => {
            const owned = owns(it);
            const equipped = wears(it);
            const locked = d.maxFloor < it.minFloor;
            const plus = g.plusOf(it.id);
            const act = equipped
              ? '<span class="done">そうび中</span>'
              : owned
                ? '<span class="done">📦 ボックスにある</span>'
                : locked
                  ? `<span class="lock">きけんど${it.minFloor}から<br>かえる</span>`
                  : `<button data-act="buyeq" data-arg="${it.kind}:${it.id}" ${d.gold >= g.priceOf(it.kind, it.price) ? '' : 'disabled'}>${this.priceHtml(it.kind, it.price)}</button>`;
            return `<div class="srow ${equipped ? 'equipped' : ''}">
              <div class="sicon">${locked ? '❔' : it.icon}</div>
              <div class="sinfo"><div class="sname">${locked ? '？？？' : eqName(it.name, plus)}<span class="eqstat">${it.stat(plus)}</span></div><div class="sdesc">${locked ? 'うでのいい しょくにんが、いま 作っているところだ。' : it.desc}</div></div>
              <div class="sact">${act}</div>
            </div>`;
          })
          .join('');
    } else if (this.smithyTab === 'craft') {
      npc = 'おやかた「まものの ざいりょうと 石を もってきな。店には おけない、とくべつな そうびを 作ってやる。」';
      const chip = (icon: string, name: string, have: number, n: number) => `<span class="oreneed ${have >= n ? 'ok' : 'short'}">${icon} ${name} ${have}/${n}</span>`;
      section = (kind) =>
        items
              .filter((it) => it.kind === kind && it.craft)
              .map((it) => {
                const r = it.craft!;
                const locked = d.maxFloor < it.minFloor;
                const plus = g.plusOf(it.id);
                const needs = [
                  ...Object.entries(r.mats).map(([id, n]) => chip(matById(id).icon, matById(id).name, g.matOf(id), n)),
                  ...Object.entries(r.ores).map(([id, n]) => chip(oreById(id).icon, oreById(id).name, g.oreOf(id), n)),
                ].join('');
                const act = wears(it)
                  ? '<span class="done">そうび中</span>'
                  : owns(it)
                    ? '<span class="done">📦 ボックスにある</span>'
                    : locked
                      ? `<span class="lock">きけんど${it.minFloor}から<br>作れる</span>`
                      : `<button data-act="craft" data-arg="${it.kind}:${it.id}" ${g.canCraft(r) ? '' : 'disabled'}>作る<br><small>${this.priceHtml('craft', r.gold)}</small></button>`;
                const body = locked
                  ? '<div class="sdesc">おやかた「こいつの 作り方は、もっと あぶない かいを 見てからだな。」</div>'
                  : `<div class="sdesc">${it.desc}<br><span class="eqfx">✨ ${it.fx ?? ''}</span>${owns(it) ? '' : `<div class="recipe">${needs}</div>`}</div>`;
                return `<div class="srow craft-row ${wears(it) ? 'equipped' : ''} ${forged === `${it.kind}:${it.id}` ? 'forged' : ''}">
              <div class="sicon">${locked ? '❔' : it.icon}</div>
              <div class="sinfo"><div class="sname">${locked ? '？？？' : eqName(it.name, plus)}<span class="eqstat">${it.stat(plus)}</span></div>${body}</div>
              <div class="sact">${act}</div>
            </div>`;
              })
              .join('');
    } else if (this.smithyTab === 'sell') {
      npc = 'おやかた「つかわなくなった そうびかい？ きたえた分の 代金も、半分なら おまけしてやるよ。」';
      section = (kind) =>
        items
          .filter((it) => it.kind === kind && owns(it))
          .map((it) => {
            const plus = g.plusOf(it.id);
            const price = eqSellPrice(it.price, plus);
            const key = `${it.kind}:${it.id}`;
            let act: string;
            let note: string;
            if (price <= 0) {
              act = '<span class="lock">さいしょの 品なので<br>売れない</span>';
              note = '';
            } else if (wears(it)) {
              act = '<span class="lock">そうび中なので<br>売れない</span>';
              note = '家のボックスで ほかの そうびに もちかえると 売れる。';
            } else {
              act =
                this.eqConfirm === key
                  ? `<button class="danger" data-act="sell" data-arg="${key}">ほんとうに 売る？<br><small>${price} G</small></button>`
                  : `<button data-act="ask" data-arg="${key}">売る<br><small>${price} G</small></button>`;
              note = plus > 0 ? `売ると きたえた分（+${plus}）は なくなる。つかった 石は もどらない。` : it.craft ? '売っても、ざいりょうが あれば また作れる。' : '売っても、また 売り場で かえる。';
            }
            return `<div class="srow sell ${wears(it) ? 'equipped' : ''}">
              <div class="sicon">${it.icon}</div>
              <div class="sinfo"><div class="sname">${eqName(it.name, plus)}${wears(it) ? '<span class="eqtag">そうび中</span>' : ''}<span class="eqstat">${it.stat(plus)}</span></div><div class="sdesc"><small>${note}</small></div></div>
              <div class="sact sellact">${act}</div>
            </div>`;
          })
          .join('');
    } else {
      npc = `おやかた「ダンジョンで ほった 石を もってきな。てつなら +2、まほうぎんなら +4、ほのおの石なら +${MAX_PLUS} まで きたえてやる。」`;
      section = (kind) =>
        items
          .filter((it) => it.kind === kind && owns(it))
          .map((it) => {
            const plus = g.plusOf(it.id);
            const max = plus >= MAX_PLUS;
            const base = forgeCost(it.price, plus);
            const cost = g.priceOf('forge', base);
            const need = forgeOre(plus);
            const have = g.oreOf(need.ore.id);
            const enough = have >= need.n;
            const pips = '★'.repeat(plus) + '☆'.repeat(MAX_PLUS - plus);
            const stat = max
              ? it.stat(plus)
              : `${it.stat(plus)} → <b>${it.stat(plus + 1)}</b><span class="oreneed ${enough ? 'ok' : 'short'}">${need.ore.icon} ${need.ore.name} ${have}/${need.n}</span>`;
            const act = max
              ? '<span class="done">さいだいまで<br>きたえた</span>'
              : `<button data-act="forge" data-arg="${it.kind}:${it.id}" ${d.gold >= cost && enough ? '' : 'disabled'}>きたえる <small>${this.priceHtml('forge', base)}</small></button>`;
            const key = `${it.kind}:${it.id}`;
            return `<div class="srow forge-row ${wears(it) ? 'equipped' : ''} ${forged === key ? 'forged' : ''}">
              <div class="sicon">${it.icon}</div>
              <div class="sinfo"><div class="sname">${eqName(it.name, plus)}${wears(it) ? '<span class="eqtag">そうび中</span>' : ''}<span class="pips">${pips}</span></div><div class="sdesc">${stat}</div></div>
              <div class="sact">${act}</div>
            </div>`;
          })
          .join('');
    }

    this.open(
      'smithy',
      this.withSale('smithy', `<div class="panel shop-panel">
        <div class="phead"><h2>⚒️ ぶき・ぼうぐ屋</h2><div class="pstats"><span>もち金 <b>${d.gold}</b> G</span></div><button class="x" data-act="close">✕</button></div>
        ${tabs}
        <p class="npc">${brLines(npc)}</p>
        ${this.townFolk('smith')}
        ${eqnow}
        ${this.smithyTab === 'sell' ? '<p class="note">買いとりねは、売り場の ねだんと きたえた代金の 半分。そうび中の 品は 売れない。</p>' : ''}
        ${this.smithyTab === 'forge' || this.smithyTab === 'craft' ? `<div class="orebag"><span>石</span>${ORES.map((o) => `<b class="${g.oreOf(o.id) > 0 ? '' : 'none'}">${o.icon} ${o.name} ×${g.oreOf(o.id)}</b>`).join('')}</div>` : ''}
        ${this.smithyTab === 'craft' ? `<div class="orebag mats"><span>まものの ざいりょう</span>${MATS.map((m) => `<b class="${g.matOf(m.id) > 0 ? '' : 'none'}">${m.icon} ${m.name} ×${g.matOf(m.id)}</b>`).join('')}</div>` : ''}
        <div class="shop-list">
          ${this.smithyTab === 'craft' ? `<h4>作れる ぶき</h4>${section('weapon')}<h4>作れる ぼうぐ</h4>${section('armor')}` : `<h4>ぶき</h4>${section('weapon')}
          <h4>ぼうぐ</h4>${section('armor')}`}
        </div>
      </div>`),
      (act, arg) => {
        if (act === 'request') return this.finishRequest(arg, () => this.showSmithy());
        const prev = this.eqConfirm;
        this.eqConfirm = '';
        if (act === 'close') return this.close();
        if (act === 'tab') return this.showSmithy(arg === 'forge' || arg === 'sell' || arg === 'craft' ? arg : 'shop');
        const [kind, id] = arg.split(':');
        const k = kind === 'armor' ? 'armor' : 'weapon';
        let forgedNow: string | undefined;
        if (act === 'buyeq') g.buyEquip(k, id);
        else if (act === 'forge' && g.forge(k, id)) forgedNow = arg;
        else if (act === 'craft' && g.craftEquip(k, id)) forgedNow = arg;
        else if (act === 'ask') this.eqConfirm = arg;
        else if (act === 'sell' && prev === arg) g.sellEquip(k, id);
        const scroll = this.modal.querySelector('.shop-list')?.scrollTop ?? 0;
        this.showSmithy(undefined, forgedNow);
        const nl = this.modal.querySelector('.shop-list');
        if (nl) nl.scrollTop = scroll;
      },
    );
  }

  // ---------------------------------------------------------------- 道具屋の鑑定

  /** 道具屋の「本しらべ」タブの中身 */
  private appraiseList(): string {
    const d = this.game.data;
    const rows = d.cursed
      .map((c) => {
        const b = bookById(c.book);
        const price = appraisePrice(b);
        return `<div class="srow unid">
          <div class="sicon book" style="--c:${UNIDENTIFIED_COLOR}">📕</div>
          <div class="sinfo"><div class="sname">${UNIDENTIFIED_NAME}<span class="ktag unid">しょうたい不明</span></div><div class="sdesc"><span class="cpow ${b.kind}">${appraiseHint(b)}</span>が ひめられて いそうだ。</div></div>
          <div class="sact"><button data-act="appraise" data-arg="${c.no}" ${d.gold >= price ? '' : 'disabled'}>しらべる<br><small>${price} G</small></button></div>
        </div>`;
      })
      .join('');
    const rb = this.revealed ? bookById(this.revealed) : null;
    const reveal = rb
      ? `<div class="reveal" style="--c:${rb.color}">
          <div class="rlbl">🔍 しらべおわった！ 本の しょうたいは…</div>
          <div class="srow learned">
            <div class="sicon book" style="--c:${rb.color}">📗</div>
            <div class="sinfo"><div class="sname">${rb.name}<span class="ktag ${rb.kind}">${bookTag(rb)}</span></div><div class="sdesc">${rb.desc}<br><small>${rb.kind === 'tech' ? 'わざ' : 'こうか'}: ${
              rb.kind === 'tech'
                ? rb.skills.map((s) => `Lv${SKILLS[s].lv} ${d.learned.includes(s) ? `${SKILLS[s].icon}${SKILLS[s].name}` : '❔？？？'}`).join('・')
                : bookSummary(rb)
            }</small></div></div>
          </div>
          <p class="note">${this.revealedSpare ? `もう もっている 本なので <b>スペア</b>に なった。「売る」タブで ${sellPrice(rb)} G で 売れる。` : 'Lv0から はじまる。スキルブック [K] で SPを つかって レベルを 上げよう。'}</p>
        </div>`
      : '';
    return `
          ${reveal}
          <h4>なぞの本</h4>
          ${rows || '<p class="note">なぞの本は もっていない。ダンジョンの たからばこで 見つけたら、ここへ もってこよう。</p>'}`;
  }

  /** 未鑑定の本（通し番号 no）を鑑定し、正体を見せる */
  private appraise(no: number) {
    const d = this.game.data;
    const c = d.cursed.find((x) => x.no === no);
    const spare = !!c && d.books.includes(c.book);
    const id = this.game.appraiseBook(no);
    if (id) {
      this.revealed = id;
      this.revealedSpare = spare;
    }
  }

  // ---------------------------------------------------------------- 神殿

  showTemple() {
    if (this.game.meetHeart('priest', () => this.showTemple())) return;
    const g = this.game;
    const d = g.data;
    const cost = spCost(d.spBought);
    const ready = d.exp >= cost;
    const got = this.templeGot
      ? `<div class="reveal" style="--c:#f0d878"><div class="rlbl">✨ おいのりが とどき、SP +${this.templeGot} を もらった！</div><p class="note">スキルブック [K] で SPを つかって 本の レベルを 上げよう。</p></div>`
      : '';
    this.open(
      'temple',
      `<div class="panel shop-panel temple-panel">
        <div class="phead"><h2>⛪ しんでん</h2><div class="pstats"><span>SP <b class="spv">${d.sp}</b></span><span>EXP <b>${d.exp}</b></span></div><button class="x" data-act="close">✕</button></div>
        <p class="npc">${brLines('しんかん「よく 帰ってきましたね。EXPを ささげて おいのりすれば、SPが もらえますよ。……ししょうは、おくの へやで しずかに ねむって おられます。」')}</p>
        ${this.townFolk('priest')}
        <div class="shop-list">
          ${got}
          <h4>EXPを SPに かえる</h4>
          <div class="srow">
            <div class="sicon">🙏</div>
            <div class="sinfo"><div class="sname">おいのりする</div><div class="sdesc">EXP ${cost} で SP +1 を もらう。<br><small>${ready ? 'おいのり できる。' : `あと EXP ${cost - d.exp} ひつよう。`}</small></div></div>
            <div class="sact sellact">
              <button data-act="convert" ${ready ? '' : 'disabled'}>いのる<br><small>EXP ${cost} → SP +1</small></button>
              <button data-act="convertall" ${ready ? '' : 'disabled'}>できるぶん ぜんぶ</button>
            </div>
          </div>
          <p class="note">EXPは てきを たおすと ふえる。SPに かえるたびに、つぎに ひつような EXPは ふえていく。</p>
        </div>
      </div>`,
      (act, arg) => {
        if (act === 'close') {
          this.templeGot = 0;
          return this.close();
        }
        if (act === 'request') return this.finishRequest(arg, () => this.showTemple());
        if (act === 'convert' || act === 'convertall') {
          this.templeGot = g.convertExp(act === 'convertall');
          if (this.templeGot > 0) playSe('blessing');
        }
        this.showTemple();
      },
    );
  }

  // ---------------------------------------------------------------- 銀行

  /** 銀行の窓口でのやりとり（直前に預けた／引き出した額） */
  private bankMsg = '';

  showBank() {
    if (this.game.meetHeart('banker', () => this.showBank())) return;
    const g = this.game;
    const d = g.data;
    const amounts = [100, 1000];
    const btn = (act: string, n: number, have: number, label: string) =>
      `<button data-act="${act}" data-arg="${n}" ${have > 0 ? '' : 'disabled'}>${label}</button>`;
    const row = (act: 'deposit' | 'withdraw', have: number) =>
      amounts.map((n) => btn(act, n, have >= n ? 1 : 0, `${n} G`)).join('') + btn(act, Infinity, have, `全部<br><small>${have} G</small>`);
    const next = bankInterest(d.bank);
    this.open(
      'bank',
      `<div class="panel bank-panel">
        <div class="phead"><h2>🏦 ぎんこう</h2><button class="x" data-act="close">✕</button></div>
        <p class="npc">${brLines('ぎんこう員「いらっしゃいませ。あずけた ゴールドには、ダンジョンで かいだんを おりるたびに、りそくが つきます。」')}</p>
        ${this.townFolk('banker')}
        <div class="bank-sum">
          <div class="bcell safe"><div class="blbl">あずけた お金</div><div class="bval">${d.bank} G</div><div class="bsub">りそくが つく</div></div>
          <div class="bcell"><div class="blbl">もち金</div><div class="bval">${d.gold} G</div><div class="bsub">かいものに つかう</div></div>
        </div>
        ${this.bankMsg ? `<p class="bank-msg">${this.bankMsg}</p>` : ''}
        <div class="bank-ops">
          <div class="bop"><h4>あずける</h4><div class="bbtns">${row('deposit', d.gold)}</div></div>
          <div class="bop"><h4>ひきだす</h4><div class="bbtns">${row('withdraw', d.bank)}</div></div>
        </div>
        <p class="note">りそく：ダンジョンで かいだんを 1つ おりるたびに、あずけた お金の ${Math.round(BANK_RATE * 100)}%（1かい ${BANK_INTEREST_CAP} G まで）が ふえる。${next > 0 ? `いまなら 1かい <b>${next} G</b>。` : ''}<br>かいものは もち金でしか できない。てすうりょうは 0 G。</p>
      </div>`,
      (act, arg) => {
        if (act === 'close') {
          this.bankMsg = '';
          return this.close();
        }
        if (act === 'request') return this.finishRequest(arg, () => this.showBank());
        if (act === 'deposit') {
          const n = g.deposit(Number(arg));
          if (n > 0) this.bankMsg = `${n} G を あずかりました。`;
        } else if (act === 'withdraw') {
          const n = g.withdraw(Number(arg));
          if (n > 0) this.bankMsg = `${n} G を おわたしします。`;
        }
        this.showBank();
      },
    );
  }

  // ---------------------------------------------------------------- 町の人

  /** 町の人のひとこと（物語の進み具合で変わる）と、頼みごと */
  private townFolk(npc: RequestNpc): string {
    const d = this.game.data;
    const line = townLine(d, npc);
    const r = openRequest(d, npc);
    const talk = line ? `<p class="npc story">${brLines(line)}</p>` : '';
    if (!r) return talk;
    const needs = requestNeeds(d, r)
      .map((n) => `<b class="${n.have >= n.need ? 'ok' : ''}">${n.icon} ${n.name} ${Math.min(n.have, n.need)} / ${n.need}</b>`)
      .join('');
    return `${talk}
        <div class="reqbox">
          <div class="rqinfo"><div class="rqname">🤝 おねがい「${r.title}」</div><div class="rqask">${brLines(`${REQUEST_NPC_NAME[npc]}「${r.ask}」`)}</div><div class="rqneed">${needs}<span>おれい：📖 スキルブック</span></div></div>
          <button data-act="request" data-arg="${r.id}" ${requestReady(d, r) ? '' : 'disabled'}>${r.bank && !r.mats ? '見せる' : 'わたす'}</button>
        </div>`;
  }

  /** 頼みごとをかなえて、お礼の会話を見せる。終わると back で元の画面に戻る */
  private finishRequest(id: string, back: () => void) {
    const r = this.game.finishRequest(id);
    if (r) this.showTalk(r.thanks, back);
    else back();
  }

  // ---------------------------------------------------------------- 遺跡の入口

  /** 古代遺跡の入口。ランクB になるまではギルドに封鎖されている */
  showEntrance() {
    const d = this.game.data;
    if (d.rank < RUINS.rank) {
      this.open(
        'entrance',
        `<div class="panel small-panel">
          <h2>🏛️ 古いいせき</h2>
          <p class="npc">入口には てつの さくが あり、<br>ギルドの ふだが はられている。<br>「ランク${rankDef(RUINS.rank).name} 以上の ハンターだけ 入れる」</p>
          <p class="note">ハンターギルドで ランクを 上げよう。（いまは ランク ${rankDef(d.rank).name}）</p>
          <div class="btns"><button data-act="close">もどる</button></div>
        </div>`,
        () => this.close(),
      );
      return;
    }
    const reached = d.reached[RUINS.id] ?? 0;
    const btns = [1, ...(RUINS.checkpoints ?? [])]
      .filter((f) => f === 1 || reached >= f)
      .map((f) => `<button data-act="go" data-arg="${f}">地下 ${f} かいから<small class="dep">（きけんど ${RUINS.depths[f - 1]}）</small></button>`)
      .join('');
    this.open(
      'entrance',
      `<div class="panel small-panel">
        <h2>🏛️ 古いいせき</h2>
        <p class="npc">つめたい 空気が ながれてくる…。</p>
        <p class="note">ついた かい: ${reached > 0 ? `地下 ${reached} かい` : 'なし'}（地下${(RUINS.checkpoints ?? []).join('かい・')}かいに つくと、そこから はじめられる）</p>
        ${this.bountyNote()}
        <div class="btns col">${btns}<button data-act="close" class="sub">やめる</button></div>
      </div>`,
      (act, arg) => {
        this.close();
        if (act === 'go') this.game.enterRuins(Number(arg));
      },
    );
  }

  /** 遺跡の入口に出す、ボスたいじの知らせ */
  private bountyNote(): string {
    const b = this.game.data.bounty;
    const boss = b && ruinBossById(b.boss);
    if (!b || !boss || !b.accepted) return '';
    return b.done
      ? `<p class="note bounty-note">📜 ボスたいじの ${boss.name}を たおした！ ギルドへ ほうこくしよう。</p>`
      : `<p class="note bounty-note">📜 ボスたいじ：<b>${boss.icon} ${boss.name}</b> が <b>地下 ${b.floor} かい</b>に いる。</p>`;
  }

  /** ギルドで討伐依頼の報酬を受け取ったときの知らせ（一度出したら消す） */
  private bountyMsg = '';

  // ---------------------------------------------------------------- ハンターギルド

  showGuild() {
    if (this.game.meetHeart('clerk', () => this.showGuild())) return;
    // 昇格してはじめて来たときは、まずお祝い
    if (this.game.takePromotionGreeting()) return this.showCongrats();
    const g = this.game;
    const d = g.data;
    // 依頼板に新しい討伐依頼が出る（受注するまでボスは遺跡に現れない）
    g.postBounty();
    const r = rankDef(d.rank);
    const trial = trialFor(d.rank);
    const req = trial?.requires ? dungeonById(trial.requires) : undefined;
    const halted = !!trial && !inPrologue(d) && !g.canDepart(trial.id);
    const ready = !!trial && !halted && (!req || d.conquered.includes(req.id));
    const next = trial
      ? ready
        ? `<b>ランクアップテスト</b>を うけられる！ ごうかくすれば ランク ${rankDef(d.rank + 1).name}。`
        : halted
        ? 'コレクター団の さわぎで、テストは おやすみ中。'
        : `『${req?.name}』を クリアすると、ランク ${rankDef(d.rank + 1).name} の テストを うけられる。`
      : d.rank === RANK_B
        ? '古いいせきに 入れる。いちばん おくへ いけば、でんせつの S ランクだ。'
        : '古いいせきの おくまで ついた、ギルドの ほこり。';
    const ladder = RANKS.map(
      (x, i) => `<span class="${i < d.rank ? 'past' : i === d.rank ? 'cur' : ''}" style="--rc:${x.color}">${x.name}</span>`,
    ).join('<i>›</i>');
    const range = (x: DungeonDef) => {
      const lo = Math.min(...x.depths);
      const hi = Math.max(...x.depths);
      return lo === hi ? `きけんど ${lo}` : `きけんど ${lo}〜${hi}`;
    };
    const rows = FIELD_DUNGEONS.map((x) => {
      const open = d.rank >= x.rank;
      const done = d.conquered.includes(x.id);
      const reached = d.reached[x.id] ?? 0;
      const act = !open
        ? `<span class="lock">ランク${rankDef(x.rank).name}で<br>いける</span>`
        : !g.canDepart(x.id)
        ? '<span class="lock">わざが ないと<br>まだ 入れない</span>'
        : x.from === 'ruin'
          ? '<span class="lock">町の いせきの<br>入口から</span>'
          : `<button data-act="go" data-arg="${x.id}">出発</button>`;
      return `<div class="srow dg ${open ? '' : 'locked'}">
        <div class="sicon">${open ? x.icon : '🔒'}</div>
        <div class="sinfo">
          <div class="sname">${x.name}<span class="rtag" style="--rc:${rankDef(x.rank).color}">ランク${rankDef(x.rank).name}</span>${done ? '<span class="dtag">クリア</span>' : ''}</div>
          <div class="sdesc">${x.desc}<br><small>全${x.depths.length}かい・${range(x)}${reached ? `・ついた 地下${reached}かい` : ''}${x.reward && open ? `・クリアの たからばこ ${done ? Math.round(x.reward / 2) : x.reward} G` : ''}</small></div>
        </div>
        <div class="sact">${act}</div>
      </div>`;
    }).join('');
    const trialRow = trial
      ? `<h4>ランクアップテスト</h4>
        <div class="srow dg trial ${ready ? 'ready' : 'locked'}">
          <div class="sicon">${trial.icon}</div>
          <div class="sinfo">
            <div class="sname">${trial.name}<span class="rtag" style="--rc:${rankDef(d.rank + 1).color}">→ ランク${rankDef(d.rank + 1).name}</span></div>
            <div class="sdesc">${trial.desc}<br><small>全${trial.depths.length}かい・${range(trial)}・さいごの かいで ボスと たたかう（とちゅうで 町へ もどれば やり直せる）</small></div>
          </div>
          <div class="sact">${ready ? `<button data-act="go" data-arg="${trial.id}">テストを うける</button>` : halted ? '<span class="lock">団の さわぎで<br>おやすみ中</span>' : `<span class="lock">『${req?.name}』<br>クリアで うけられる</span>`}</div>
        </div>`
      : '';
    const prologue = inPrologue(d);
    const storyRow = DUNGEONS.filter((x) => x.story && d.rank >= x.rank && g.canDepart(x.id))
      .map(
        (x) => `<h4>📖 ${x.id === ARCHIVE_ID ? 'ししょうの 手がかり' : 'きおくのページが おしえる ばしょ'}</h4>
        <div class="srow dg story">
          <div class="sicon">${x.icon}</div>
          <div class="sinfo">
            <div class="sname">${x.name}</div>
            <div class="sdesc">${x.desc}<br><small>全${x.depths.length}かい・${range(x)}${x.arena ? '・さいごの かいで ボスと たたかう' : ''}</small></div>
          </div>
          <div class="sact"><button data-act="go" data-arg="${x.id}">出発</button></div>
        </div>`,
      )
      .join('');
    const bounty = d.bounty;
    const bBoss = bounty && ruinBossById(bounty.boss);
    let bountyRow = '';
    if (d.rank < RANK_B) {
      bountyRow = `<h4>ボスたいじ</h4>
        <div class="srow dg locked">
          <div class="sicon">🔒</div>
          <div class="sinfo">
            <div class="sname">古いいせきの ボスたいじ<span class="rtag" style="--rc:${rankDef(RANK_B).color}">ランク${rankDef(RANK_B).name}</span></div>
            <div class="sdesc">古いいせきに いる つよい まものの たいじ。ランク${rankDef(RANK_B).name}に なると うけられる。</div>
          </div>
          <div class="sact"><span class="lock">ランク${rankDef(RANK_B).name}で<br>うけられる</span></div>
        </div>`;
    } else if (bounty && bBoss) {
      const rw = bountyReward(bBoss, bounty.floor);
      const mat = matOfEnemy(bBoss.base);
      const rwText = `${rw.gold} G・ほのおの石 ${rw.flame} こ${mat ? `・${mat.name} ${rw.mats} こ` : ''}・かいふく薬 2 こ・エーテル 1 こ`;
      bountyRow = `<h4>ボスたいじ${d.bounties ? `<small class="dep">（これまでの クリア ${d.bounties} けん）</small>` : ''}</h4>
        <div class="srow dg bounty ${bounty.done ? 'ready' : ''}">
          <div class="sicon">${bBoss.icon}</div>
          <div class="sinfo">
            <div class="sname">${bBoss.name}<span class="rtag" style="--rc:#ff9070">${RUINS.icon} 地下 ${bounty.floor} かい</span>${bounty.done ? '<span class="dtag">たおした</span>' : bounty.accepted ? '<span class="dtag">うけた</span>' : ''}</div>
            <div class="sdesc">${bBoss.desc}<br><small>ごほうび：${rwText}<br>${
              bounty.done
                ? 'ほうこくして ごほうびを もらおう。'
                : bounty.accepted
                  ? `古いいせきの 地下 ${bounty.floor} かいで、たおすまで まってるぞ。`
                  : `うけると、古いいせきの 地下 ${bounty.floor} かいに でてくる。たおすまで まってるぞ。`
            }</small></div>
          </div>
          <div class="sact">${
            bounty.done
              ? '<button data-act="claim">ほうこくして<br>ごほうびを もらう</button>'
              : bounty.accepted
                ? '<span class="lock">町の いせきの<br>入口から</span>'
                : '<button data-act="accept">うける</button>'
          }</div>
        </div>`;
    }
    const claimed = this.bountyMsg;
    this.bountyMsg = '';
    const npc = claimed
      ? claimed
      : prologue
      ? storyRow
        ? `うけつけ「『${dungeonById(ARCHIVE_ID)?.name ?? 'ふるい しょこ'}』ですか？ 森の おくの、もう だれも いかない しょこです。道をおしえますね。」`
        : 'うけつけ「ししょうの こと、ききました……。できる ことが あれば、なんでも いってくださいね。」'
      : bounty?.done
        ? 'うけつけ「ボスたいじ、おみごとでした！ さっそく ごほうびを わたしますね。」'
        : d.rank === 0 && !d.conquered.length
        ? 'うけつけ「ようこそ、ハンターギルドへ！ まずは ダンジョンの おくにある クリアの たからばこを めざしてね。クリアできたら、ランクアップテストを うけられるよ。」'
        : ready
          ? 'うけつけ「クリアの ほうこく、うけとりました！ ランクアップテストは、いつでも どうぞ。」'
          : d.rank >= RANK_B && bBoss && bounty && !bounty.accepted
            ? `うけつけ「古いいせきの 地下 ${bounty.floor} かいで、${bBoss.name}が 見つかりました。ボスたいじを うけて くれますか？」`
            : d.rank >= RANK_B && bBoss && bounty
            ? `うけつけ「${bBoss.name}は、古いいせきの 地下 ${bounty.floor} かいに います。どうか おきをつけて。」`
            : d.rank >= RANK_B
              ? 'うけつけ「あなたなら、古いいせきの おくにも いけるはず。どうか おきをつけて。」'
              : 'うけつけ「ダンジョンの さいごの かいに ある クリアの たからばこを あけたら、テストを うけられますよ。」';
    this.open(
      'guild',
      `<div class="panel shop-panel guild-panel">
        <div class="phead"><h2>🛡️ ハンターギルド</h2><button class="x" data-act="close">✕</button></div>
        <p class="npc">${brLines(npc)}</p>
        ${this.townFolk('clerk')}
        <div class="guild-card" style="--rc:${r.color}">
          <div class="rank-badge">${r.name}</div>
          <div class="rinfo">
            <div class="rtitle">ランク ${r.name}・${r.title}</div>
            <div class="rnext">${next}</div>
            <div class="rladder">${ladder}</div>
          </div>
        </div>
        <div class="shop-list">
          ${storyRow}
          ${trialRow}
          ${bountyRow}
          <h4>ダンジョン</h4>
          ${rows}
        </div>
      </div>`,
      (act, arg) => {
        if (act === 'request') return this.finishRequest(arg, () => this.showGuild());
        if (act === 'accept') {
          g.acceptBounty();
          const b = g.data.bounty;
          const boss = b && ruinBossById(b.boss);
          if (b && boss) this.bountyMsg = `うけつけ「うけつけました！ ${boss.name}は、古いいせきの 地下 ${b.floor} かいです。町の いせきの 入口から どうぞ。」`;
          return this.showGuild();
        }
        if (act === 'claim') {
          const r = g.claimBounty();
          if (!r) return this.showGuild();
          this.bountyMsg = `うけつけ「${r.boss.name}の ボスたいじ、おつかれさまでした！ つぎの おねがいも とどいていますよ。」`;
          return this.showBountyDone(r);
        }
        this.close();
        if (act === 'go') g.depart(arg);
      },
    );
  }

  /**
   * 討伐依頼を報告したときの演出：依頼書に「討伐完了」の印が押され、報酬がひとつずつ並ぶ。
   * 報酬はもう受け取っている（演出の途中でやめても失われない）。閉じるとギルドの画面に戻る
   */
  private showBountyDone(r: BountyResult) {
    const flame = oreById('flame');
    const rewards = [
      { icon: '💰', name: 'ゴールド', num: '<b class="bgold">0</b> G' },
      { icon: flame.icon, name: flame.name, num: `×<b>${r.flame}</b>` },
      ...(r.mat ? [{ icon: r.mat.icon, name: r.mat.name, num: `×<b>${r.mats}</b>` }] : []),
      { icon: '🧪', name: 'かいふく薬', num: '×<b>2</b>' },
      { icon: '💧', name: 'エーテル', num: '×<b>1</b>' },
    ];
    const rows = rewards
      .map((x, i) => `<li style="--i:${i}"><span class="bi">${x.icon}</span><span class="bn">${x.name}</span><span class="bv">${x.num}</span></li>`)
      .join('');
    let done = false;
    this.open(
      'bounty',
      `<div class="bounty-fx"><div class="rays"></div></div>
      <div class="panel small-panel bounty-done" data-act="skip">
        <h2>📜 ボスたいじ クリア！</h2>
        <div class="poster">
          <div class="plbl">ボ ス た い じ</div>
          <canvas width="400" height="240"></canvas>
          <div class="pname">${r.boss.name}</div>
          <div class="pfloor">${RUINS.name}　地下 ${r.floor} かい</div>
          <div class="stamp">クリア！</div>
        </div>
        <ul class="brewards">${rows}</ul>
        <p class="note">これまでの クリア <b>${this.game.data.bounties}</b> けん</p>
        <div class="btns"><button data-act="ok">ごほうびを もらう</button></div>
      </div>
      <div class="bounty-fx"><div class="flash"></div>${this.confetti()}</div>`,
      (act) => {
        if (!done) finish(true);
        else if (act === 'ok') this.showGuild();
      },
      false,
    );
    const panel = this.modal.querySelector<HTMLElement>('.bounty-done')!;
    const goldEl = panel.querySelector<HTMLElement>('.bgold')!;
    this.drawBountyBoss(panel.querySelector('canvas')!, r);
    const stopSound = playBountyFanfare(BOUNTY_FX.stamp / 1000);
    const finish = (skip: boolean) => {
      done = true;
      goldEl.textContent = String(r.gold);
      // もう飛ばすものがないので、パネルは押しても何も起きない（音も鳴らさない）
      panel.removeAttribute('data-act');
      if (skip) {
        panel.classList.add('skip');
        this.modal.querySelectorAll('.bounty-fx').forEach((el) => el.remove());
        stopSound();
      }
    };
    const start = performance.now();
    const tick = (now: number) => {
      if (done || !panel.isConnected) return;
      const t = now - start;
      if (t >= BOUNTY_FX.end) return finish(false);
      const k = Math.max(0, Math.min(1, (t - BOUNTY_FX.gold) / (BOUNTY_FX.goldEnd - BOUNTY_FX.gold)));
      goldEl.textContent = String(Math.round(r.gold * (1 - (1 - k) ** 2)));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /** お祝いの紙吹雪 */
  private confetti(): string {
    const colors = ['#ffd84a', '#ff9070', '#9fe870', '#7ab8ff', '#e0a0ff', '#fff4c0'];
    return Array.from({ length: 48 }, (_, i) => {
      const a = Math.random() * Math.PI * 2;
      const len = 160 + Math.random() * 300;
      const x = Math.round(Math.cos(a) * len);
      const y = Math.round(Math.sin(a) * len * 0.6 - 120);
      return `<i style="--x:${x}px;--y:${y}px;--r:${Math.round(Math.random() * 900 - 450)}deg;--d:${(Math.random() * 0.15).toFixed(2)}s;background:${colors[i % colors.length]}"></i>`;
    }).join('');
  }

  /** 依頼書に、倒したボスの姿を描く */
  private drawBountyBoss(cv: HTMLCanvasElement, r: BountyResult) {
    const ctx = cv.getContext('2d')!;
    const e = new Enemy(bossEnemyDef(r.boss), 0, 0, 1);
    e.dir = 'down';
    e.seed = 0;
    const k = Math.min(195 / e.def.height, 250 / (e.def.w * 1.4));
    ctx.translate(cv.width / 2, cv.height - 24);
    ctx.scale(k, k);
    // 足もとを原点に合わせる
    ctx.translate(0, -e.h / 2);
    drawEnemy(ctx, e, 0.6);
  }

  /** 昇格試験に合格した */
  showPromotion(rank: number) {
    const r = rankDef(rank);
    const now = FIELD_DUNGEONS.filter((x) => x.rank === rank);
    const where = now.map((x) => `${x.icon} <b>${x.name}</b>${x.from === 'ruin' ? '（町の いせきの 入口から）' : ''}`).join('、');
    this.open(
      'promo',
      `<div class="panel small-panel promo" style="--rc:${r.color}">
        <h2>🎖️ ランクアップテスト ごうかく！</h2>
        <div class="rank-badge big">${r.name}</div>
        <p>ランク <b>${r.name}</b>（${r.title}）に なった！</p>
        ${where ? `<p class="note">${where} に いけるように なった。</p>` : ''}
        <p class="note">かいだんから 町へ もどろう。</p>
        <div class="btns"><button data-act="ok">やった！</button></div>
      </div>`,
      () => this.close(),
    );
  }

  /** ランクアップしてはじめてギルドへ行ったときの、うけつけのお祝い。閉じるとギルドの画面になる */
  private showCongrats() {
    const rank = this.game.data.rank;
    const r = rankDef(rank);
    const now = FIELD_DUNGEONS.filter((x) => x.rank === rank).map((x) => `<li>${x.icon} <b>${x.name}</b>に いける</li>`);
    if (rank === RANK_B) now.push('<li>📜 <b>ボスたいじ</b>を うけられる</li>');
    this.open(
      'congrats',
      `<div class="bounty-fx"><div class="rays"></div></div>
      <div class="panel small-panel promo congrats" style="--rc:${r.color}" data-act="skip">
        <h2>🎉 ランクアップ おめでとう！</h2>
        <div class="rank-badge big">${r.name}</div>
        <p class="crank">ランク <b>${r.name}</b>・${r.title}</p>
        <p class="npc">${brLines(`うけつけ「${(r.praise ?? ['ランクアップ、おめでとうございます！']).join('')}」`, 25)}</p>
        ${now.length ? `<ul class="cnew">${now.join('')}</ul>` : ''}
        <div class="btns"><button data-act="ok">ありがとう！</button></div>
      </div>
      <div class="bounty-fx"><div class="flash"></div>${this.confetti()}</div>`,
      () => {
        // 演出の途中なら、まず最後まで出す（お祝いの言葉を読み飛ばさないように）
        if (!done) return finish(true);
        this.showGuild();
      },
      false,
    );
    const panel = this.modal.querySelector<HTMLElement>('.congrats')!;
    const stopSound = playBountyFanfare(CONGRATS_FX.badge / 1000);
    let done = false;
    const finish = (skip: boolean) => {
      done = true;
      panel.removeAttribute('data-act');
      if (skip) {
        panel.classList.add('skip');
        this.modal.querySelectorAll('.bounty-fx').forEach((el) => el.remove());
        stopSound();
      }
    };
    setTimeout(() => {
      if (!done && panel.isConnected) finish(false);
    }, CONGRATS_FX.end);
  }

  /** ゲームオーバー。閉じると retry（前回のセーブからやりなおし）を呼ぶ */
  showDeath(retry: () => void) {
    this.open(
      'death',
      `<div class="panel small-panel death">
        <div class="logo">GAME OVER</div>
        <h2>💀 たおれてしまった…</h2>
        <p>まえの セーブから やりなおします。</p>
        <p class="note">セーブのあとに 集めたものや 進めた時間は なくなります。</p>
        <div class="btns"><button data-act="ok">やりなおす</button><button class="sub" data-act="title">タイトルへもどる</button></div>
      </div>`,
      (act) => {
        this.close();
        if (act === 'title') this.game.returnToTitle();
        else retry();
      },
      false,
    );
  }

  /** 終章：これまでに写した本と出会った人の名が並ぶ、完成した一冊 */
  showEnding() {
    const g = this.game;
    const d = g.data;
    const c = codexCount(d);
    const people = ['ししょう', ...HEARTS.map((h) => REQUEST_NPC_NAME[h.npc]), 'シオリ'];
    const books = BOOKS.filter((b) => d.codex.includes(b.id))
      .map((b) => `<span style="--c:${b.color}">${b.name}</span>`)
      .join('');
    this.open(
      'clear',
      `<div class="panel small-panel clear ending">
        <div class="logo">📖 ${GAME_TITLE}</div>
        <p class="end-title">さいごの 1ページ</p>
        <div class="end-books">${books}</div>
        <p class="note">わざを わたしてくれた人　${people.join('・')}</p>
        <div class="end-stats"><span>ぼうけん <b>${g.day}</b> 日</span><span>うつした本 <b>${c.n}</b> / ${c.all}</span><span>おねがい <b>${d.requests.length}</b> / ${REQUESTS.length}</span><span>ボスたいじ <b>${d.bounties}</b> 回</span></div>
        <p>これは、あなただけの スキルブック。</p>
        <p class="note">――おしまい。そして 白いページは まだつづく。</p>
        <div class="btns"><button class="sub" data-act="credits">🎬 エンドロール</button><button data-act="ok">ぼうけんを つづける</button></div>
      </div>`,
      (act) => {
        if (act === 'credits') this.showCredits(() => this.showEnding());
        else this.close();
      },
    );
  }

  /** 第2幕の終わり */
  showChapterEnd() {
    this.open(
      'clear',
      `<div class="panel small-panel clear">
        <div class="logo">📖 第2まく　おわり</div>
        <p>まぼろしの本は ニセモノだった。世界じゅうの わざが どこかへ すいあげられている。</p>
        <p>答えは「<b>しずむ図書館</b>」に。</p>
        <p class="note">物語は 第3まくへ つづく。<br>うつした本 ${codexCount(this.game.data).n} / ${codexCount(this.game.data).all}　ランク ${rankDef(this.game.data.rank).name}</p>
        <div class="btns"><button class="sub" data-act="credits">🎬 エンドロール</button><button data-act="ok">ぼうけんを つづける</button></div>
      </div>`,
      (act) => {
        if (act === 'credits') this.showCredits(() => this.showEnding());
        else this.close();
      },
    );
  }
}
