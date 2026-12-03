import { isEn, tr } from './i18n';
import { FONT, LIGHT_R, MAX_HP, MAX_MP, TILE } from './constants';
import { Input } from './input';
import { T, TileMap, buildHome, buildTown, generateArena, generateDungeon, type FloorGoal, type Furniture, type Label } from './map';
import { ARCHIVE_ID, BOUNTY_FLOORS, GRIEF, HIDEOUT_ID, LIBRARY_ID, TOWER_ID, RANK_B, RANK_S, RUINS, RUIN_BOSSES, bountyReward, dungeonById, rankDef, ruinBossById, type DungeonDef, type RuinBossDef } from './dungeons';
import {
  EMOTE_DUR,
  Enemy,
  Player,
  ENEMIES,
  enemyDef,
  type Box,
  type Chest,
  type Effect,
  type FloatStyle,
  type FloatText,
  type Hazard,
  type HitKind,
  type Pickup,
  type Projectile,
  type Vein,
} from './entities';
import { ARMORS, DRAIN_RATE, MAX_PLUS, SOUL_RATE, VIGOR_RATE, WEAPONS, WEAPON_TYPE_NAME, armorById, armorDef, damageRate, eqName, eqSellPrice, forgeCost, forgeOre, matById, matDropRate, matOfEnemy, oreById, rollOre, weaponById, weaponStat, type ArmorEffect, type MatDef, type Recipe, type WeaponEffect, type WeaponType } from './equipment';
import { BOOKS, START_BOOK, UNIDENTIFIED_COLOR, SCHOOL_WEAPON, skillCast, STANCES, STANCE_BOOST, sellPrice, spSpent, SKILLS, treasureName, bookById, bookMaxLv, bookOfSkill, critRate, dropMult, goldMult, isMagic, lvUpCost, appraisePrice, type Stat } from './skills';
import { HOTBAR_SIZE, MAX_CARRY, bankInterest, loadGame, markGameCleared, newSave, saveGame, spCost, type SaveData } from './state';
import { corpseDur, corpsePre, corpseReady, drawCorpse, makeCorpse, type Corpse } from './death';
import { drawBook, drawBottle, drawOrb, drawBookshelf, drawChest, drawWhite, drawEmote, drawEnemy, drawFireball, drawHunter, drawOreVein, drawOrbitSword, drawPickup, drawShiori, drawSlashWave, ellipsePath, glow, groundShadow, hoverOf } from './art';
import { Terrain, type Light, type Sortable, type View } from './terrain';
import { menuTabKey } from './ui';
import { UI } from './ui';
import { HEARTS, LEGACY2_SKIP, LEGACY3_SKIP, SCENES, SEAL_FLOOR, canRead, codexCount, cultRoams, inPrologue, sealTalk, sealedBook, shioriSilent, shioriTalk, storyNow, townScene, type SceneId } from './story';
import { TUTORIALS, TUTORIAL_IDS, type TutorialId } from './tutorial';
import { REQUESTS, REQUEST_NPC_NAME, openRequest, requestById, requestReady, type RequestNpc } from './requests';
import { playFootstep, setAcoustic } from './sound';
import { playSe, type SeName } from './se';
import { setBgm, type BgmMood } from './bgm';
import { GAME_MIN_PER_SEC, clockOf, clockText, dayOf, discount, offText, phaseOf, saleOfDay, skyOf, sleepUntil, type Phase, type SaleDef, type SaleTarget } from './daytime';

/** 旋舞剣の剣が回る楕円の半径（横・縦） */
const ORBIT_RX = 54;
const ORBIT_RY = 39;
/** 旋舞剣を重ねて使ったときの剣の最大数（1回で3本ずつ増える） */
const ORBIT_MAX = 6;

interface Interact {
  label: string;
  act: () => void;
}

const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

interface HitOnomatopoeia {
  light: readonly string[];
  mid: readonly string[];
  heavy: readonly string[];
  crit: readonly string[];
  color: string;
}

const COMIC_HITS_JA: Record<HitKind, HitOnomatopoeia> = {
  slash: {
    light: ['シュッ', 'ザッ', 'サクッ'],
    mid: ['ザシュッ', 'スパッ', 'シュバッ'],
    heavy: ['ズバッ！', 'ドガッ！', 'ザクッ！'],
    crit: ['ズバッ！！', 'ギラァッ！！', 'ズガァァン！！'],
    color: '#fff6e8',
  },
  heavy: {
    light: ['ザクッ', 'ガツッ'],
    mid: ['ドガッ！', 'ズバッ！', 'ガツン！'],
    heavy: ['ドゴォン！', 'ズドォン！', 'ガガァン！'],
    crit: ['ドゴォォン！！', 'ズガァァン！！', 'メギャァッ！！'],
    color: '#ffe8a8',
  },
  multi: {
    light: ['シュッ', 'ザッ', 'チクッ'],
    mid: ['スパッ', 'サクッ', 'シュバッ'],
    heavy: ['ザシュッ！', 'ズバッ！', 'バシッ！'],
    crit: ['シュバッ！！', 'ザシュッ！！', 'バシィッ！！'],
    color: '#fff8e0',
  },
  bash: {
    light: ['コツン', 'ポコッ'],
    mid: ['ゴツン！', 'ボコッ！', 'ドゴッ'],
    heavy: ['ドガッ！', 'ゴガッ！', 'バキィ！'],
    crit: ['ドガァッ！！', 'メギャッ！！', 'ゴガァン！！'],
    color: '#ffebd0',
  },
  orb: {
    light: ['ピュッ', 'ポンッ'],
    mid: ['ピュン！', 'バシッ', 'パシッ'],
    heavy: ['ドバン！', 'バシィッ！'],
    crit: ['ドバァン！！', 'バギィッ！！'],
    color: '#e4c8ff',
  },
  fire: {
    light: ['メラッ', 'ボッ'],
    mid: ['ボォッ！', 'メラメラ', 'バチッ'],
    heavy: ['ドゴォン！', 'ボカン！', 'ゴォォッ！'],
    crit: ['ドゴォォン！！', 'チュドーン！！', 'ボガァン！！'],
    color: '#ffb468',
  },
  bolt: {
    light: ['ビリッ', 'チリッ'],
    mid: ['バチィッ！', 'ビリビリ', 'ビシッ！'],
    heavy: ['バリバリッ！', 'ガシャン！'],
    crit: ['バリバリィッ！！', 'ガシャーン！！', 'ズバチィッ！！'],
    color: '#b4ecff',
  },
  frost: {
    light: ['ヒヤッ', 'パキッ'],
    mid: ['カキーン！', 'パキパキ'],
    heavy: ['ガチィン！', 'バキィッ！'],
    crit: ['カキィィン！！', 'バキィィッ！！'],
    color: '#d0f6ff',
  },
  counter: {
    light: ['ガキン！', 'バシッ！'],
    mid: ['ガキィン！', 'ズドン！'],
    heavy: ['ドガァン！', 'ガギィン！'],
    crit: ['ガギィン！！', 'ズドォン！！'],
    color: '#a8f0ff',
  },
};

const COMIC_HITS_EN: Record<HitKind, HitOnomatopoeia> = {
  slash: {
    light: ['SWISH', 'ZIP', 'SNICK'],
    mid: ['SLASH!', 'SLICE!', 'CUT!'],
    heavy: ['CLEAVE!', 'CRACK!', 'REND!'],
    crit: ['CRIT!!', 'GLEAM!!', 'CRASH!!'],
    color: '#fff6e8',
  },
  heavy: {
    light: ['THWACK', 'THUD'],
    mid: ['SMASH!', 'WHAM!', 'CLEAVE!'],
    heavy: ['KABOOM!', 'CRUSH!', 'CLANG!'],
    crit: ['MEGA SMASH!!', 'SHATTER!!', 'WHAMMO!!'],
    color: '#ffe8a8',
  },
  multi: {
    light: ['SWISH', 'SNIP', 'NICK'],
    mid: ['SLICE!', 'CUT!', 'ZIP!'],
    heavy: ['FLURRY!', 'SLASH!', 'SHRED!'],
    crit: ['BLITZ!!', 'TORNADO!!', 'SLASH!!'],
    color: '#fff8e0',
  },
  bash: {
    light: ['BONK', 'TAP'],
    mid: ['THUMP!', 'BASH!', 'POW!'],
    heavy: ['SMASH!', 'CRUNCH!', 'WHACK!'],
    crit: ['KRAKOW!!', 'SLAM!!', 'BOOM!!'],
    color: '#ffebd0',
  },
  orb: {
    light: ['PEW', 'POP'],
    mid: ['ZAP!', 'POW!', 'SNAP!'],
    heavy: ['BLAST!', 'BOOM!'],
    crit: ['KABLAM!!', 'BLAST!!'],
    color: '#e4c8ff',
  },
  fire: {
    light: ['FWOOSH', 'POOF'],
    mid: ['WHOOSH!', 'FLARE!', 'CRACKLE'],
    heavy: ['BOOM!', 'BLAZE!', 'ROAR!'],
    crit: ['INFERNO!!', 'KABOOM!!', 'ERUPT!!'],
    color: '#ffb468',
  },
  bolt: {
    light: ['ZAP', 'BZZT'],
    mid: ['ZAP!', 'CRACKLE!', 'SNAP!'],
    heavy: ['KRAKOOM!', 'ZAP!'],
    crit: ['THUNDER!!', 'KRAKOW!!', 'SHOCK!!'],
    color: '#b4ecff',
  },
  frost: {
    light: ['CHILL', 'CRACK'],
    mid: ['SHING!', 'CRUNCH'],
    heavy: ['FREEZE!', 'SHATTER!'],
    crit: ['FLASH FREEZE!!', 'SHATTER!!'],
    color: '#d0f6ff',
  },
  counter: {
    light: ['CLANG!', 'POW!'],
    mid: ['CLANG!', 'BAM!'],
    heavy: ['KABAM!', 'CLANG!'],
    crit: ['DEFLECT!!', 'BOOM!!'],
    color: '#a8f0ff',
  },
};

function pickComicHit(kind: HitKind, dmg: number, crit: boolean): { text: string; color: string; scale: number; style: FloatStyle } {
  const entry = (isEn() ? COMIC_HITS_EN : COMIC_HITS_JA)[kind];
  if (crit) {
    return { text: pick(entry.crit), color: '#ffe040', scale: dmg >= 60 ? 1.38 : 1.26, style: 'crit' };
  }
  if (dmg < 16) return { text: pick(entry.light), color: entry.color, scale: 0.9, style: 'comic' };
  if (dmg < 36) return { text: pick(entry.mid), color: entry.color, scale: 1.02, style: 'comic' };
  return { text: pick(entry.heavy), color: entry.color, scale: 1.15, style: 'comic' };
}

function pickComicHurt(dmg: number): { text: string; color: string; scale: number } {
  if (dmg < 12) return { text: pick(isEn() ? ['OW!', 'OUCH', 'UGH'] : ['イタッ', 'ウグッ', 'チクッ']), color: '#ff8a8a', scale: 0.96 };
  if (dmg < 25) return { text: pick(isEn() ? ['OOF!', 'URK!', 'ARGH!'] : ['グハッ！', 'ドスッ！', 'ゴフッ！']), color: '#ff6060', scale: 1.1 };
  return { text: pick(isEn() ? ['GAAAH!!', 'CRUSHED!!', 'NOOO!!'] : ['ガハッ！！', 'ドゴォッ！！', 'ギャアッ！！']), color: '#ff4040', scale: 1.24 };
}
/** 鉱脈をたたいたときに鉱脈が揺れる時間（秒） */
const VEIN_SHAKE = 0.25;
/** 敵がプレイヤーに気づく距離・見失う距離 */
const NOTICE_R = 210;
const LOSE_R = 400;
/** ボスBGMに入る距離・離れて通常BGMに戻る距離 */
const BOSS_BGM_IN_R = 360;
const BOSS_BGM_OUT_R = 460;
/** 気づいた敵が仲間に知らせる距離 */
const ALERT_R = 170;
/** 気づいた瞬間に驚いて立ち止まる時間（秒） */
const STARTLE = 0.35;

function moveBox(map: TileMap, b: Box, dx: number, dy: number) {
  if (dx !== 0) {
    b.x += dx;
    if (map.boxHits(b.x, b.y, b.w, b.h)) {
      if (dx > 0) b.x = Math.floor((b.x + b.w / 2) / TILE) * TILE - b.w / 2 - 0.01;
      else b.x = (Math.floor((b.x - b.w / 2) / TILE) + 1) * TILE + b.w / 2 + 0.01;
    }
  }
  if (dy !== 0) {
    b.y += dy;
    if (map.boxHits(b.x, b.y, b.w, b.h)) {
      if (dy > 0) b.y = Math.floor((b.y + b.h / 2) / TILE) * TILE - b.h / 2 - 0.01;
      else b.y = (Math.floor((b.y - b.h / 2) / TILE) + 1) * TILE + b.h / 2 + 0.01;
    }
  }
}

export class Game {
  readonly ctx: CanvasRenderingContext2D;
  readonly input = new Input();
  readonly ui: UI;

  data: SaveData = newSave();
  scene: 'town' | 'dungeon' | 'home' = 'town';
  /** わが家の家具（本棚・ベッド・ボックスを調べるのに使う） */
  private furniture: Furniture[] = [];
  /** いま潜っているダンジョン（町・わが家では null） */
  dungeon: DungeonDef | null = null;
  /** ダンジョンの何階目か */
  floor = 0;
  map = new TileMap(1, 1, T.GRASS);
  labels: Label[] = [];
  player = new Player();
  enemies: Enemy[] = [];
  projectiles: Projectile[] = [];
  effects: Effect[] = [];
  floats: FloatText[] = [];
  pickups: Pickup[] = [];
  chests: Chest[] = [];
  veins: Vein[] = [];
  cooldowns: Record<string, number> = {};
  started = false;

  private camX = 0;
  private camY = 0;
  private shake = 0;
  private time = 0;
  private flameT = 0;
  private flameTick = 0;
  private bladesT = 0;
  private bladesTick = 0;
  /** 旋舞剣：自分のまわりを回る剣（最大 ORBIT_MAX 本）。値はそれぞれの剣の角度のずれ */
  private orbit: number[] = [];
  private orbitAng = 0;
  /** 盾の技の効果時間 */
  private ironwallT = 0;
  /** 2段階の書の1段目で入った状態（このフロアにいる間だけ続く） */
  stances = new Set<string>();
  private reflectT = 0;
  private sanctT = 0;
  private bulwarkT = 0;
  private bannerText = '';
  private bannerT = 0;
  /** 暗転（ベッドで休むとき・階段や出入り口の移動）。t は経過秒。暗くなりきったところで mid を一度だけ呼ぶ */
  private blackout: { t: number; len: BlackoutLen; mid: (() => void) | null } | null = null;
  private interact: Interact | null = null;
  /** 物語の場面で襲ってきた敵（序章の魔物・蒐集教団） */
  private ambush: Enemy[] = [];
  /** 次のフレームで始める場面（ボスを倒したあとなど） */
  private queuedScene: SceneId | null = null;
  /** ダンジョンの壁ぎわの本棚 */
  private shelves: { tx: number; ty: number }[] = [];
  /** 教主オルドの、予告のあとに炸裂する床の光 */
  private hazards: Hazard[] = [];
  /** 倒れて、死亡モーションの途中の敵 */
  private corpses: Corpse[] = [];
  /** ボスの死亡モーションを見せているところ。終わる（until）まで時間も操作も止め、then を呼ぶ */
  private finale: { c: Corpse; until: number; then?: () => void } | null = null;
  /** 教主オルドとの戦いの段階。0: はじめ / 1: 共鳴 / 2: 町の人の声が届いた */
  private popePhase = 0;
  /** 教主オルドの次の弾幕・床の光までの時間 */
  private popeT = 0;
  private popeHazT = 0;
  /** 共鳴：写したすべての本の技が、持ち歩く本や武器に関係なく使える（最終戦だけ） */
  resonance = false;
  /** 共鳴のあいだに使った技（種類が多いほどダメージが増える） */
  readonly resUsed = new Set<string>();
  /** 共鳴のあいだに使える技と、いまの技の組（5つずつ） */
  resSkills: string[] = [];
  resPage = 0;
  /** しおりの精霊シオリ（プレイヤーのあとをついてくる）の位置 */
  private shiori = { x: 0, y: 0 };
  /** 最後に足音を鳴らした時刻 */
  private lastStepT = 0;
  private lastTime = 0;
  /** いまの時間帯（変わったときに知らせる） */
  private phase: Phase = 'day';
  /** ボス遭遇BGMが鳴っているか（距離ヒステリシス用） */
  private bossEngaged = false;
  /** その日のセールを知らせた日 */
  private saleToldDay = 0;
  /** 見終わった操作チュートリアル（セーブとあわせて重複表示を防ぐ） */
  private seenTutorials = new Set<string>();

  // 画面（CSSピクセル）と拡大率
  private canvas: HTMLCanvasElement;
  private VW = 960;
  private VH = 640;
  private dpr = 1;
  /** ワールド1単位あたりの画面ピクセル数 */
  private zoom = 2;
  private terrain!: Terrain;
  private dark = document.createElement('canvas');
  private darkCtx = this.dark.getContext('2d')!;
  /** 暗闇のキャンバスの解像度（画面に対する倍率）。ぼやけた灯りなので低い解像度で描いて引き伸ばす */
  private darkScale = 0.5;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ui = new UI(this, uiRoot);
    this.resize(window.innerWidth, window.innerHeight);
    this.goTown(false, 'start');
    this.ui.showTitle();
    requestAnimationFrame(this.loop);
  }

  /** 画面サイズに合わせてキャンバスと拡大率を決める（キャラが画面の高さの約1/10になる大きさ） */
  resize(w: number, h: number) {
    this.VW = w;
    this.VH = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, w < 900 || h < 560 ? 1.5 : 2, this.dprCap);
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    // 暗闇は幅 960px 以下で描く（灯りの縁はぼやけているので、引き伸ばしても見た目は変わらない）
    this.darkScale = Math.min(0.5, 960 / this.canvas.width);
    this.dark.width = Math.ceil(this.canvas.width * this.darkScale);
    this.dark.height = Math.ceil(this.canvas.height * this.darkScale);
    const fit = Math.max(0.45, Math.min(1, Math.sqrt(w * h) / 1300));
    this.zoom = 2.5 * fit;
    if (this.terrain) this.snapCamera();
  }

  private swing(dur: number) {
    // 技や採掘で体を動かしたら、予備動作中の通常攻撃・技は取りやめ
    this.player.windup = 0;
    this.player.castId = null;
    this.player.attackAnim = dur;
    this.player.attackDur = dur;
  }

  // ---------------------------------------------------------------- 重いときは自動で解像度を下げる

  /** 解像度の倍率の上限。重い状態が続くと下げる（このプレイ中は戻さない） */
  private dprCap = Infinity;
  /** 計測中の区間：経過時間・フレーム数・いちばん短いフレーム間隔・重い区間が続いた数 */
  private perf = { t: 0, n: 0, min: Infinity, slow: 0, settle: 1 };

  /**
   * フレームの間隔を 1.5 秒ずつ集計し、50fps を下回る区間が2回続いたら（約3秒）解像度を一段下げる。
   * 画面のリフレッシュレートが低い（30Hz など）ときに誤って下げないよう、
   * いちばん短いフレーム間隔（＝画面の更新間隔）の 1.25 倍も基準にする
   */
  private watchFrameRate(ms: number) {
    // タブを切り替えたときなどの長い中断は数えない
    if (ms <= 0 || ms > 250) return;
    const f = this.perf;
    f.t += ms;
    f.n++;
    if (ms >= 4) f.min = Math.min(f.min, ms);
    if (f.t < 1500) return;
    const avg = f.t / f.n;
    const limit = Math.max(20, f.min * 1.25);
    f.t = f.n = 0;
    f.min = Infinity;
    // 解像度を変えた直後の区間は、落ち着くまで見送る
    if (f.settle > 0) {
      f.settle--;
      return;
    }
    f.slow = avg > limit ? f.slow + 1 : 0;
    if (f.slow < 2) return;
    f.slow = 0;
    const floor = Math.min(1, window.devicePixelRatio || 1);
    const next = [1.75, 1.5, 1.25, 1].find((s) => s < this.dpr - 0.01 && s >= floor);
    if (next === undefined) return;
    const before = this.dpr;
    this.dprCap = next;
    this.resize(this.VW, this.VH);
    f.settle = 1;
    this.ui.log(
      tr(
        `動きが おもいので、がめんの こまかさを 少し下げました（${before}倍 → ${this.dpr}倍）`,
        `Lowered render resolution for smoother performance (${before}x -> ${this.dpr}x).`,
      ),
      '#a8a8b8',
    );
  }

  private loop = (now: number) => {
    this.watchFrameRate(now - this.lastTime);
    const dt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.update(dt);
    this.syncAudio();
    this.render();
    this.ui.update();
    this.input.endFrame();
    requestAnimationFrame(this.loop);
  };

  /** 現在の場面・時間帯・ボス戦・モーダル状態に合わせてBGMとリバーブ空間を同期する */
  private syncAudio() {
    setAcoustic(this.scene);
    const mk = this.ui.modalKind;
    if (mk === 'death') {
      setBgm('none');
      return;
    }
    let mood: BgmMood;
    if (!this.started || mk === 'credits') {
      mood = 'title';
    } else if (this.scene === 'dungeon') {
      const boss = this.enemies.find((e) => e.alive && e.def.boss);
      if (!boss) {
        this.bossEngaged = false;
      } else {
        const d = dist(boss.x, boss.y, this.player.x, this.player.y);
        const aware = boss.aggro || !!this.dungeon?.trial || !!this.dungeon?.arena;
        this.bossEngaged = this.bossEngaged ? aware && d <= BOSS_BGM_OUT_R : aware && d <= BOSS_BGM_IN_R;
      }
      mood = this.bossEngaged ? 'boss' : 'dungeon';
    } else if (shioriSilent(this.data)) {
      mood = 'despair';
    } else if (this.scene === 'home') {
      mood = 'home';
    } else {
      mood = phaseOf(this.data.minutes) === 'night' ? 'townNight' : 'townDay';
    }
    const muffled = mk !== null && mk !== 'talk' && mk !== 'title' && mk !== 'credits';
    setBgm(mood, muffled);
  }

  // ================================================================ ゲーム進行

  newGame() {
    this.data = newSave();
    this.seenTutorials.clear();
    this.cooldowns = {};
    this.started = true;
    this.player.hp = MAX_HP;
    this.player.mp = MAX_MP;
    this.goHome(false);
    saveGame(this.data);
    this.startClock();
  }

  // ---------------------------------------------------------------- 物語

  /** いまの幕と次の目的（冒険を始めるまでは null） */
  get story(): { chapter: string; goal: string } | null {
    return this.started ? storyNow(this.data) : null;
  }

  seen(id: SceneId): boolean {
    return this.data.seen.includes(id);
  }

  /** ひとりでに始まる場面（なければ null） */
  private pendingScene(): SceneId | null {
    if (!this.seen('opening')) return 'opening';
    // 襲ってきた魔物を倒しきるか、書庫から逃げ帰ったらシオリと話す
    if (this.seen('awaken') && !this.seen('meet') && (this.scene !== 'dungeon' || this.ambushDone)) return 'meet';
    if (inPrologue(this.data)) return null;
    if (this.data.seen.includes('old') && !this.seen('legacy')) return 'legacy';
    if (this.queuedScene) {
      const q = this.queuedScene;
      this.queuedScene = null;
      return q;
    }
    if (this.seen('popeFall') && !this.seen('ending')) return 'ending';
    if (this.seen('cult1') && !this.seen('cult1win') && (this.scene !== 'dungeon' || this.ambushDone)) return 'cult1win';
    if (this.scene !== 'dungeon') return townScene(this.data);
    // 物語のボスと向かいあった
    const boss = this.enemies.find((e) => e.alive && e.def.intro && !this.seen(e.def.intro));
    if (boss?.def.intro && (this.dungeon?.arena || boss.aggro)) return boss.def.intro;
    return null;
  }

  /** 襲ってきた敵がまだ残っている */
  private get ambushed(): boolean {
    return this.ambush.some((e) => e.alive);
  }

  /** 襲ってきた敵を倒しきり、死亡モーションも終わった */
  private get ambushDone(): boolean {
    return !this.ambushed && this.corpses.length === 0;
  }

  /** 蒐集教団に囲まれていて、その場を離れられない */
  private get surrounded(): boolean {
    return this.ambushed && this.seen('cult1') && !this.seen('cult1win');
  }

  /** シオリが仲間になっていて、話しかけられる */
  get hasShiori(): boolean {
    return this.started && !inPrologue(this.data);
  }

  /** 物語を進めるために次に何をするかを、シオリに聞く */
  askShiori() {
    if (!this.hasShiori) return;
    const d = this.data;
    const levelUp = d.carried.some((id) => this.bookLv(id) < bookMaxLv(bookById(id)) && d.sp >= lvUpCost(this.bookLv(id)));
    const where = this.dungeon ? { id: this.dungeon.id, floor: this.floor } : null;
    this.player.moving = false;
    this.ui.showTalk(
      shioriTalk(d, where, {
        levelUp,
        pray: d.exp >= spCost(d.spBought),
        request: REQUESTS.some((r) => openRequest(d, r.npc) === r && requestReady(d, r)),
        fighting: this.surrounded,
      }),
    );
  }

  private playScene(id: SceneId, after?: () => void) {
    this.player.moving = false;
    this.player.sitting = false;
    this.interact = null;
    this.ui.showTalk(SCENES[id], () => {
      this.endScene(id);
      after?.();
    });
  }

  // ---------------------------------------------------------------- 操作チュートリアル（最初の洞窟）

  private hasTutorial(id: TutorialId): boolean {
    return this.seenTutorials.has(id) || (this.data.tutorials?.includes(id) ?? false);
  }

  private markTutorial(...ids: TutorialId[]) {
    for (const id of ids) {
      this.seenTutorials.add(id);
      const list = (this.data.tutorials ??= []);
      if (!list.includes(id)) list.push(id);
    }
    const saved = loadGame();
    if (!saved) return;
    const sl = (saved.tutorials ??= []);
    let changed = false;
    for (const id of ids) {
      if (!sl.includes(id)) {
        sl.push(id);
        changed = true;
      }
    }
    if (changed) saveGame(saved);
  }

  /** わすれられた書庫で、いま出すべき操作チュートリアル（なければ null） */
  private pendingTutorial(): TutorialId | null {
    if (this.scene !== 'dungeon' || this.dungeon?.id !== ARCHIVE_ID) return null;
    if (!this.hasTutorial('move')) return 'move';
    if (this.seen('awaken') && this.ambushed && !this.hasTutorial('skill')) return 'skill';
    const p = this.player;
    if (
      !this.seen('awaken') &&
      !this.hasTutorial('enemy') &&
      this.enemies.some((e) => e.alive && (e.aggro || (dist(p.x, p.y, e.x, e.y) < NOTICE_R && this.clearPath(p.x, p.y, e.x, e.y))))
    ) {
      return 'enemy';
    }
    if (
      !this.seen('awaken') &&
      !this.hasTutorial('chest') &&
      this.chests.some((c) => {
        if (c.opened || !this.map.isExplored(c.tx, c.ty)) return false;
        const cx = (c.tx + 0.5) * TILE;
        const cy = (c.ty + 0.5) * TILE;
        return dist(p.x, p.y, cx, cy) < 72 && this.clearPath(p.x, p.y, cx, cy);
      })
    ) {
      return 'chest';
    }
    if (
      !this.seen('awaken') &&
      !this.hasTutorial('vein') &&
      this.veins.some((v) => {
        if (v.mined || !this.map.isExplored(v.tx, v.ty)) return false;
        const vx = (v.tx + 0.5) * TILE;
        const vy = (v.ty + 0.5) * TILE;
        return dist(p.x, p.y, vx, vy) < 72 && this.clearPath(p.x, p.y, vx, vy);
      })
    ) {
      return 'vein';
    }
    return null;
  }

  private playTutorial(id: TutorialId) {
    this.player.moving = false;
    this.player.sitting = false;
    this.interact = null;
    this.ui.showTutorial(TUTORIALS[id], (skipAll) => {
      if (skipAll) {
        this.markTutorial(...TUTORIAL_IDS);
        this.ui.log(
          tr(
            'そうさガイドを スキップしたよ。（[Esc] で いつでも「あそび方」を見られるよ）',
            'Skipped control guides. (Press [Esc] anytime to view How to Play.)',
          ),
          '#c8b89a',
        );
      } else if (id === 'skill') {
        this.markTutorial('skill', 'enemy');
      } else {
        this.markTutorial(id);
      }
    });
  }

  /** 第4幕：町の人に会い、奪われた本の力を取り戻す。会話を始めたら true（終わると back で店の画面へ） */
  meetHeart(npc: RequestNpc, back: () => void): boolean {
    const h = HEARTS.find((x) => x.npc === npc)!;
    if (!this.seen('despair') || this.seen(h.scene)) return false;
    this.playScene(h.scene, back);
    return true;
  }

  /** 場面を見終わった（飛ばしたときも） */
  private endScene(id: SceneId) {
    const d = this.data;
    if (!d.seen.includes(id)) d.seen.push(id);
    switch (id) {
      case 'opening':
        this.banner(tr('プロローグ　白紙の本と さいしょの1ページ', 'Prologue: Blank Book & First Page'));
        this.ui.log(tr('家の 本だなを 調べよう。[E] で 調べられるよ。', 'Check the bookshelf at home. Press [E] to inspect.'), '#ffd84a');
        break;
      case 'blank':
        playSe('lootBook');
        this.ui.log(tr('『白紙のグリモア』を 手に入れた！ 町の ギルドで「わすれられた書庫」への 道を聞こう。', 'Obtained Blank Grimoire! Ask at the Hunter Guild about the Forgotten Archive.'), '#ffd84a');
        break;
      case 'awaken':
        this.awakenGrimoire();
        // 戦いの最中なのでセーブはしない
        return;
      case 'meet':
        this.snapShiori();
        this.banner(tr('第1まく　消えた わざをもとめて', 'Act 1: Seeking the Lost Skills'));
        this.ui.log(tr('シオリが なかまになった！ [T] で いつでも そうだんできるよ。', 'Shiori joined you! Press [T] anytime to talk to her.'), '#8fd8ff');
        this.ui.log(tr('[K] で スキルブックを 開き、SPで レベルを 上げよう。EXPは しんでんで SPに かえられるよ。', 'Press [K] to open Skillbooks and spend SP to level them up. Convert EXP to SP at the Temple.'));
        this.ui.log(tr('本は 道具屋や たから箱で 見つかる。なぞの本は 道具屋で しらべてもらおう。', 'Find books in chests or the Item Shop. Appraise Mystery Books at the Item Shop.'));
        break;
      case 'legacy':
        this.snapShiori();
        this.ui.log(tr('シオリが なかまになった！ [T] で そうだんでき、集めた本は [B] の ずかんで 見られるよ。', 'Shiori joined you! Press [T] to talk, and [B] to view your Codex.'), '#8fd8ff');
        break;
      case 'mem1':
      case 'mem2':
      case 'mem3':
        playSe('blessing');
        this.ring(this.player.x, this.player.y, 8, 100, '#8fd8ff', 0.8);
        this.ui.log(tr('ずかんの「きおくのページ」に 新しい 文字が うかんだ！', 'New text appeared in your Codex Memory Pages!'), '#8fd8ff');
        break;
      case 'cult1':
        this.spawnAmbush(['cultist', 'cultist', 'cultmage']);
        this.banner(tr('コレクター団が おそってきた！', 'Ambushed by the Collectors!'));
        // 戦いの最中なのでセーブはしない
        return;
      case 'cult1win':
        this.pickUpUnidentified(this.rollBook(4));
        break;
      case 'officerMeet':
      case 'griefMeet':
        // やりなおしたときに何度も出ないよう、見たことだけをセーブに書き足す
        this.markSeenInSave(id);
        return;
      case 'officerWin': {
        this.banner(tr('第2まく　ひびきあう本と 世界のいへん', 'Act 2: Resonating Tomes & Crisis'));
        // 取り返した本：まだ写していない上級の技の書（いまの武器の系統を先に）。なければSP
        const prefer = ['sword3', 'magic3', 'shield3'].filter((b) => !d.codex.includes(b)).sort((a, b) => this.schoolFit(b) - this.schoolFit(a));
        if (prefer.length) this.acquireBook(prefer[0], tr('とりかえした', 'reclaimed'));
        else {
          d.sp += 4;
          this.ui.log(tr('とりかえした本から SP 4 を もらった！', 'Gained 4 SP from the reclaimed books!'), '#ffd84a');
        }
        break;
      }
      case 'griefWin':
        this.banner(tr('グリーフを たおした！', 'Defeated Grief!'));
        break;
      case 'fake':
        d.cleared = true;
        d.rank = RANK_S;
        if (!d.conquered.includes(RUINS.id)) d.conquered.push(RUINS.id);
        this.banner(tr(`ランク ${rankDef(d.rank).name} に なった！`, `Reached Rank ${rankDef(d.rank).name}!`));
        this.ui.log(tr('『ゼロの書・アカシャ』は ニセモノだった。町へ もどろう。', 'The Tome of Zero: Akasha was a counterfeit! Return to town.'), '#e0a0ff');
        break;
      case 'legacy2':
        for (const s of LEGACY2_SKIP) if (!d.seen.includes(s)) d.seen.push(s);
        this.banner(tr('第2まく　ひびきあう本と 世界のいへん', 'Act 2: Resonating Tomes & Crisis'));
        break;
      case 'legacy3':
        for (const s of LEGACY3_SKIP) if (!d.seen.includes(s)) d.seen.push(s);
        break;
      case 'drain':
        saveGame(d);
        this.ui.showChapterEnd();
        return;
      case 'mem4':
        playSe('blessing');
        this.ring(this.player.x, this.player.y, 8, 100, '#8fd8ff', 0.8);
        this.ui.log(tr('ずかんの「きおくのページ」に 新しい 文字が うかんだ！', 'New text appeared in your Codex Memory Pages!'), '#8fd8ff');
        break;
      case 'libMeet':
      case 'popeMeet':
        this.markSeenInSave(id);
        return;
      case 'truth':
        this.banner(tr('第4まく　集めた力の さいごの戦い', 'Act 4: Final Battle of Gathered Bonds'));
        this.stances.clear();
        this.ui.log(tr('うつした本の 力が うばわれた……。かいだんから 町へ もどろう。', 'Your transcribed books were drained of power... Take the stairs back to town.'), '#ff9090');
        break;
      case 'heartShop':
        d.potions += 5;
        d.ethers += 5;
        this.ui.log(tr('てんしゅから かいふく薬 5こ、エーテル 5こを もらった！', 'Received 5 Potions and 5 Ethers from the Shopkeeper!'), '#ffd84a');
        this.heartBack();
        break;
      case 'heartSmith':
      case 'heartPriest':
      case 'heartClerk':
      case 'heartBanker':
        this.heartBack();
        break;
      case 'rally':
        playSe('lootTreasure');
        this.ring(this.player.x, this.player.y, 8, 140, '#8fd8ff', 1);
        this.burst(this.player.x, this.player.y - 14, '#8fd8ff', 40, 150);
        this.ui.log(tr('シオリが 目をさました！ ギルドから「書のとう」へ 行こう。', 'Shiori woke up! Head to the Tower of Tomes from the Guild.'), '#8fd8ff');
        break;
      case 'void':
      case 'voices':
        this.markSeenInSave(id);
        this.popeAwaken(id === 'void' ? 1 : 2);
        return;
      case 'popeFall':
        // 続けて終章の語りへ
        this.queuedScene = 'ending';
        break;
      case 'ending':
        saveGame(d);
        this.startBlackout(BLACKOUT_SLEEP, () => {
          this.goHome(false);
          this.player.hp = MAX_HP;
          this.player.mp = MAX_MP;
          saveGame(this.data);
        });
        return;
      case 'epilogue':
        markGameCleared();
        saveGame(d);
        this.ui.showEnding();
        return;
    }
    saveGame(d);
  }

  /** いまの武器で使える技の書か（1 なら使える） */
  private schoolFit(bookId: string): number {
    const s = bookById(bookId).school;
    return s && SCHOOL_WEAPON[s] === this.weaponType ? 1 : 0;
  }

  /** セーブの中身はそのままで、場面を見たことだけを書き足す */
  private markSeenInSave(id: SceneId) {
    const s = loadGame();
    if (!s || s.seen.includes(id)) return;
    s.seen.push(id);
    saveGame(s);
  }

  /** プレイヤーのまわりに敵を出す（気づいた状態で襲ってくる） */
  private spawnAmbush(ids: string[]) {
    const p = this.player;
    this.ambush = [];
    const a0 = Math.random() * Math.PI * 2;
    const n = ids.length;
    for (let i = 0; i < 48 && this.ambush.length < n; i++) {
      const def = enemyDef(ids[this.ambush.length]);
      const a = a0 + (i / n) * Math.PI * 2 + Math.floor(i / n) * 0.4;
      const r = i < 24 ? 95 : 60;
      const x = p.x + Math.cos(a) * r;
      const y = p.y + Math.sin(a) * r * 0.8;
      if (this.map.boxHits(x, y, def.w, def.h) || !this.clearPath(p.x, p.y, x, y)) continue;
      const e = new Enemy(def, x, y, this.depth);
      this.ambush.push(e);
      this.enemies.push(e);
      this.burst(x, y, def.color, 10, 60);
      this.notice(e, true);
    }
  }

  /**
   * 宝箱から出る本を選ぶ。深い階の本に加えて、浅い階では初級の本も出る。
   * まだ写していない本（未鑑定で持っているものも除く）があれば、4回に3回はその中から選ぶ
   */
  private rollBook(depth: number): string {
    const d = this.data;
    const pool = BOOKS.filter((b) => (b.source === 'dungeon' && b.minFloor <= depth) || (b.source === 'shop' && b.tier === 1 && depth <= 4)).map((b) => b.id);
    const fresh = pool.filter((id) => !d.codex.includes(id) && !d.cursed.some((c) => c.book === id));
    const from = fresh.length && Math.random() < 0.75 ? fresh : pool;
    return from[Math.floor(Math.random() * from.length)];
  }

  /** 町の人に会って、奪われた本の力が戻った */
  private heartBack() {
    playSe('blessing');
    const n = HEARTS.filter((h) => !this.seen(h.scene)).length;
    this.ui.log(
      n > 0
        ? tr(`本の力が 少し もどってきた！（あと ${n} 人）`, `Part of your books' power returned! (${n} left)`)
        : tr('本の力が ぜんぶ もどってきた！', 'All of your books have regained their power!'),
      '#8fd8ff',
    );
  }

  // ---------------------------------------------------------------- 最終戦

  /** 戦っている教主オルド */
  private get pope(): Enemy | undefined {
    return this.enemies.find((e) => e.alive && e.def.look === 'pope');
  }

  /** 共鳴のダメージ倍率：使った技の種類1つにつき +12%。町の人の声が届くと、かなえた頼みごと1つにつき +10% */
  get resMult(): number {
    if (!this.resonance) return 1;
    return 1 + 0.12 * this.resUsed.size + (this.popePhase >= 2 ? 0.1 * this.data.requests.length : 0);
  }

  /** ホットバーの i 番目の技（共鳴のあいだは、いまの組の技） */
  slotSkill(i: number): string | null {
    return this.resonance ? this.resSkills[this.resPage * HOTBAR_SIZE + i] ?? null : this.data.hotbar[i];
  }

  get resPages(): number {
    return Math.max(1, Math.ceil(this.resSkills.length / HOTBAR_SIZE));
  }

  /** 共鳴のあいだの本のレベル。一度でも写した本は、手放していても Lv1 として使える */
  private resLv(bookId: string): number {
    return this.data.codex.includes(bookId) ? Math.max(1, this.bookLv(bookId)) : 0;
  }

  /** 教主オルドとの戦いの次の段階へ。1: 共鳴が始まる / 2: 町の人の声が届く */
  private popeAwaken(phase: 1 | 2) {
    const p = this.player;
    this.popePhase = phase;
    this.hazards = [];
    this.projectiles = this.projectiles.filter((q) => q.from === 'player');
    this.popeT = 2;
    this.popeHazT = 1.2;
    p.hp = phase === 2 ? MAX_HP : Math.max(p.hp, MAX_HP * 0.6);
    p.mp = MAX_MP;
    p.invuln = Math.max(p.invuln, 1.5);
    if (phase === 1) {
      const d = this.data;
      const all = BOOKS.filter((b) => this.resLv(b.id) > 0).flatMap((b) => b.skills.filter((s) => SKILLS[s].kind === 'active' && SKILLS[s].lv <= this.resLv(b.id)));
      // いつものホットバーの技を先に並べる
      const first = d.hotbar.filter((s): s is string => !!s && all.includes(s));
      this.resSkills = [...first, ...all.filter((s) => !first.includes(s))];
      this.resPage = 0;
      this.resUsed.clear();
      this.resonance = true;
      this.cooldowns = {};
      this.banner(tr('きょうめい！', 'Resonance!'));
      this.ui.log(tr('すべての本が きょうめいしている！ [G] で わざを きりかえて、いろいろ 使おう！', 'All your books are resonating! Press [G] to switch skill sets and use them all!'), '#8fd8ff');
    } else {
      this.banner(tr('みんなの声が ひびきあう！', 'Voices of the Town Resonate!'));
      this.ui.log(tr(`町のみんなの 声が とどいた！ ダメージ ×${this.resMult.toFixed(2)}`, `The townsfolk's voices reached you! Damage x${this.resMult.toFixed(2)}`), '#ffd84a');
    }
    playSe('lootTreasure');
    this.shake = 0.5;
    this.ring(p.x, p.y, 10, 200, '#8fd8ff', 1.2);
    this.ring(p.x, p.y, 10, 130, '#ffe890', 1);
    this.burst(p.x, p.y - 14, '#8fd8ff', 50, 190);
  }

  /** 教主オルド：体力が減ると次の段階へ。ふつうの攻撃のほかに、弾幕と床の光で攻める */
  private updatePope(dt: number) {
    const e = this.pope;
    if (!e) return;
    const limit = this.popePhase === 0 ? 0.6 : this.popePhase === 1 ? 0.25 : 0;
    if (limit > 0 && e.hp <= e.maxHp * limit + 1) {
      const id: SceneId = this.popePhase === 0 ? 'void' : 'voices';
      // やりなおしで見たことのある場面は、飛ばしてすぐ始める
      if (this.seen(id)) this.popeAwaken(this.popePhase === 0 ? 1 : 2);
      else this.queuedScene = id;
      return;
    }
    if (!e.aggro || e.stun > 0) return;
    const p = this.player;
    this.popeT -= dt;
    if (this.popeT <= 0) {
      this.popeT = [5, 4, 3.2][this.popePhase];
      const n = [10, 14, 16][this.popePhase];
      const a0 = Math.random() * Math.PI * 2;
      this.playSeAt('enemyShoot', e.x, e.y);
      this.ring(e.x, e.y, 8, 60, '#c080ff', 0.4);
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * Math.PI * 2;
        this.projectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 125, vy: Math.sin(a) * 125, r: 6, dmg: Math.round(e.dmg * 0.8), life: 3.5, maxLife: 3.5, from: 'enemy', kind: 'fireball' });
      }
    }
    this.popeHazT -= dt;
    if (this.popeHazT <= 0) {
      this.popeHazT = [3.6, 3, 2.6][this.popePhase];
      const n = [1, 3, 4][this.popePhase];
      for (let i = 0; i < n; i++) {
        // ひとつめは足もと、残りはそのまわり
        const a = Math.random() * Math.PI * 2;
        const r = i === 0 ? 0 : rand(60, 130);
        this.hazards.push({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r * 0.8, r: 38, t: 0, dur: 1.05, dmg: Math.round(e.dmg * 1.1) });
      }
    }
  }

  /** 床の光：予告が満ちると炸裂する */
  private updateHazards(dt: number) {
    const p = this.player;
    for (const h of this.hazards) {
      h.t += dt;
      if (h.t < h.dur) continue;
      this.ring(h.x, h.y, 6, h.r + 8, '#e0a0ff', 0.35);
      this.burst(h.x, h.y - 6, '#e0a0ff', 14, 120);
      this.shake = Math.max(this.shake, 0.12);
      if (dist(h.x, h.y / 0.8, p.x, p.y / 0.8) < h.r + 4) this.damagePlayer(h.dmg, h.x, h.y - 1);
      if (p.hp <= 0) return;
    }
    this.hazards = this.hazards.filter((h) => h.t < h.dur);
  }

  private drawHazards() {
    const ctx = this.ctx;
    for (const h of this.hazards) {
      const k = h.t / h.dur;
      ctx.save();
      ctx.fillStyle = `rgba(200,90,255,${0.12 + 0.16 * k})`;
      ctx.strokeStyle = `rgba(240,170,255,${0.5 + 0.5 * k})`;
      ctx.lineWidth = 1.6;
      ellipsePath(ctx, h.x, h.y, h.r, h.r * 0.8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = `rgba(240,170,255,${0.25 + 0.3 * k})`;
      ellipsePath(ctx, h.x, h.y, h.r * k, h.r * 0.8 * k);
      ctx.fill();
      ctx.restore();
    }
  }

  /** 物語のボスを倒した。手下は逃げ、会話が始まる */
  private storyBossDown(outro: SceneId) {
    for (const e of this.enemies) {
      if (!e.alive || (!this.dungeon?.arena && !e.def.id.startsWith('cult'))) continue;
      e.alive = false;
      this.fell(e);
      this.burst(e.x, e.y - 8, e.def.color, 10, 70);
    }
    this.projectiles = [];
    this.hazards = [];
    this.resonance = false;
    this.queuedScene = outro;
  }

  /** 町の人の頼みごとをかなえる。かなえたら、その頼みごとを返す */
  finishRequest(id: string) {
    const d = this.data;
    const r = requestById(id);
    if (!r || openRequest(d, r.npc) !== r || !requestReady(d, r)) return null;
    for (const [m, n] of Object.entries(r.mats ?? {})) d.mats[m] -= n;
    for (const [o, n] of Object.entries(r.ores ?? {})) d.ores[o] -= n;
    d.requests.push(r.id);
    playSe('lootBook');
    this.ui.log(tr(`${REQUEST_NPC_NAME[r.npc]}の おねがい「${r.title}」を かなえた！`, `Completed ${REQUEST_NPC_NAME[r.npc]}'s request: "${r.title}"!`), '#ffd84a');
    this.acquireBook(r.book, tr('もらった', 'received'));
    saveGame(d);
    return r;
  }

  /** 書庫の宝箱：白紙の本が目覚め、最初の本を写す。本をねらう魔物に囲まれる */
  private awakenGrimoire() {
    const d = this.data;
    const p = this.player;
    if (!d.books.includes(START_BOOK)) this.acquireBook(START_BOOK, tr('うつした', 'transcribed'));
    d.bookLv[START_BOOK] = Math.max(1, this.bookLv(START_BOOK));
    this.learnFromBook(START_BOOK);
    p.mp = MAX_MP;
    playSe('blessing');
    this.ring(p.x, p.y, 8, 110, '#8fd8ff', 0.8);
    this.burst(p.x, p.y - 14, '#8fd8ff', 30, 130);
    this.spawnAmbush(['slime', 'slime', 'slime']);
    this.banner(tr('まものが おそってきた！', 'Monsters Attacked!'));
    this.ui.log(tr('おぼえた わざ「つよい一げき」を [1] で 使って、まものを たおせ！', 'Press [1] to use Power Slash and defeat the monsters!'), '#ffb060');
  }

  /** シオリをプレイヤーのそばへ移す */
  private snapShiori() {
    this.shiori.x = this.player.x - this.player.facing * 20;
    this.shiori.y = this.player.y - 2;
  }

  /** シオリがプレイヤーのうしろをふわふわついてくる */
  private updateShiori(dt: number) {
    const p = this.player;
    const s = this.shiori;
    const tx = p.x - p.facing * 20;
    const ty = p.y - 2;
    // 階や場所が変わったら、すぐそばに現れる
    if (dist(s.x, s.y, tx, ty) > 260) return this.snapShiori();
    const k = 1 - Math.exp(-dt * 5);
    s.x += (tx - s.x) * k;
    s.y += (ty - s.y) * k;
  }

  /** 物語の都合で、そのダンジョンに入れるか（ランクは別に見る） */
  canDepart(id: string): boolean {
    if (id === ARCHIVE_ID) return this.seen('blank') && !this.seen('awaken');
    if (inPrologue(this.data)) return false;
    if (id === LIBRARY_ID) return this.seen('mem4') && !this.seen('truth');
    if (id === TOWER_ID) return this.seen('rally') && !this.seen('popeFall');
    if (id === HIDEOUT_ID) return this.seen('mem2') && !this.seen('officerWin');
    // Bランクへの昇格試験と古代遺跡は、教団の隠れ家を片づけてから
    if (id === 'trial3' || id === RUINS.id) return this.seen('officerWin');
    return true;
  }

  /** タイトル画面に戻る */
  returnToTitle() {
    this.started = false;
    this.blackout = null;
    this.interact = null;
    this.bossEngaged = false;
    this.finale = null;
    this.goTown(false, 'start');
    this.bannerT = 0;
    this.ui.showTitle();
  }

  /** セーブから冒険を再開する。retry = true はゲームオーバーからのやりなおし */
  continueGame(retry = false) {
    const d = loadGame();
    if (!d) return this.newGame();
    this.data = d;
    this.seenTutorials = new Set(d.tutorials ?? []);
    this.cooldowns = {};
    this.started = true;
    this.blackout = null;
    this.interact = null;
    this.player.hp = MAX_HP;
    this.player.mp = MAX_MP;
    this.goHome(false);
    this.ui.log(
      tr(
        `${retry ? 'まえの セーブから やりなおした' : 'ぼうけんを つづける'}。（${this.day}日目 ${clockText(d.minutes)}）`,
        `${retry ? 'Loaded from your last save.' : 'Resuming your adventure.'} (Day ${this.day}, ${clockText(d.minutes)})`,
      ),
      '#ffd84a',
    );
    this.startClock();
    if (d.notice) {
      this.ui.log(d.notice, '#ffd84a');
      delete d.notice;
      saveGame(d);
    }
  }

  /** スキルが使えるか：習得済みで、その本をかばんに入れて持ち歩き、技の系統に合った武器（剣・杖・盾）を装備していること */
  has(id: string): boolean {
    return this.skillBlock(id) === null;
  }

  /** スキルが使えない理由。使えるなら null */
  skillBlock(id: string): string | null {
    const b = bookOfSkill(id);
    // 共鳴のあいだは、持ち歩く本と武器を問わない
    if (this.resonance) {
      if (!b || SKILLS[id].lv > this.resLv(b.id)) return tr('まだ おぼえていない', 'Not learned yet');
      const need = SKILLS[id].needs;
      return need && !this.stances.has(need) ? tr(`「${STANCES[need].name}」の ときだけ使える`, `Requires ${STANCES[need].name}`) : null;
    }
    if (!this.learned(id)) return tr('まだ おぼえていない', 'Not learned yet');
    if (b && sealedBook(this.data, b.id)) return tr('本の力が うばわれて使えない', 'Book power is sealed');
    if (!b || !this.isCarried(b.id)) return tr('本だなに あるので使えない', 'Stored on bookshelf');
    if (b.school && this.weaponType !== SCHOOL_WEAPON[b.school]) return tr(`${WEAPON_TYPE_NAME[SCHOOL_WEAPON[b.school]]}を そうびしていないと使えない`, `Requires ${WEAPON_TYPE_NAME[SCHOOL_WEAPON[b.school]]}`);
    const needs = SKILLS[id]?.needs;
    if (needs && !this.stances.has(needs)) return tr(`「${STANCES[needs].name}」の ときだけ使える`, `Requires ${STANCES[needs].name}`);
    return null;
  }

  /** 実際の消費MP（魔力解放で魔術が安くなる） */
  mpCost(id: string): number {
    const s = SKILLS[id];
    const mp = isMagic(id) && this.has('focus') ? Math.ceil(s.mp * 0.75) : s.mp;
    // 共鳴のあいだは半分で済む
    return this.resonance ? Math.ceil(mp / 2) : mp;
  }

  get weaponType(): WeaponType {
    return weaponById(this.data.weapon).type;
  }

  /** 装備している武器の追加効果（作成した武器だけにある） */
  get weaponEffect(): WeaponEffect | undefined {
    return weaponById(this.data.weapon).effect;
  }

  /** 装備している防具の追加効果（作成した防具だけにある） */
  get armorEffect(): ArmorEffect | undefined {
    return armorById(this.data.armor).effect;
  }

  learned(id: string): boolean {
    return this.data.learned.includes(id);
  }

  isCarried(bookId: string): boolean {
    return this.data.carried.includes(bookId);
  }

  /**
   * 本を手に入れる。本はレベル0（効果なし）から始まる。かばんに空きがなければ家の本棚へ送る。
   * すでに持っている本なら予備になる（道具屋で売れる）。
   */
  private acquireBook(id: string, verb: string) {
    const d = this.data;
    const b = bookById(id);
    if (!d.codex.includes(id)) {
      d.codex.push(id);
      const c = codexCount(d);
      this.ui.log(tr(`『${b.name}』が ずかんに のった！（${c.n} / ${c.all}）`, `Registered ${b.name} in Codex! (${c.n} / ${c.all})`), '#8fd8ff');
    }
    if (d.books.includes(id)) {
      d.spares[id] = (d.spares[id] ?? 0) + 1;
      this.ui.log(
        tr(
          `『${b.name}』を ${verb}！ 持っている本なので スペアになった。道具屋で 売れるよ。`,
          `You ${verb} ${b.name}! Added as a spare (sellable at the Item Shop).`,
        ),
        '#ffd84a',
      );
      return;
    }
    d.books.push(id);
    d.bookLv[id] = 0;
    if (d.carried.length < MAX_CARRY) {
      d.carried.push(id);
      this.ui.log(tr(`『${b.name}』を ${verb}！ [K] で 開いて レベルを 上げよう。`, `You ${verb} ${b.name}! Press [K] to level it up.`), '#ffd84a');
    } else {
      this.ui.log(tr(`『${b.name}』を ${verb}！ いっぱいなので 家の 本だなへ 送った。`, `You ${verb} ${b.name}! Bag full—sent to your bookshelf at home.`), '#ffd84a');
    }
  }

  /** 宝箱で未鑑定の本を拾う。正体は道具屋で鑑定するまで分からない（かばんの枠は使わない） */
  private pickUpUnidentified(id: string) {
    const d = this.data;
    d.curseSeq += 1;
    d.cursed.push({ no: d.curseSeq, book: id });
    this.ui.log(tr('「なぞの本」を 手に入れた！ 道具屋で しらべてもらおう。', 'Found a Mystery Book! Have it appraised at the Item Shop.'), '#c89cff');
  }

  /** 予備の冊数 */
  sparesOf(id: string): number {
    return this.data.spares[id] ?? 0;
  }

  /**
   * 道具屋で未鑑定の本（通し番号 no）を鑑定する。正体が分かり、レベル0から使えるようになる。
   * 鑑定した本の id を返す（できなければ null）
   */
  appraiseBook(no: number): string | null {
    const d = this.data;
    const i = d.cursed.findIndex((c) => c.no === no);
    if (i < 0) return null;
    const id = d.cursed[i].book;
    const price = appraisePrice(bookById(id));
    if (d.gold < price) return null;
    d.gold -= price;
    d.cursed.splice(i, 1);
    this.ui.log(tr(`しらべ終わった！ 『${bookById(id).name}』だった！`, `Appraisal complete! It was ${bookById(id).name}!`), '#fff4c0');
    this.acquireBook(id, tr('しらべた', 'appraised'));
    saveGame(d);
    return id;
  }

  /**
   * 道具屋で本を売る。上げたレベルに使った SP は全部戻り、その本で覚えた技は忘れる。
   * 予備があれば予備が残る（レベル0から）。最初の本は売れない。
   */
  sellBook(id: string): boolean {
    const d = this.data;
    const b = bookById(id);
    const price = sellPrice(b);
    if (!d.books.includes(id) || price <= 0) return false;
    const lv = this.bookLv(id);
    const sp = spSpent(lv);
    d.gold += price;
    d.sp += sp;
    for (const s of b.skills) {
      d.learned = d.learned.filter((x) => x !== s);
      d.hotbar = d.hotbar.map((x) => (x === s ? null : x));
    }
    if (this.sparesOf(id) > 0) {
      d.spares[id] -= 1;
      if (d.spares[id] <= 0) delete d.spares[id];
      d.bookLv[id] = 0;
    } else {
      d.books = d.books.filter((x) => x !== id);
      d.carried = d.carried.filter((x) => x !== id);
      delete d.bookLv[id];
    }
    this.ui.log(
      tr(
        `『${b.name}』を ${price} G で 売った。${sp > 0 ? `SP ${sp} が もどった。` : ''}`,
        `Sold ${b.name} for ${price} G.${sp > 0 ? ` Refunded ${sp} SP.` : ''}`,
      ),
      '#ffd84a',
    );
    saveGame(d);
    return true;
  }

  /** 予備の本を1冊売る（使っている本はそのまま） */
  sellSpare(id: string): boolean {
    const d = this.data;
    const b = bookById(id);
    const price = sellPrice(b);
    if (this.sparesOf(id) <= 0 || price <= 0) return false;
    d.spares[id] -= 1;
    if (d.spares[id] <= 0) delete d.spares[id];
    d.gold += price;
    this.ui.log(tr(`スペアの『${b.name}』を ${price} G で 売った。`, `Sold spare ${b.name} for ${price} G.`), '#ffd84a');
    saveGame(d);
    return true;
  }

  /** 本棚からかばんへ（家の中でだけ呼ばれる） */
  carryBook(id: string): boolean {
    const d = this.data;
    if (!d.books.includes(id) || d.carried.includes(id) || d.carried.length >= MAX_CARRY) return false;
    d.carried.push(id);
    saveGame(d);
    return true;
  }

  /** かばんから本棚へ */
  storeBook(id: string): boolean {
    const d = this.data;
    const i = d.carried.indexOf(id);
    if (i < 0) return false;
    d.carried.splice(i, 1);
    saveGame(d);
    return true;
  }

  // ---------------------------------------------------------------- パラメタ

  /** 装備と、かばんに入れたパラメタの書から決まる値（技や状態の効果は含まない） */
  baseStat(s: Stat): number {
    const d = this.data;
    let v = 0;
    v += weaponStat(weaponById(d.weapon), s, this.plusOf(d.weapon));
    if (s === 'def') v += armorDef(armorById(d.armor), this.plusOf(d.armor));
    // 共鳴のあいだは、写したすべてのパラメタの書が効く
    for (const id of this.resonance ? d.codex : d.carried) {
      const b = bookById(id);
      if (b.stat?.key !== s || (!this.resonance && sealedBook(d, id))) continue;
      v += b.stat.perLv * (this.resonance ? this.resLv(id) : this.bookLv(id));
    }
    return v;
  }

  /** 技や状態の効果を含めたパラメタ */
  stat(s: Stat): number {
    const base = this.baseStat(s);
    let v = base;
    for (const st of this.stances) if (STANCES[st].boost === s) v += base * STANCE_BOOST;
    if (s === 'atk' && this.has('fortress')) v += this.baseStat('def') * 0.3;
    if (s === 'def' && this.ironwallT > 0) v *= 2;
    return Math.round(v);
  }

  get atk(): number {
    return this.stat('atk');
  }

  get mag(): number {
    return this.stat('mag');
  }

  /** 受けるダメージの倍率（防御力で決まる） */
  get damageTaken(): number {
    return damageRate(this.stat('def'));
  }

  /** 鍛冶で鍛えた段階 */
  plusOf(id: string): number {
    return this.data.plus[id] ?? 0;
  }

  private clearWorld() {
    this.enemies = [];
    this.corpses = [];
    this.finale = null;
    this.projectiles = [];
    this.effects = [];
    this.floats = [];
    this.pickups = [];
    this.chests = [];
    this.veins = [];
    this.ambush = [];
    this.queuedScene = null;
    this.shelves = [];
    this.hazards = [];
    this.popePhase = 0;
    this.bossEngaged = false;
    this.popeT = 3;
    this.popeHazT = 2;
    this.resonance = false;
    this.resUsed.clear();
    this.flameT = 0;
    this.bladesT = 0;
    this.player.windup = 0;
    this.player.castId = null;
    this.orbit = [];
    this.ironwallT = this.reflectT = this.sanctT = this.bulwarkT = 0;
    this.stances.clear();
    const p = this.player;
    p.kbx = p.kby = 0;
    p.speedBuff = 0;
    p.barrier = 0;
    p.invuln = 0;
  }

  /** いる階の危険度（町・わが家では 0） */
  get depth(): number {
    return this.dungeon ? this.dungeon.depths[this.floor - 1] ?? 0 : 0;
  }

  /**
   * 町へ。at: 立つ場所（start: 広場 / home: わが家の前 / ruin: 遺跡の入口 / guild: ギルドの前）。
   * 省略するとダンジョンの入口（ギルドから出発したならギルドの前）
   */
  goTown(save = true, at?: 'start' | 'home' | 'ruin' | 'guild') {
    const t = buildTown();
    const from = at ?? this.dungeon?.from ?? 'ruin';
    this.scene = 'town';
    this.dungeon = null;
    this.floor = 0;
    this.map = t.map;
    this.labels = t.labels;
    this.terrain = new Terrain(t.map, 'town', t.buildings);
    this.clearWorld();
    const pos = from === 'home' ? t.homeFront : from === 'start' ? t.start : from === 'guild' ? t.guildFront : t.dungeonFront;
    this.player.x = pos.x;
    this.player.y = pos.y;
    this.player.dir = 'down';
    this.snapCamera();
    this.terrain.lamps = t.lamps.map((l) => ({ x: (l.tx + 0.5) * TILE, y: (l.ty + 0.75) * TILE }));
    this.banner(tr('はじまりの町', 'Starting Town'));
    if (this.started) this.tellSale();
    if (save) saveGame(this.data);
  }

  /** わが家（室内）へ。save = true は町から入ったとき（玄関に立つ） */
  goHome(save = true) {
    const h = buildHome();
    this.scene = 'home';
    this.dungeon = null;
    this.floor = 0;
    this.map = h.map;
    this.labels = [];
    this.furniture = h.furniture;
    this.terrain = new Terrain(h.map, 'home', [], h.furniture);
    this.clearWorld();
    const pos = save ? h.door : h.start;
    this.player.x = pos.x;
    this.player.y = pos.y;
    this.player.dir = save ? 'up' : 'down';
    this.snapCamera();
    this.banner(tr('わが家', 'Home'));
    if (save) saveGame(this.data);
  }

  /** 遺跡の入口から floor 階へ。階段を降りる足音とともに暗転する */
  enterRuins(floor: number) {
    this.takeStairs('stairsDown', () => this.enterDungeon(RUINS.id, floor));
  }

  /** ギルドからダンジョンへ出発する。暗転して、暗いあいだに移る */
  depart(id: string, floor = 1) {
    this.startBlackout(BLACKOUT_MOVE, () => this.enterDungeon(id, floor));
  }

  /** ダンジョンの floor 階へ */
  enterDungeon(id: string, floor = 1) {
    const dg = dungeonById(id);
    if (!dg || this.data.rank < dg.rank || !this.canDepart(id)) return;
    const d = this.data;
    this.scene = 'dungeon';
    this.dungeon = dg;
    this.floor = floor;
    const depth = this.depth;
    d.maxFloor = Math.max(d.maxFloor, depth);
    d.reached[dg.id] = Math.max(d.reached[dg.id] ?? 0, floor);
    const last = floor >= dg.depths.length;
    const bounty = this.bountyHere();
    let g;
    const arena = dg.trial ?? dg.arena;
    if (last && arena) {
      g = generateArena(arena, !!dg.arena);
    } else {
      // 持っている本も出る（同じ本は予備になり、道具屋で売れる）
      const eligible = [this.rollBook(depth)];
      const reward = dg.reward ?? 0;
      const goal: FloorGoal = !last
        ? { kind: 'stairs' }
        : dg.final
          ? d.cleared
            ? { kind: 'conquer', gold: 1200 }
            : { kind: 'treasure', boss: this.seen('griefWin') ? undefined : GRIEF }
          : dg.id === ARCHIVE_ID
          ? { kind: 'first' }
          : { kind: 'conquer', gold: d.conquered.includes(dg.id) ? Math.round(reward / 2) : reward };
      // 第3幕からは、教団の者が各地のダンジョンをうろついている
      const roam = !dg.story && cultRoams(d) ? [...ENEMIES.filter((e) => e.minFloor <= depth && e.maxFloor >= depth).map((e) => e.id), 'cultist', 'cultmage'] : undefined;
      g = generateDungeon(depth, eligible, goal, bounty ?? undefined, dg.foes ?? roam, dg.shelves);
    }
    this.map = g.map;
    this.labels = [];
    this.terrain = new Terrain(g.map, 'dungeon', []);
    this.terrain.tint = dg.tint ?? '';
    this.clearWorld();
    this.chests = g.chests;
    this.veins = g.veins;
    this.shelves = g.shelves;
    this.enemies = g.spawns.map((s) => new Enemy(s.def, s.x, s.y, depth));
    this.player.x = g.start.x;
    this.player.y = g.start.y;
    this.updateExplore();
    this.snapCamera();
    if (last && dg.trial) {
      this.banner(tr(`${dg.trial.name}が あらわれた！`, `${dg.trial.name} Appears!`));
      this.ui.log(
        tr(
          `テストの ボス、${dg.trial.name}が 待っている。たおせば ごうかく！（かいだんで やり直せる）`,
          `Trial boss ${dg.trial.name} awaits! Defeat it to pass. (Use the stairs to retry.)`,
        ),
        '#ffb060',
      );
    } else if (last && dg.arena) {
      this.banner(dg.arena.name);
      this.ui.log(tr(`${dg.arena.name}が 待っている。（かいだんで やり直せる）`, `${dg.arena.name} awaits! (Use the stairs to retry.)`), '#ffb060');
    } else {
      this.banner(tr(`${dg.name}　地下 ${floor} かい`, `${dg.name}  B${floor}F`));
      if (bounty) this.ui.log(tr(`このかいに ボスたいじの ${bounty.name} が いるぞ……！`, `Bounty target ${bounty.name} lurks on this floor...!`), '#ff9070');
      if (last && dg.final && !d.cleared) this.ui.log(tr('いちばん 奥だ……つよい たからの けはいがする！', 'The deepest floor... You sense a powerful treasure ahead!'), '#e0a0ff');
      else if (dg.id === ARCHIVE_ID) this.ui.log(tr('この どこかに、ししょうの メモにあった 本が あるはず。', "Somewhere here lies the book from your Master's note."), '#ffd88a');
      else if (last) this.ui.log(tr('さいごの かいだ。どこかに クリアの宝箱が あるはず。', 'Final floor! Look for the Clear Chest.'), '#ffd88a');
    }
  }

  private banner(text: string) {
    this.bannerText = text;
    this.bannerT = 2.2;
  }

  /** 力尽きた：ゲームオーバー。前回のセーブからやりなおす（セーブ後に手に入れたものや進めた時間は失われる） */
  private die() {
    this.player.hp = 0;
    playSe('death');
    this.ui.showDeath(() => this.continueGame(true));
  }

  /** 階段の移動：足音とともに暗転し、暗いあいだに移る */
  private takeStairs(se: 'stairsDown' | 'stairsUp', move: () => void) {
    if (this.blackout) return;
    playSe(se);
    this.startBlackout(BLACKOUT_MOVE, move);
  }

  /** 階段を降りる。銀行の預金に利息がつく */
  private descend() {
    const d = this.data;
    const interest = bankInterest(d.bank);
    if (interest > 0) {
      d.bank += interest;
      this.ui.log(
        tr(
          `銀行の お金に りそく ${interest} G が ついた！（あずけたお金 ${d.bank} G）`,
          `Earned ${interest} G bank interest! (Savings: ${d.bank} G)`,
        ),
        '#ffd84a',
      );
    }
    if (this.dungeon) this.enterDungeon(this.dungeon.id, this.floor + 1);
  }

  /** いる階（古代遺跡）に居座っている、まだ倒していない討伐依頼のボス */
  private bountyHere() {
    const b = this.data.bounty;
    if (!b || !b.accepted || b.done || this.dungeon?.id !== RUINS.id || this.floor !== b.floor) return null;
    return ruinBossById(b.boss) ?? null;
  }

  /**
   * ギルドに新しい討伐依頼を出す（ランクB 以上で、依頼が出ていないとき）。
   * ボスと居座る階はランダム（前回と同じボスにはしない）。受注するまでボスは現れない
   */
  postBounty() {
    const d = this.data;
    if (d.rank < RANK_B || d.bounty) return;
    const last = this.lastBountyBoss;
    const pool = RUIN_BOSSES.filter((b) => b.id !== last);
    const boss = pool[Math.floor(Math.random() * pool.length)];
    const floor = BOUNTY_FLOORS[Math.floor(Math.random() * BOUNTY_FLOORS.length)];
    d.bounty = { boss: boss.id, floor, accepted: false, done: false };
    saveGame(d);
  }

  /** ギルドで討伐依頼を受注する。これでボスが遺跡に現れる */
  acceptBounty() {
    const b = this.data.bounty;
    const boss = b && ruinBossById(b.boss);
    if (!b || !boss || b.accepted) return;
    b.accepted = true;
    this.ui.log(
      tr(
        `ボスたいじを うけた：古いいせき 地下 ${b.floor} かいの ${boss.name} を たおせ！`,
        `Accepted bounty: Defeat ${boss.name} on B${b.floor}F of Ancient Ruins!`,
      ),
      '#ff9070',
    );
    saveGame(this.data);
  }

  /** 最後に報告した討伐依頼のボス（次の依頼で同じボスが続かないように） */
  private lastBountyBoss = '';

  /** 討伐依頼のボスを倒した。報酬はギルドに報告するともらえる */
  private defeatBounty() {
    const d = this.data;
    const boss = this.bountyHere();
    if (!boss || !d.bounty) return;
    d.bounty.done = true;
    this.banner(tr(`${boss.name}を たおした！`, `Defeated ${boss.name}!`));
    this.ui.log(
      tr(
        `${boss.name}を たおした！ ギルドに ほうこくすると お礼が もらえるよ。`,
        `Defeated ${boss.name}! Report back to the Guild for your reward.`,
      ),
      '#ffb060',
    );
    saveGame(d);
  }

  /** 討伐依頼の達成を報告して報酬を受け取る。受け取った報酬を返す */
  claimBounty(): BountyResult | null {
    const d = this.data;
    const b = d.bounty;
    const boss = b && ruinBossById(b.boss);
    if (!b || !b.done || !boss) return null;
    const r = bountyReward(boss, b.floor);
    const mat = matOfEnemy(boss.base);
    d.gold += r.gold;
    this.gainOre('flame', r.flame);
    if (mat) d.mats[mat.id] = (d.mats[mat.id] ?? 0) + r.mats;
    d.potions += 2;
    d.ethers += 1;
    d.bounties++;
    d.bounty = null;
    this.lastBountyBoss = boss.id;
    this.ui.log(
      tr(
        `お礼に ${r.gold} G・ほのおの石 ${r.flame}こ${mat ? `・${mat.name} ${r.mats}こ` : ''}・かいふく薬 2こ・エーテル 1こを もらった！`,
        `Rewarded ${r.gold} G, ${r.flame} Dragonfire Stone${r.flame > 1 ? 's' : ''}${mat ? `, ${r.mats} ${mat.name}` : ''}, 2 Potions, and 1 Ether!`,
      ),
      '#ffd84a',
    );
    saveGame(d);
    return { ...r, boss, floor: b.floor, mat };
  }

  /** 昇格試験のボスを倒した：ランクが上がる */
  private passTrial(c: Corpse) {
    const d = this.data;
    const dg = this.dungeon;
    if (!dg?.trial || d.rank !== dg.rank) return;
    d.rank = dg.rank + 1;
    const r = rankDef(d.rank);
    // 試験の部屋はもう安全：手下も逃げ出す
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.alive = false;
      this.fell(e);
      this.burst(e.x, e.y - 8, e.def.color, 10, 70);
    }
    saveGame(d);
    // 昇格の画面は、ボスが倒れきってから
    this.showFinale(c, () => {
      this.banner(tr(`ランク ${r.name} に なった！`, `Promoted to Rank ${r.name}!`));
      this.ui.log(
        tr(
          `テストに ごうかく！ ランク ${r.name}（${r.title}）に なった！`,
          `Passed the trial! You are now Rank ${r.name} (${r.title})!`,
        ),
        r.color,
      );
      this.ui.showPromotion(d.rank);
    });
  }

  /** 昇格してはじめてギルドへ来たか。来ていれば、祝ってもらったことにして true を返す */
  takePromotionGreeting(): boolean {
    const d = this.data;
    if (d.rank <= d.greeted) return false;
    d.greeted = d.rank;
    saveGame(d);
    return true;
  }

  /** 銀行にお金を預ける。預けた額を返す */
  deposit(amount: number): number {
    const d = this.data;
    const n = Math.min(Math.floor(amount), d.gold);
    if (n <= 0) return 0;
    d.gold -= n;
    d.bank += n;
    saveGame(d);
    return n;
  }

  /** 銀行からお金を引き出す。引き出した額を返す */
  withdraw(amount: number): number {
    const d = this.data;
    const n = Math.min(Math.floor(amount), d.bank);
    if (n <= 0) return 0;
    d.bank -= n;
    d.gold += n;
    saveGame(d);
    return n;
  }

  // ================================================================ UIから呼ばれる操作

  /** 神殿で EXP を SP に変える。all なら変えられるだけ変える。得た SP の数を返す */
  convertExp(all = false): number {
    const d = this.data;
    let n = 0;
    while (d.exp >= spCost(d.spBought)) {
      d.exp -= spCost(d.spBought);
      d.sp += 1;
      d.spBought += 1;
      n += 1;
      if (!all) break;
    }
    if (n > 0) saveGame(d);
    return n;
  }

  bookLv(bookId: string): number {
    return this.data.bookLv[bookId] ?? 0;
  }

  /** SPを使って本のレベルを上げる（かばんに入れている本だけ） */
  levelUpBook(bookId: string): boolean {
    const d = this.data;
    const b = bookById(bookId);
    const lv = this.bookLv(bookId);
    const cost = lvUpCost(lv);
    if (!d.books.includes(bookId) || !d.carried.includes(bookId)) return false;
    if (lv >= bookMaxLv(b) || d.sp < cost) return false;
    d.sp -= cost;
    d.bookLv[bookId] = lv + 1;
    this.ui.log(tr(`『${b.name}』が Lv${lv + 1} になった！`, `${b.name} reached Lv${lv + 1}!`), '#ffd84a');
    this.learnFromBook(bookId);
    return true;
  }

  /** 本のレベルに達したスキルを覚える。アクティブスキルは空いているスロットへ */
  private learnFromBook(bookId: string) {
    const d = this.data;
    const lv = this.bookLv(bookId);
    for (const id of bookById(bookId).skills) {
      const s = SKILLS[id];
      if (s.lv > lv || d.learned.includes(id)) continue;
      d.learned.push(id);
      if (s.kind === 'active') {
        const empty = d.hotbar.indexOf(null);
        if (empty >= 0) d.hotbar[empty] = id;
      }
      this.ui.log(tr(`わざ「${s.name}」を おぼえた！`, `Learned skill: ${s.name}!`), '#9fe870');
    }
  }

  assignSlot(id: string, slot: number) {
    const hb = this.data.hotbar;
    if (slot < 0 || slot >= HOTBAR_SIZE || !this.learned(id)) return;
    if (hb[slot] === id) {
      hb[slot] = null;
      return;
    }
    const prev = hb.indexOf(id);
    if (prev >= 0) hb[prev] = null;
    hb[slot] = id;
  }

  buyItem(kind: 'potion' | 'ether') {
    const price = this.priceOf('item', kind === 'potion' ? 30 : 40);
    if (this.data.gold < price) return;
    this.data.gold -= price;
    if (kind === 'potion') this.data.potions++;
    else this.data.ethers++;
    saveGame(this.data);
  }

  buyBook(id: string) {
    const b = bookById(id);
    const price = this.priceOf('book', b.price);
    if (!canRead(this.data) || b.source !== 'shop' || this.data.books.includes(id) || this.data.gold < price || this.data.maxFloor < b.minFloor) return;
    this.data.gold -= price;
    this.acquireBook(id, tr('かった', 'bought'));
    saveGame(this.data);
  }

  /** 武器防具屋：買ってそのまま装備する（外した装備はわが家のボックスへ） */
  buyEquip(kind: 'weapon' | 'armor', id: string) {
    const d = this.data;
    const def = kind === 'weapon' ? WEAPONS.find((w) => w.id === id) : ARMORS.find((a) => a.id === id);
    const owned = kind === 'weapon' ? d.weapons : d.armors;
    const price = def ? this.priceOf(kind, def.price) : 0;
    if (!def || owned.includes(id) || d.gold < price || d.maxFloor < def.minFloor) return;
    d.gold -= price;
    owned.push(id);
    this.ui.log(tr(`${def.name}を かった！`, `Bought ${def.name}!`), '#ffd84a');
    this.wearNew(kind, id);
  }

  /** 手に入れた装備をその場で身につけ、外した装備はわが家のボックスへ送る */
  private wearNew(kind: 'weapon' | 'armor', id: string) {
    const d = this.data;
    const prev = kind === 'weapon' ? weaponById(d.weapon) : armorById(d.armor);
    this.equip(kind, id);
    this.ui.log(
      tr(
        `はずした ${eqName(prev.name, this.plusOf(prev.id))} は、家の ボックスに しまった。`,
        `Sent unequipped ${eqName(prev.name, this.plusOf(prev.id))} to your box at home.`,
      ),
    );
  }

  /** 武器防具屋に装備を売る。装備中の品と最初の装備は売れない。鍛えた分（+n）はなくなる */
  sellEquip(kind: 'weapon' | 'armor', id: string): boolean {
    const d = this.data;
    const def = kind === 'weapon' ? weaponById(id) : armorById(id);
    const owned = kind === 'weapon' ? d.weapons : d.armors;
    const worn = kind === 'weapon' ? d.weapon : d.armor;
    const plus = this.plusOf(id);
    const price = eqSellPrice(def.price, plus);
    if (def.id !== id || !owned.includes(id) || worn === id || price <= 0) return false;
    d.gold += price;
    owned.splice(owned.indexOf(id), 1);
    delete d.plus[id];
    this.ui.log(tr(`${eqName(def.name, plus)}を ${price} G で 売った。`, `Sold ${eqName(def.name, plus)} for ${price} G.`), '#ffd84a');
    saveGame(d);
    return true;
  }

  /** 鍛冶場：持っている武器・防具を代金を払って +1 する */
  forge(kind: 'weapon' | 'armor', id: string): boolean {
    const d = this.data;
    const def = kind === 'weapon' ? weaponById(id) : armorById(id);
    const owned = kind === 'weapon' ? d.weapons : d.armors;
    const plus = this.plusOf(id);
    const cost = this.priceOf('forge', forgeCost(def.price, plus));
    const need = forgeOre(plus);
    if (def.id !== id || !owned.includes(id) || plus >= MAX_PLUS || d.gold < cost || this.oreOf(need.ore.id) < need.n) return false;
    d.gold -= cost;
    d.ores[need.ore.id] -= need.n;
    d.plus[id] = plus + 1;
    this.ui.log(
      tr(
        `おやかたが ${def.name} を きたえた！ → ${eqName(def.name, plus + 1)}`,
        `Blacksmith forged ${def.name}! -> ${eqName(def.name, plus + 1)}`,
      ),
      '#ffb060',
    );
    saveGame(d);
    return true;
  }

  oreOf(id: string): number {
    return this.data.ores[id] ?? 0;
  }

  matOf(id: string): number {
    return this.data.mats[id] ?? 0;
  }

  /** レシピの素材とお金が足りているか */
  canCraft(r: Recipe): boolean {
    if (this.data.gold < this.priceOf('craft', r.gold)) return false;
    for (const [id, n] of Object.entries(r.ores)) if (this.oreOf(id) < n) return false;
    for (const [id, n] of Object.entries(r.mats)) if (this.matOf(id) < n) return false;
    return true;
  }

  /** 鍛冶場：鉱石と魔物の素材から、作成専用の武器・防具を作ってそのまま装備する（外した装備はボックスへ） */
  craftEquip(kind: 'weapon' | 'armor', id: string): boolean {
    const d = this.data;
    const def = kind === 'weapon' ? WEAPONS.find((x) => x.id === id) : ARMORS.find((x) => x.id === id);
    const owned = kind === 'weapon' ? d.weapons : d.armors;
    if (!def?.craft || owned.includes(id) || d.maxFloor < def.minFloor || !this.canCraft(def.craft)) return false;
    const r = def.craft;
    d.gold -= this.priceOf('craft', r.gold);
    for (const [k, n] of Object.entries(r.ores)) d.ores[k] -= n;
    for (const [k, n] of Object.entries(r.mats)) d.mats[k] -= n;
    owned.push(id);
    this.ui.log(tr(`おやかたが ${def.name} を 作った！`, `Blacksmith crafted ${def.name}!`), '#ffb060');
    this.wearNew(kind, id);
    return true;
  }

  private gainOre(id: string, n: number) {
    this.data.ores[id] = this.oreOf(id) + n;
  }

  /** 鉱脈をたたく。3回で崩れて鉱石がこぼれ出る */
  private mineVein(v: Vein) {
    const p = this.player;
    if (p.attackAnim > 0) return;
    const ore = oreById(v.ore);
    const vx = (v.tx + 0.5) * TILE;
    const vy = (v.ty + 0.5) * TILE;
    const dx = vx - p.x;
    const dy = vy - p.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      p.dir = 'side';
      p.facing = dx < 0 ? -1 : 1;
    } else p.dir = dy < 0 ? 'up' : 'down';
    this.swing(0.26);
    v.hits--;
    this.burst(vx, vy - 12, '#9a90a8', 6, 70);
    this.burst(vx, vy - 12, ore.color[0], 4, 90);
    // 画面ではなく鉱脈だけを揺らす
    v.shake = VEIN_SHAKE;
    playSe('mine');
    if (v.hits > 0) {
      this.comicFloat(vx, vy - 34, tr('カン！', 'CLINK!'), '#e8e0d0', 'comic', 0.96);
      return;
    }
    v.mined = true;
    playSe('mineBreak');
    const n = 2 + (Math.random() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      this.pickups.push({ x: vx + rand(-12, 12), y: vy + rand(4, 14), kind: 'ore', ore: ore.id, amount: 1, t: 0 });
    }
    this.burst(vx, vy - 10, ore.color[0], 16, 120);
    this.ui.log(tr(`${ore.name}を ほりだした！`, `Mined ${ore.name}!`), ore.color[0]);
  }

  /** 持っている武器・防具に持ち替える（ふだんはわが家のボックスから） */
  equip(kind: 'weapon' | 'armor', id: string) {
    const d = this.data;
    if (!(kind === 'weapon' ? d.weapons : d.armors).includes(id)) return;
    if (kind === 'weapon') d.weapon = id;
    else d.armor = id;
    saveGame(d);
  }

  // ---------------------------------------------------------------- 町の1日とセール

  /** 何日目か（夜明けで変わる） */
  get day(): number {
    return dayOf(this.data.minutes);
  }

  /** 今日のセール（ない日は null） */
  todaySale(): SaleDef | null {
    return saleOfDay(this.day);
  }

  /** 今日のセールで割り引いた値段 */
  priceOf(target: SaleTarget, base: number): number {
    const s = this.todaySale();
    return s && s.target === target ? discount(base, s.off) : base;
  }

  /** 時計を動かし始める（時間帯の知らせを出し直さないように、いまの時間帯を覚える） */
  private startClock() {
    this.phase = phaseOf(this.data.minutes);
    this.saleToldDay = 0;
    this.tellSale();
  }

  /** 時間を進める（メニューを開いているあいだは止まる） */
  private advanceClock(dt: number) {
    const d = this.data;
    const before = this.day;
    d.minutes += dt * GAME_MIN_PER_SEC;
    if (this.day !== before) this.newDay();
    const ph = phaseOf(d.minutes);
    if (ph === this.phase) return;
    this.phase = ph;
    if (this.scene !== 'town') return;
    if (ph === 'dusk') this.ui.log(tr('日が かたむいてきた。町が 夕やけ色になる。', 'The sun is setting, painting the town in twilight.'), '#ffb070');
    else if (ph === 'night') this.ui.log(tr('夜になった。あかりが ともる。', 'Night has fallen. Town lamps light up.'), '#a8b8ff');
  }

  /** 夜が明けて新しい日になった */
  private newDay() {
    if (this.scene === 'town') this.banner(tr(`${this.day}日目の朝`, `Day ${this.day} Morning`));
    this.ui.log(tr(`朝になった。${this.day}日目の 朝だ。`, `Dawn breaks. Day ${this.day} begins.`), '#ffe0a0');
    this.phase = phaseOf(this.data.minutes);
    this.tellSale();
  }

  /** 今日のセールを知らせる（1日に1回） */
  private tellSale() {
    const day = this.day;
    if (this.saleToldDay === day) return;
    this.saleToldDay = day;
    const s = this.todaySale();
    if (!s) return;
    const shop = s.shop === 'shop' ? tr('道具屋', 'Item Shop') : tr('ぶき・ぼうぐ屋', 'Smithy');
    this.ui.log(
      tr(
        `🏷️ きょうは ${shop}で ${s.name}が ${offText(s.off)}の セール中！`,
        `🏷️ Today's Sale at ${shop}: ${s.name} ${offText(s.off)}!`,
      ),
      '#ff8a8a',
    );
  }

  /** 暗転を始める。暗くなりきったところで mid を呼ぶ（そのあいだ時間も操作も止まる） */
  private startBlackout(len: BlackoutLen, mid: () => void) {
    if (this.blackout) return;
    this.player.moving = false;
    this.player.sitting = false;
    this.interact = null;
    this.blackout = { t: 0, len, mid };
  }

  /** ベッドで休む。暗転して、暗いあいだに眠る */
  private sleep() {
    playSe('rest');
    this.startBlackout(BLACKOUT_SLEEP, () => this.doSleep());
  }

  /** 3時間眠る */
  private doSleep() {
    const before = this.day;
    this.data.minutes = sleepUntil(this.data.minutes);
    this.rest(
      this.day !== before
        ? tr('ぐっすり ねむって 朝になった。', 'Slept soundly until morning.')
        : tr('ベッドで 3時間 休んだ。', 'Rested in bed for 3 hours.'),
    );
    this.phase = phaseOf(this.data.minutes);
    if (this.day !== before) {
      this.banner(tr(`${this.day}日目の朝`, `Day ${this.day} Morning`));
      this.tellSale();
    }
  }

  rest(msg = tr('ぐっすり 休んだ。', 'Rested well.')) {
    this.player.hp = MAX_HP;
    this.player.mp = MAX_MP;
    const saved = saveGame(this.data);
    this.ui.log(
      tr(
        `${msg} HPと MPが ぜんかいふく！（${saved ? 'セーブしました' : 'このブラウザでは 保存できません'}）`,
        `${msg} HP & MP fully restored! (${saved ? 'Saved' : 'Unable to save in this browser'})`,
      ),
      '#9fe870',
    );
  }

  // ================================================================ 更新

  private update(dt: number) {
    this.time += dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.shake > 0) this.shake -= dt;
    for (const v of this.veins) if (v.shake) v.shake = Math.max(0, v.shake - dt);

    const inp = this.input;
    if (this.ui.modalOpen) {
      this.ui.handleKeys(inp);
      return;
    }
    if (!this.started) return;
    // 暗転中は時間も操作も止める
    if (this.blackout) {
      const b = this.blackout;
      b.t += dt;
      if (b.mid && b.t >= b.len.out) {
        const mid = b.mid;
        b.mid = null;
        mid();
      }
      if (b.t >= b.len.out + b.len.hold + b.len.in) this.blackout = null;
      return;
    }
    if (this.finale) {
      const f = this.finale;
      this.player.moving = false;
      this.updateCorpses(dt);
      this.updateEffects(dt);
      this.updateCamera(dt);
      if (f.c.t >= f.until) {
        this.finale = null;
        f.then?.();
      }
      return;
    }
    const scene = this.pendingScene();
    if (scene) {
      this.playScene(scene);
      return;
    }
    const tut = this.pendingTutorial();
    if (tut) {
      this.playTutorial(tut);
      return;
    }
    this.advanceClock(dt);
    // スキルブック・装備・アイテムのウィンドウ（Tab は前回のタブで開く）
    const tab = menuTabKey(inp);
    if (tab || inp.pressed('Tab')) {
      this.ui.showMenu(tab ?? undefined);
      return;
    }
    if (this.resonance && inp.pressed('KeyG')) {
      this.resPage = (this.resPage + 1) % this.resPages;
      playSe('cast', 0.5);
    }
    if (this.hasShiori && inp.pressed('KeyT')) {
      this.askShiori();
      return;
    }
    if (inp.pressed('Escape')) {
      this.ui.showHelp();
      return;
    }

    this.updatePlayer(dt);
    this.updateShiori(dt);
    // 力尽きたら、そのフレームの残りは進めない（同時に起きたことでゲームオーバーの画面が上書きされないように）
    for (const e of this.enemies) {
      if (e.alive) this.updateEnemy(e, dt);
      if (this.player.hp <= 0) return;
    }
    this.updatePope(dt);
    this.updateHazards(dt);
    if (this.player.hp <= 0) return;
    this.separateEnemies();
    this.enemies = this.enemies.filter((e) => e.alive);
    this.updateProjectiles(dt);
    if (this.player.hp <= 0) return;
    this.updatePickups(dt);
    this.updateCorpses(dt);
    this.updateEffects(dt);
    if (this.scene === 'dungeon') {
      this.updateExplore();
      this.checkTraps();
      if (this.player.hp <= 0) return;
    }
    this.interact = this.findInteract();
    if (this.interact && inp.pressed('KeyE', 'Enter')) {
      this.player.sitting = false;
      this.interact.act();
    }
    this.updateCamera(dt);
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    const inp = this.input;
    let mx = (inp.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (inp.isDown('KeyA', 'ArrowLeft') ? 1 : 0);
    let my = (inp.isDown('KeyS', 'ArrowDown') ? 1 : 0) - (inp.isDown('KeyW', 'ArrowUp') ? 1 : 0);
    p.moving = mx !== 0 || my !== 0;
    const stepBefore = stepCount(p.anim);
    if (p.moving) {
      const l = Math.hypot(mx, my);
      mx /= l;
      my /= l;
      // Shift を押している間は向き（と攻撃の向き）を固定したまま平行移動する
      if (!inp.isDown('ShiftLeft', 'ShiftRight')) {
        p.aimX = mx;
        p.aimY = my;
        if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
        // 上下の入力が強いときは正面/背中、それ以外（斜めを含む）は横向き
        p.dir = Math.abs(my) > Math.abs(mx) ? (my > 0 ? 'down' : 'up') : 'side';
      }
      p.anim += dt * (p.speedBuff > 0 ? 1.7 : 1);
    }
    const fromX = p.x;
    const fromY = p.y;
    // 夜翼の外套で少し速くなる
    const speed = 130 * (p.speedBuff > 0 ? 1.7 : 1) * (this.armorEffect === 'swift' ? 1.15 : 1);
    moveBox(this.map, p, (mx * speed + p.kbx) * dt, (my * speed + p.kby) * dt);
    // 足が地面に着いた瞬間に足音。壁に向かって足踏みしているだけなら鳴らさない
    if (p.moving && stepCount(p.anim) !== stepBefore && dist(p.x, p.y, fromX, fromY) > speed * dt * 0.2) this.footstep();
    const decay = Math.min(1, dt * 10);
    p.kbx -= p.kbx * decay;
    p.kby -= p.kby * decay;

    p.invuln = Math.max(0, p.invuln - dt);
    p.attackCd = Math.max(0, p.attackCd - dt);
    p.attackAnim = Math.max(0, p.attackAnim - dt);
    if (p.windup > 0) {
      p.windup -= dt;
      if (p.windup <= 0) {
        p.windup = 0;
        this.releaseAttack();
      }
    }
    if (p.castId) {
      p.castT -= dt;
      if (p.castT <= 0) {
        const id = p.castId;
        p.castId = null;
        this.releaseSkill(id);
      }
    }
    p.speedBuff = Math.max(0, p.speedBuff - dt);
    p.barrier = Math.max(0, p.barrier - dt);
    for (const k in this.cooldowns) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);

    // 自然回復 (上限は常に100)
    p.mp = Math.min(MAX_MP, p.mp + (this.resonance ? 9 : this.has('mpregen') ? 3 : 1) * dt);
    if (this.has('regen')) p.hp = Math.min(MAX_HP, p.hp + 0.6 * dt);
    this.updateSit(dt);

    if (p.speedBuff > 0 && p.moving && Math.random() < 0.4) {
      this.effects.push({ type: 'particle', x: p.x - mx * 8, y: p.y + 4, t: 0, dur: 0.3, vx: -mx * 40, vy: -20, color: '#e8f4ff', size: 2 });
    }

    if (inp.isDown('Space', 'KeyJ')) this.attack();
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      if (inp.pressed(`Digit${i + 1}`, `Numpad${i + 1}`)) this.useSkill(this.slotSkill(i));
    }
    if (inp.pressed('KeyQ')) this.usePotion();
    if (inp.pressed('KeyR')) this.useEther();

    if (this.flameT > 0) {
      this.flameT -= dt;
      this.flameTick -= dt;
      if (this.flameTick <= 0) {
        this.flameTick = 0.3;
        for (const e of this.enemies) {
          if (e.alive && dist(p.x, p.y, e.x, e.y) < 74 + e.w / 2) this.hitEnemy(e, 8 + this.atk * 0.4, p.x, p.y, 60, 'fire');
        }
      }
    }
    if (this.bladesT > 0) {
      this.bladesT -= dt;
      this.bladesTick -= dt;
      if (this.bladesTick <= 0) {
        this.bladesTick = 0.15;
        const a = Math.random() * Math.PI * 2;
        const r = rand(20, 60);
        this.effects.push({ type: 'slash', x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r * 0.75, ang: a + rand(-1, 1), t: 0, dur: 0.2, size: rand(0.9, 1.3) });
        for (const e of this.enemies) {
          if (e.alive && dist(p.x, p.y, e.x, e.y) < 85 + e.w / 2) this.hitEnemy(e, 10 + this.atk * 0.6, p.x, p.y, 70, 'multi');
        }
      }
    }
    this.updateOrbit(dt);
    this.updateShieldArts(dt);
  }

  /** [X] で座る・立つ。座りきると体力が少しずつ回復する。動く・攻撃する・技を使う・攻撃を受けると立ち上がる */
  private updateSit(dt: number) {
    const p = this.player;
    const busy = p.moving || p.windup > 0 || p.attackAnim > 0 || p.castId !== null;
    if (busy) p.sitting = false;
    else if (this.input.pressed('KeyX')) {
      p.sitting = !p.sitting;
      this.footstep();
    }
    p.sitT = p.sitting ? Math.min(1, p.sitT + dt / SIT_DOWN) : Math.max(0, p.sitT - dt / SIT_UP);
    if (!p.sitting || p.sitT < 1 || p.hp >= MAX_HP) return;
    p.hp = Math.min(MAX_HP, p.hp + SIT_HEAL * dt);
    if (Math.random() < dt * 6) {
      this.effects.push({ type: 'particle', x: p.x + rand(-12, 12), y: p.y + rand(-6, 6), t: 0, dur: rand(0.6, 1), vx: 0, vy: -28, color: '#7af07a', size: 2 });
    }
  }

  /** 足音。足もとの地面で音が変わる。速く走っているときは鳴りすぎないよう間引く */
  private footstep() {
    if (this.time - this.lastStepT < STEP_MIN_GAP) return;
    this.lastStepT = this.time;
    const p = this.player;
    const t = this.map.get(Math.floor(p.x / TILE), Math.floor((p.y + p.h / 2 - 1) / TILE));
    playFootstep(this.scene === 'home' ? 'wood' : this.scene === 'dungeon' ? 'stone' : t === T.PATH ? 'dirt' : 'grass', stepCount(p.anim) % 2 === 0);
  }

  /** 技の予備動作で、まわりから体へ吸いこまれていく光の粒（k: 予備動作の進み具合） */
  private drawCastSparks(x: number, y: number, k: number, color: string) {
    const ctx = this.ctx;
    const n = 8;
    ctx.save();
    ctx.fillStyle = color;
    for (let i = 0; i < n; i++) {
      // 粒ごとに時間をずらして、外から内へ渦を巻きながら近づく
      const f = (this.time * 2.6 + i / n) % 1;
      const r = 34 * (1 - f) + 4;
      const a = (i / n) * Math.PI * 2 + f * 2.2;
      ctx.globalAlpha = Math.min(1, f * 3) * (0.4 + 0.6 * k);
      const sz = 1 + (1 - f) * 1.2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.75, sz, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** 旋舞剣の i 本目の剣の位置（足もとの高さ） */
  private orbitPos(i: number): { x: number; y: number; a: number } {
    const p = this.player;
    const a = this.orbitAng + this.orbit[i];
    return { x: p.x + Math.cos(a) * ORBIT_RX, y: p.y + Math.sin(a) * ORBIT_RY, a };
  }

  /** 旋舞剣の剣を増やす（最大 ORBIT_MAX 本）。新しい剣は、いちばん大きく空いているすきまに入る */
  private addOrbit(n: number) {
    const TAU = Math.PI * 2;
    const wrap = (a: number) => ((a % TAU) + TAU) % TAU;
    if (this.orbit.length === 0) {
      const m = Math.min(n, ORBIT_MAX);
      this.orbit = Array.from({ length: m }, (_, i) => (i * TAU) / m);
      return;
    }
    for (let k = 0; k < n && this.orbit.length < ORBIT_MAX; k++) {
      // 1本目から見た角度の順に並べ、いちばん広いすきまの真ん中に入れる
      const base = this.orbit[0];
      const rel = this.orbit.map((o) => wrap(o - base)).sort((a, b) => a - b);
      let gap = -1;
      let at = 0;
      for (let i = 0; i < rel.length; i++) {
        const next = i + 1 < rel.length ? rel[i + 1] : TAU;
        if (next - rel[i] > gap) {
          gap = next - rel[i];
          at = rel[i] + gap / 2;
        }
      }
      rel.push(at);
      rel.sort((a, b) => a - b);
      this.orbit = rel.map((r) => base + r);
    }
  }

  /** 旋舞剣：剣を回し、敵に当たった剣はダメージを与えて消える。残った剣は等間隔に並び直す */
  private updateOrbit(dt: number) {
    const n = this.orbit.length;
    if (n === 0) return;
    const p = this.player;
    this.orbitAng += dt * 4.5;
    // 等間隔の位置へなめらかに寄せる（1本目を基準に、並び順はそのまま）
    const TAU = Math.PI * 2;
    const k = Math.min(1, dt * 6);
    for (let i = 1; i < n; i++) {
      const want = this.orbit[0] + (i * TAU) / n;
      let d = (want - this.orbit[i]) % TAU;
      if (d > Math.PI) d -= TAU;
      if (d < -Math.PI) d += TAU;
      this.orbit[i] += d * k;
    }
    for (let i = this.orbit.length - 1; i >= 0; i--) {
      const b = this.orbitPos(i);
      const e = this.enemies.find((e) => e.alive && dist(b.x, b.y, e.x, e.y) < 10 + e.w / 2);
      if (!e) continue;
      this.orbit.splice(i, 1);
      this.hitEnemy(e, 30 + this.atk * 1.6, p.x, p.y, 280, 'multi');
      this.effects.push({ type: 'slash', x: b.x, y: b.y, ang: b.a + Math.PI / 2, t: 0, dur: 0.2, size: 1.1 });
      this.burst(b.x, b.y - 16, '#ff9a70', 10, 90);
    }
  }

  /** 鉄壁・反射の盾・聖域・奥義不落の時間経過 */
  private updateShieldArts(dt: number) {
    const p = this.player;
    this.ironwallT = Math.max(0, this.ironwallT - dt);
    this.reflectT = Math.max(0, this.reflectT - dt);
    if (this.sanctT > 0) {
      this.sanctT -= dt;
      p.hp = Math.min(MAX_HP, p.hp + 4 * dt);
      for (const e of this.enemies) {
        const d = dist(p.x, p.y, e.x, e.y);
        if (!e.alive || d > 70 + e.w / 2 || d < 0.01) continue;
        const k = e.def.id === 'golem' || e.def.boss ? 0.4 : 1;
        e.kbx = ((e.x - p.x) / d) * 240 * k;
        e.kby = ((e.y - p.y) / d) * 240 * k;
      }
      if (Math.random() < 0.3) {
        const a = Math.random() * Math.PI * 2;
        this.effects.push({ type: 'particle', x: p.x + Math.cos(a) * rand(10, 66), y: p.y + Math.sin(a) * rand(8, 46), t: 0, dur: 0.7, vx: 0, vy: -40, color: '#fff0a0', size: 2 });
      }
    }
    if (this.bulwarkT > 0) {
      this.bulwarkT -= dt;
      if (this.bulwarkT <= 0) {
        // 受け止めきったら衝撃波
        playSe('bulwarkEnd');
        this.ring(p.x, p.y, 10, 140, '#ffe080', 0.5);
        this.ring(p.x, p.y, 10, 100, '#ffffff', 0.35);
        this.burst(p.x, p.y - 14, '#ffe080', 24, 160);
        this.shake = 0.3;
        for (const e of this.enemies) {
          if (e.alive && dist(p.x, p.y, e.x, e.y) < 130 + e.w / 2) this.hitEnemy(e, 40 + this.stat('def') * 2, p.x, p.y, 420, 'heavy');
        }
      }
    }
  }

  usePotion() {
    const p = this.player;
    if (this.data.potions <= 0) return this.float(p.x, p.y - 34, tr('かいふく薬がない', 'No Potions'), '#ff9090');
    if (p.hp >= MAX_HP) return this.float(p.x, p.y - 34, tr('HPは まんたん', 'HP Full'), '#cccccc');
    this.data.potions--;
    p.hp = Math.min(MAX_HP, p.hp + 50);
    this.comicFloat(p.x, p.y - 34, tr('シャララーン', 'SPARKLE!'), '#7af07a', 'heal', 1.0);
    this.burst(p.x, p.y - 12, '#7af07a', 12, 60);
  }

  useEther() {
    const p = this.player;
    if (this.data.ethers <= 0) return this.float(p.x, p.y - 34, tr('エーテルがない', 'No Ethers'), '#ff9090');
    if (p.mp >= MAX_MP) return this.float(p.x, p.y - 34, tr('MPは まんたん', 'MP Full'), '#cccccc');
    this.data.ethers--;
    p.mp = Math.min(MAX_MP, p.mp + 50);
    this.comicFloat(p.x, p.y - 34, tr('シュワ〜ン', 'REFRESH!'), '#7ab8ff', 'heal', 1.0);
    this.burst(p.x, p.y - 12, '#7ab8ff', 12, 60);
  }

  /** 通常攻撃：まず予備動作（振りかぶる・杖に力をためる・盾を引く）に入り、終わった瞬間に攻撃が出る */
  private attack() {
    const p = this.player;
    if (p.attackCd > 0 || p.windup > 0 || p.castId) return;
    const wind = this.weaponType === 'sword' ? (this.has('combo') ? 0.07 : 0.1) : 0.12;
    const cd = this.weaponType === 'staff' ? 0.38 : this.weaponType === 'shield' ? 0.4 : this.has('combo') ? 0.22 : 0.32;
    p.windup = p.windDur = wind;
    // 間隔は押した時から数える（どの攻撃も同じだけ遅れて出るので、攻撃と攻撃の間隔は前と変わらない）
    p.attackCd = cd;
  }

  private releaseAttack() {
    const p = this.player;
    playSe(this.weaponType);
    if (this.weaponType === 'staff') {
      // 杖：魔力の弾を放つ
      this.swing(0.24);
      this.projectiles.push({ x: p.x + p.aimX * 12, y: p.y + p.aimY * 12, vx: p.aimX * 360, vy: p.aimY * 360, r: 6, dmg: 7 + this.mag * 0.9, life: 0.45, maxLife: 0.45, from: 'player', kind: 'orb' });
      return;
    }
    if (this.weaponType === 'shield') {
      // 盾：盾で殴る（シールドバッシュ）。威力は控えめだが大きく吹き飛ばす（剣の倍以上）
      this.swing(0.26);
      const bx = p.x + p.aimX * 18;
      const by = p.y + p.aimY * 16;
      this.ring(bx, by, 4, 20, '#f0e8d8', 0.18);
      for (const e of this.enemies) {
        if (e.alive && dist(bx, by, e.x, e.y) < 20 + e.w / 2) this.hitEnemy(e, 8 + this.atk * 0.8 + this.stat('def') * 0.3, p.x, p.y, 510, 'bash');
      }
      return;
    }
    this.swing(this.has('combo') ? 0.18 : 0.24);
    const ax = p.x + p.aimX * 20;
    const ay = p.y + p.aimY * 18;
    this.effects.push({ type: 'slash', x: ax, y: ay, ang: Math.atan2(p.aimY, p.aimX), t: 0, dur: 0.18 });
    const dmg = 10 + this.atk;
    for (const e of this.enemies) {
      if (e.alive && dist(ax, ay, e.x, e.y) < 22 + e.w / 2) this.hitEnemy(e, dmg, p.x, p.y, 220, 'slash');
    }
  }

  // ================================================================ スキル

  useSkill(id: string | null) {
    if (!id) return;
    const s = SKILLS[id];
    if (!s || s.kind !== 'active') return;
    const block = this.skillBlock(id);
    if (block) {
      this.float(this.player.x, this.player.y - 34, block, '#cccccc');
      return;
    }
    if ((this.cooldowns[id] ?? 0) > 0) return;
    const p = this.player;
    // 別の技の予備動作中は使えない
    if (p.castId) return;
    const mp = this.mpCost(id);
    if (p.mp < mp) {
      this.float(p.x, p.y - 34, tr('MPが たりない', 'Not enough MP'), '#7ab8ff');
      return;
    }
    if (!this.canCast(id)) return;
    // 予備動作に入る。終わった瞬間に技が出て、MPとクールタイムはそのときに使う
    p.windup = 0;
    p.castId = id;
    p.castT = p.castDur = skillCast(id).t;
    // すばやい技は、ためる音を出さない
    if (p.castDur >= 0.25) playSe('cast');
  }

  /** 技の予備動作が終わった瞬間 */
  private releaseSkill(id: string) {
    const p = this.player;
    const mp = this.mpCost(id);
    if (p.mp < mp || this.skillBlock(id)) return;
    if (!this.castSkill(id)) return;
    playSe(id);
    p.mp -= mp;
    this.cooldowns[id] = SKILLS[id].cd * (this.resonance ? 0.6 : 1);
    // 共鳴：ちがう技を使うほど高まる
    if (this.resonance && !this.resUsed.has(id)) {
      this.resUsed.add(id);
      this.comicFloat(p.x, p.y - 48, tr('カッ！！', 'FLASH!!'), '#8fd8ff', 'buff', 1.08);
      this.ring(p.x, p.y, 8, 50 + this.resUsed.size * 4, '#8fd8ff', 0.5);
    }
  }

  /**
   * 予備動作に入る前に、いま使える技か確かめる（使えなければ理由を出す）。
   * 予備動作のあいだに状況が変わることもあるので、発動の瞬間にも castSkill が同じことを確かめる
   */
  private canCast(id: string): boolean {
    const p = this.player;
    const no = (msg: string) => {
      this.float(p.x, p.y - 34, msg, '#cccccc');
      return false;
    };
    const stance = SKILLS[id].stance;
    if (stance && this.stances.has(stance)) return no(tr(`もう ${STANCES[stance].name} だ`, `${STANCES[stance].name} active`));
    switch (id) {
      case 'heal':
        if (p.hp >= MAX_HP) return no(tr('HPは まんたん', 'HP Full'));
        break;
      case 'bolt':
        if (this.visibleEnemies(LIGHT_R + 10).length === 0) return no(tr('近くに てきがいない', 'No foes nearby'));
        break;
      case 'meteor':
        if (this.visibleEnemies(LIGHT_R + 60).length === 0) return no(tr('近くに てきがいない', 'No foes nearby'));
        break;
      case 'storm':
        if (this.visibleEnemies(LIGHT_R + 120).length === 0) return no(tr('近くに てきがいない', 'No foes nearby'));
        break;
      case 'zantetsu':
        if (this.orbit.length >= ORBIT_MAX) return no(tr(`けんは もう ${ORBIT_MAX}本 ある`, `Already ${ORBIT_MAX} blades`));
        break;
    }
    return true;
  }

  private visibleEnemies(range: number): Enemy[] {
    const p = this.player;
    return this.enemies
      .filter((e) => e.alive && dist(p.x, p.y, e.x, e.y) < range)
      .sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y));
  }

  /** スキルの効果を発動。発動できなければ false (MPは消費しない) */
  private castSkill(id: string): boolean {
    const p = this.player;
    const aim = Math.atan2(p.aimY, p.aimX);
    // 2段階の書の1段目：このフロアのあいだ続く状態に入る
    const stance = SKILLS[id].stance;
    if (stance) {
      const st = STANCES[stance];
      if (this.stances.has(stance)) {
        this.float(p.x, p.y - 34, tr(`もう ${st.name} だ`, `${st.name} active`), '#cccccc');
        return false;
      }
      this.stances.add(stance);
      this.ring(p.x, p.y, 10, 60, st.color, 0.5);
      this.burst(p.x, p.y - 14, st.color, 20, 90);
      this.comicFloat(p.x, p.y - 48, tr('ゴゴゴ…', 'SURGE!'), st.color, 'buff', 1.12);
      this.ui.log(
        tr(
          `${st.icon} ${st.name}になった！ このかいでは 2だん目の わざが 使える。`,
          `${st.icon} ${st.name} activated! Stage 2 skill unlocked for this floor.`,
        ),
        st.color,
      );
      return true;
    }
    switch (id) {
      // ---------------------------------------------------------------- 剣（攻撃力）
      case 'smash': {
        this.swing(0.3);
        const ax = p.x + p.aimX * 24;
        const ay = p.y + p.aimY * 20;
        this.effects.push({ type: 'slash', x: ax, y: ay, ang: aim, t: 0, dur: 0.26, size: 1.5 });
        this.burst(ax, ay - 12, '#ffe0a0', 8, 90);
        this.shake = Math.max(this.shake, 0.12);
        for (const e of this.enemies) {
          if (e.alive && dist(ax, ay, e.x, e.y) < 34 + e.w / 2) this.hitEnemy(e, 16 + this.atk * 1.5, p.x, p.y, 360, 'heavy');
        }
        return true;
      }
      case 'spin': {
        this.swing(0.28);
        this.ring(p.x, p.y, 20, 66, '#ffffff', 0.25);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          this.effects.push({ type: 'slash', x: p.x + Math.cos(a) * 30, y: p.y + Math.sin(a) * 24, ang: a, t: 0, dur: 0.22 });
        }
        for (const e of this.enemies) {
          if (e.alive && dist(p.x, p.y, e.x, e.y) < 64 + e.w / 2) this.hitEnemy(e, 18 + this.atk, p.x, p.y, 320, 'multi');
        }
        return true;
      }
      case 'dash':
        p.speedBuff = 4;
        this.ring(p.x, p.y, 10, 40, '#e8f4ff', 0.3);
        return true;
      case 'wave':
        this.swing(0.24);
        this.projectiles.push({ x: p.x + p.aimX * 14, y: p.y + p.aimY * 14, vx: p.aimX * 340, vy: p.aimY * 340, r: 12, dmg: 14 + this.atk, life: 0.65, maxLife: 0.65, from: 'player', kind: 'wave', hits: [] });
        return true;
      case 'rush': {
        const ox = p.x;
        const oy = p.y;
        const hit = new Set<Enemy>();
        for (let s = 0; s < 30; s++) {
          const nx = p.x + p.aimX * 4;
          const ny = p.y + p.aimY * 4;
          if (this.map.boxHits(nx, ny, p.w, p.h)) break;
          p.x = nx;
          p.y = ny;
          if (s % 10 === 5) this.effects.push({ type: 'after', x: p.x, y: p.y, t: 0, dur: 0.3, facing: p.facing, dir: p.dir });
          for (const e of this.enemies) {
            if (!e.alive || hit.has(e) || dist(p.x, p.y, e.x, e.y) >= 26 + e.w / 2) continue;
            hit.add(e);
            this.hitEnemy(e, 20 + this.atk * 1.2, p.x - p.aimX * 30, p.y - p.aimY * 30, 300, 'slash');
          }
        }
        this.effects.push({ type: 'after', x: ox, y: oy, t: 0, dur: 0.4, facing: p.facing, dir: p.dir });
        this.effects.push({ type: 'slash', x: p.x + p.aimX * 18, y: p.y + p.aimY * 14, ang: aim, t: 0, dur: 0.22, size: 1.2 });
        this.swing(0.25);
        p.invuln = Math.max(p.invuln, 0.35);
        return true;
      }
      case 'flame':
        this.flameT = 4;
        this.flameTick = 0;
        this.ring(p.x, p.y, 10, 74, '#ff8030', 0.3);
        return true;
      case 'blades':
        this.bladesT = 1.5;
        this.bladesTick = 0;
        this.ring(p.x, p.y, 10, 90, '#ffffff', 0.4);
        this.shake = 0.2;
        return true;
      // ---------------------------------------------------------------- 魔術（魔力）
      case 'firebolt':
        this.swing(0.2);
        this.projectiles.push({ x: p.x + p.aimX * 12, y: p.y + p.aimY * 12, vx: p.aimX * 300, vy: p.aimY * 300, r: 7, dmg: 12 + this.mag * 1.3, life: 0.8, maxLife: 0.8, from: 'player', kind: 'fireball' });
        return true;
      case 'heal': {
        if (p.hp >= MAX_HP) {
          this.float(p.x, p.y - 34, tr('HPは まんたん', 'HP Full'), '#cccccc');
          return false;
        }
        const amount = Math.round(25 + this.mag);
        p.hp = Math.min(MAX_HP, p.hp + amount);
        this.comicFloat(p.x, p.y - 34, amount >= 45 ? tr('キラララーン✨', 'RADIANT✨') : tr('シャララーン', 'SPARKLE!'), '#7af07a', 'heal', amount >= 45 ? 1.12 : 1.0);
        this.burst(p.x, p.y - 12, '#7af07a', 18, 70);
        this.ring(p.x, p.y, 8, 36, '#7af07a', 0.4);
        return true;
      }
      case 'barrier':
        p.barrier = 3;
        this.ring(p.x, p.y, 10, 30, '#c8a0ff', 0.3);
        return true;
      case 'bolt': {
        const targets = this.visibleEnemies(LIGHT_R + 10);
        if (targets.length === 0) {
          this.float(p.x, p.y - 34, tr('近くに てきがいない', 'No foes nearby'), '#cccccc');
          return false;
        }
        let from = { x: p.x, y: p.y - 14 };
        let cur: Enemy | undefined = targets[0];
        const hit = new Set<Enemy>();
        for (let i = 0; i < 3 && cur; i++) {
          hit.add(cur);
          this.lightning(from.x, from.y, cur.x, cur.y - 10);
          this.hitEnemy(cur, 28 + this.mag, from.x, from.y, 120, 'bolt');
          from = { x: cur.x, y: cur.y - 10 };
          const c: Enemy = cur;
          cur = this.enemies
            .filter((e) => e.alive && !hit.has(e) && dist(c.x, c.y, e.x, e.y) < 130)
            .sort((a, b) => dist(c.x, c.y, a.x, a.y) - dist(c.x, c.y, b.x, b.y))[0];
        }
        return true;
      }
      case 'frost': {
        this.ring(p.x, p.y, 10, 120, '#a8e8ff', 0.5);
        for (let i = 0; i < 24; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(20, 110);
          this.effects.push({ type: 'particle', x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r * 0.7, t: 0, dur: rand(0.5, 0.9), vx: 0, vy: -30, color: Math.random() < 0.5 ? '#e0f8ff' : '#80d0ff', size: 3 });
        }
        for (const e of this.enemies) {
          if (!e.alive || dist(p.x, p.y, e.x, e.y) >= 120 + e.w / 2) continue;
          this.hitEnemy(e, 20 + this.mag * 0.8, p.x, p.y, 40, 'frost');
          e.stun = Math.max(e.stun, 2.5);
        }
        return true;
      }
      // ---------------------------------------------------------------- 盾（防御力・攻撃力）
      case 'shieldbash': {
        this.swing(0.3);
        const bx = p.x + p.aimX * 22;
        const by = p.y + p.aimY * 18;
        this.ring(bx, by, 6, 36, '#f0e8d8', 0.25);
        this.burst(bx, by - 12, '#e8e0c8', 8, 90);
        this.shake = Math.max(this.shake, 0.14);
        for (const e of this.enemies) {
          if (!e.alive || dist(bx, by, e.x, e.y) >= 30 + e.w / 2) continue;
          this.hitEnemy(e, 14 + this.atk * 0.6 + this.stat('def') * 0.8, p.x, p.y, 450, 'bash');
          e.stun = Math.max(e.stun, 1.5);
        }
        return true;
      }
      case 'ironwall':
        this.ironwallT = 5;
        this.ring(p.x, p.y, 10, 40, '#a8c8f0', 0.35);
        this.comicFloat(p.x, p.y - 48, tr('ガッチリ！', 'FORTIFY!'), '#a8c8f0', 'buff', 1.05);
        return true;
      case 'charge': {
        const ox = p.x;
        const oy = p.y;
        const hit = new Set<Enemy>();
        const pow = 12 + this.atk * 0.5 + this.stat('def') * 0.8;
        for (let s = 0; s < 30; s++) {
          const nx = p.x + p.aimX * 4;
          const ny = p.y + p.aimY * 4;
          if (this.map.boxHits(nx, ny, p.w, p.h)) break;
          p.x = nx;
          p.y = ny;
          if (s % 10 === 5) this.effects.push({ type: 'after', x: p.x, y: p.y, t: 0, dur: 0.3, facing: p.facing, dir: p.dir });
          for (const e of this.enemies) {
            if (!e.alive || hit.has(e) || dist(p.x, p.y, e.x, e.y) >= 28 + e.w / 2) continue;
            hit.add(e);
            this.hitEnemy(e, pow, p.x - p.aimX * 10, p.y - p.aimY * 10, 420, 'bash');
            e.stun = Math.max(e.stun, 1.2);
          }
        }
        this.effects.push({ type: 'after', x: ox, y: oy, t: 0, dur: 0.4, facing: p.facing, dir: p.dir });
        this.ring(p.x + p.aimX * 14, p.y + p.aimY * 12, 6, 34, '#f0e8d8', 0.25);
        this.swing(0.26);
        p.invuln = Math.max(p.invuln, 0.35);
        return true;
      }
      case 'reflect':
        this.reflectT = 4;
        this.ring(p.x, p.y, 10, 34, '#ffe080', 0.3);
        return true;
      case 'sanctuary':
        this.sanctT = 6;
        this.ring(p.x, p.y, 10, 70, '#fff0a0', 0.5);
        return true;
      case 'bulwark':
        this.bulwarkT = 2.5;
        p.barrier = Math.max(p.barrier, 2.5);
        this.ring(p.x, p.y, 10, 44, '#ffe080', 0.4);
        this.comicFloat(p.x, p.y - 48, tr('ドォォン！！', 'AEGIS!!'), '#ffe080', 'buff', 1.18);
        return true;
      // ---------------------------------------------------------------- 2段階の書の2段目
      case 'zantetsu': // 旋舞剣（セーブとの互換のため id はそのまま）
        if (this.orbit.length >= ORBIT_MAX) {
          this.float(p.x, p.y - 34, tr(`けんは もう ${ORBIT_MAX}本 ある`, `Already ${ORBIT_MAX} blades`), '#cccccc');
          return false;
        }
        this.addOrbit(3);
        this.ring(p.x, p.y, 10, ORBIT_RX, '#ff9a70', 0.35);
        this.burst(p.x, p.y - 16, '#ffb090', 14, 80);
        return true;
      case 'meteor': {
        const targets = this.visibleEnemies(LIGHT_R + 60).slice(0, 3);
        if (targets.length === 0) {
          this.float(p.x, p.y - 34, tr('近くに てきがいない', 'No foes nearby'), '#cccccc');
          return false;
        }
        this.swing(0.3);
        for (const e of targets) {
          for (let i = 0; i < 3; i++) this.effects.push({ type: 'fall', x: e.x + rand(-8, 8), y: e.y + rand(-4, 4), t: -rand(0, 0.12), dur: 0.25 });
          this.explode(e.x, e.y, 40 + this.mag * 1.6);
        }
        this.shake = 0.3;
        return true;
      }
      case 'judgment': {
        this.swing(0.3);
        this.ring(p.x, p.y, 10, 180, '#fff0a0', 0.5);
        this.ring(p.x, p.y, 6, 120, '#ffffff', 0.35);
        this.burst(p.x, p.y - 6, '#ffe890', 36, 210);
        this.shake = 0.25;
        for (const e of this.enemies) {
          if (!e.alive || dist(p.x, p.y, e.x, e.y) >= 180 + e.w / 2) continue;
          this.hitEnemy(e, 25 + this.stat('def') * 1.4 + this.atk * 0.5, p.x, p.y, 400, 'heavy');
          e.stun = Math.max(e.stun, 2);
        }
        return true;
      }
      case 'storm': {
        const targets = this.visibleEnemies(LIGHT_R + 120);
        if (targets.length === 0) {
          this.float(p.x, p.y - 34, tr('近くに てきがいない', 'No foes nearby'), '#cccccc');
          return false;
        }
        for (const e of targets) {
          this.lightning(e.x + rand(-20, 20), e.y - 220, e.x, e.y - 10);
          this.hitEnemy(e, 40 + this.mag * 1.5, e.x, e.y - 1, 80, 'bolt');
        }
        this.shake = 0.3;
        return true;
      }
    }
    return false;
  }

  private lightning(x1: number, y1: number, x2: number, y2: number) {
    const pts = [{ x: x1, y: y1 }];
    const n = 7;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      pts.push({ x: x1 + (x2 - x1) * t + rand(-10, 10), y: y1 + (y2 - y1) * t + rand(-10, 10) });
    }
    pts.push({ x: x2, y: y2 });
    this.effects.push({ type: 'bolt', x: x2, y: y2, t: 0, dur: 0.25, pts });
    this.burst(x2, y2, '#bfefff', 8, 80);
  }

  private explode(x: number, y: number, dmg: number) {
    this.ring(x, y, 8, 64, '#ffb030', 0.35);
    this.burst(x, y - 8, '#ff8030', 22, 140);
    this.burst(x, y - 8, '#ffe060', 10, 90);
    this.shake = 0.18;
    for (const e of this.enemies) {
      if (e.alive && dist(x, y, e.x, e.y) < 60 + e.w / 2) this.hitEnemy(e, dmg, x, y, 280, 'fire');
    }
  }

  // ================================================================ 戦闘

  /** 場所のある効果音。プレイヤーから遠いほど小さくする */
  private playSeAt(name: SeName, x: number, y: number) {
    playSe(name, 1 - dist(x, y, this.player.x, this.player.y) / SE_RANGE);
  }

  hitEnemy(e: Enemy, base: number, fx: number, fy: number, kb: number, kind: HitKind = 'slash') {
    if (!e.alive) return;
    // 運が高いほど会心の一撃（1.5倍）が出やすい
    const crit = Math.random() < critRate(this.stat('luck'));
    const dmg = Math.max(1, Math.round(base * rand(0.9, 1.1) * (crit ? 1.5 : 1) * this.resMult));
    const hpBefore = e.hp;
    e.hp -= dmg;
    // 教主オルドは、次の段階に入るまで体力がそこより減らない
    if (e.def.look === 'pope' && this.popePhase < 2) e.hp = Math.max(e.hp, Math.ceil(e.maxHp * (this.popePhase === 0 ? 0.6 : 0.25)));
    e.flash = 0.12;
    this.playSeAt(crit ? 'crit' : 'hit', e.x, e.y);
    if (!e.aggro) this.notice(e);
    const d = Math.max(1, dist(fx, fy, e.x, e.y));
    const k = e.def.id === 'golem' || e.def.boss ? kb * 0.25 : kb;
    const dx = (e.x - fx) / d;
    e.kbx += dx * k;
    e.kby += ((e.y - fy) / d) * k;
    const hit = pickComicHit(kind, dmg, crit);
    this.comicFloat(e.x + rand(-8, 8), e.y + e.h / 2 - e.def.height - hoverOf(e, this.time) - 6, hit.text, hit.color, hit.style, hit.scale, dx);
    // 実際に減らした体力のぶんだけ吸収する（倒したときの余りは数えない）
    this.absorb(e, hpBefore - Math.max(0, e.hp));
    if (e.hp <= 0) this.killEnemy(e);
  }

  /** HP/MP吸収：吸血の剣・骸骨の鎧は体力、霊魂の杖はMPが、与えたダメージに比例して戻る */
  private absorb(e: Enemy, dealt: number) {
    const p = this.player;
    if (dealt <= 0 || p.hp <= 0) return;
    const hpRate = (this.weaponEffect === 'drain' ? DRAIN_RATE : 0) + (this.armorEffect === 'vigor' ? VIGOR_RATE : 0);
    if (hpRate > 0 && p.hp < MAX_HP) {
      p.hp = Math.min(MAX_HP, p.hp + dealt * hpRate);
      this.burst(e.x, e.y - 10, '#ff5070', 3, 50);
    }
    if (this.weaponEffect === 'soul' && p.mp < MAX_MP) {
      p.mp = Math.min(MAX_MP, p.mp + dealt * SOUL_RATE);
      this.burst(e.x, e.y - 10, '#a8f4ff', 3, 50);
    }
  }

  /** 倒れた敵の死亡モーションを始める */
  private fell(e: Enemy): Corpse {
    const c = makeCorpse(e, this.player.x, this.time);
    this.corpses.push(c);
    return c;
  }

  /** 物語と昇格試験のボスが倒れきるのを見せてから、then を呼ぶ */
  private showFinale(c: Corpse, then?: () => void) {
    this.finale = { c, until: corpseReady(c), then };
  }

  private updateCorpses(dt: number) {
    for (const c of this.corpses) {
      const { e } = c;
      const before = c.t;
      c.t += dt;
      moveBox(this.map, e, c.vx * dt, c.vy * dt);
      const decay = Math.min(1, dt * 10);
      c.vx -= c.vx * decay;
      c.vy -= c.vy * decay;
      const pre = corpsePre(c);
      if (e.def.boss && c.t < pre && Math.random() < dt * 14) {
        this.burst(e.x + rand(-0.5, 0.5) * e.w, e.y - rand(0, e.def.height), Math.random() < 0.5 ? '#ffffff' : e.def.color, 6, 90);
      }
      if (before < pre && c.t >= pre) {
        if (e.def.boss) {
          this.ring(e.x, e.y - 10, 10, 120, '#fff4d0', 0.6);
          this.burst(e.x, e.y - e.def.height * 0.4, e.def.color, 36, 170);
        }
        if (e.def.boss || e.def.id === 'golem') this.shake = Math.max(this.shake, e.def.boss ? 0.4 : 0.15);
      }
    }
    this.corpses = this.corpses.filter((c) => c.t < corpseDur(c));
  }

  private killEnemy(e: Enemy) {
    e.alive = false;
    const c = this.fell(e);
    this.playSeAt(e.def.boss ? 'bossKill' : 'kill', e.x, e.y);
    this.data.exp += e.exp;
    this.float(e.x, e.y + e.h / 2 - e.def.height - hoverOf(e, this.time) - 16, `+${e.exp} EXP`, '#9fe870');
    this.burst(e.x, e.y - 8, e.def.color, 14, 90);
    const [g0, g1] = e.def.gold;
    const luck = this.stat('luck');
    const gold = Math.round((g0 + Math.random() * (g1 - g0)) * (1 + this.depth * 0.1) * goldMult(luck));
    this.pickups.push({ x: e.x, y: e.y, kind: 'gold', amount: gold, t: 0 });
    if (Math.random() < 0.05 * dropMult(luck)) {
      this.pickups.push({ x: e.x + rand(-10, 10), y: e.y + rand(-6, 6), kind: Math.random() < 0.6 ? 'potion' : 'ether', amount: 1, t: 0 });
    }
    const oreRate = (e.def.id === 'golem' ? 0.4 : 0.06) * dropMult(luck);
    if (Math.random() < oreRate) {
      this.pickups.push({ x: e.x + rand(-10, 10), y: e.y + rand(-6, 6), kind: 'ore', ore: rollOre(this.depth, Math.random()).id, amount: 1, t: 0 });
    }
    const mat = matOfEnemy(e.def.id);
    if (mat && Math.random() < matDropRate(e.def.id) * dropMult(luck)) {
      this.pickups.push({ x: e.x + rand(-10, 10), y: e.y + rand(-6, 6), kind: 'mat', mat: mat.id, amount: 1, t: 0 });
    }
    if (e.def.boss) {
      if (e.def.outro) {
        this.storyBossDown(e.def.outro);
        this.showFinale(c);
      } else if (this.dungeon?.trial) this.passTrial(c);
      else this.defeatBounty();
    }
    const cost = spCost(this.data.spBought);
    if (this.data.exp >= cost && this.data.exp - e.exp < cost) {
      this.ui.log(tr('EXPが たまった！ 町の しんでんで SPに かえてもらえるよ。', 'EXP ready! Convert it to SP at the Temple in town.'), '#9fe870');
    }
  }

  /** from は殴りかかってきた敵（巨像の盾のトゲで反撃する） */
  private damagePlayer(base: number, sx: number, sy: number, from?: Enemy) {
    const p = this.player;
    if (p.invuln > 0) return;
    p.sitting = false;
    if (p.barrier > 0) {
      this.comicFloat(p.x, p.y - 34, tr('ガキィン！', 'BLOCKED!'), '#c8a0ff', 'comic', 1.04);
      playSe('block');
      p.invuln = 0.3;
      return;
    }
    if (this.has('evade') && Math.random() < 0.2) {
      this.comicFloat(p.x, p.y - 34, tr('ヒュッ！', 'DODGE!'), '#e8f4ff', 'comic', 1.0);
      playSe('dodge');
      this.effects.push({ type: 'after', x: p.x, y: p.y, t: 0, dur: 0.3, facing: p.facing, dir: p.dir });
      p.invuln = 0.4;
      return;
    }
    // 巨像の鎧：受けるダメージ -10%、吹き飛ばされない
    const heavy = this.armorEffect === 'heavy';
    const dmg = Math.max(1, Math.round(base * this.damageTaken * (heavy ? 0.9 : 1)));
    p.hp -= dmg;
    playSe('hurt');
    const sturdy = this.has('sturdy');
    p.invuln = sturdy ? 1.3 : 0.8;
    const d = Math.max(1, dist(sx, sy, p.x, p.y));
    const dx = (p.x - sx) / d;
    if (!sturdy && !heavy) {
      p.kbx = dx * 260;
      p.kby = ((p.y - sy) / d) * 260;
    }
    this.shake = 0.2;
    const hurt = pickComicHurt(dmg);
    this.comicFloat(p.x, p.y - 34, hurt.text, hurt.color, 'hurt', hurt.scale, dx);
    if (p.hp <= 0) return this.die();
    if (from && from.alive && this.weaponEffect === 'thorns') {
      this.burst(from.x, from.y - 10, '#60e0ff', 8, 80);
      this.hitEnemy(from, this.stat('def'), p.x, p.y, 240, 'counter');
    }
    if (this.has('counter')) {
      this.ring(p.x, p.y, 8, 56, '#f0e8d8', 0.25);
      for (const e of this.enemies) {
        if (e.alive && dist(p.x, p.y, e.x, e.y) < 56 + e.w / 2) this.hitEnemy(e, 6 + this.stat('def') * 0.6, p.x, p.y, 260, 'counter');
      }
    }
  }

  /**
   * 敵がプレイヤーに気づく。頭上に「!」を出し、一瞬驚いて立ち止まる。
   * 自分で気づいた敵は、近くにいて間に壁のない仲間にも知らせる（近い仲間から順に気づく）。
   * 知らされた仲間はそれ以上は広めない。
   */
  private notice(e: Enemy, called = false) {
    e.aggro = true;
    e.callT = 0;
    e.emote = '!';
    e.emoteT = 0;
    e.startle = e.def.boss ? 0 : STARTLE;
    if (called) return;
    const p = this.player;
    for (const o of this.enemies) {
      if (o === e || !o.alive || o.aggro || o.callT > 0) continue;
      const d = dist(e.x, e.y, o.x, o.y);
      // 遠すぎる仲間は呼んでもすぐ見失うので呼ばない
      if (d > ALERT_R || dist(o.x, o.y, p.x, p.y) > LOSE_R - 20 || !this.clearPath(e.x, e.y, o.x, o.y)) continue;
      o.callT = 0.2 + (d / ALERT_R) * 0.35 + Math.random() * 0.1;
    }
  }

  /** 2点のあいだに壁がないか（半タイルずつ調べる） */
  private clearPath(ax: number, ay: number, bx: number, by: number): boolean {
    const n = Math.ceil(dist(ax, ay, bx, by) / (TILE / 2));
    for (let i = 1; i < n; i++) {
      const x = ax + ((bx - ax) * i) / n;
      const y = ay + ((by - ay) * i) / n;
      if (this.map.solidAt(Math.floor(x / TILE), Math.floor(y / TILE))) return false;
    }
    return true;
  }

  private updateEnemy(e: Enemy, dt: number) {
    const p = this.player;
    e.anim += dt;
    e.flash = Math.max(0, e.flash - dt);
    if (e.emote) {
      e.emoteT += dt;
      if (e.emoteT >= EMOTE_DUR[e.emote]) e.emote = null;
    }
    if (e.callT > 0) {
      e.callT -= dt;
      if (e.callT <= 0 && !e.aggro) this.notice(e, true);
    }
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.max(0.001, Math.hypot(dx, dy));
    let mx = 0;
    let my = 0;

    let spd = e.speed;
    const A = e.def.attack;

    if (e.stun > 0) {
      e.stun -= dt;
      // ひるむと攻撃は取りやめ
      if (e.atk !== 'none') this.endAttack(e, 0.5);
    } else {
      if (d < NOTICE_R) {
        if (!e.aggro) this.notice(e);
      } else if (d > LOSE_R && !e.def.boss && e.aggro) {
        // 見失った：首をかしげて、その場でしばらくきょろきょろする
        e.aggro = false;
        e.emote = '?';
        e.emoteT = 0;
        e.wx = e.wy = 0;
        e.wanderT = rand(1.2, 2);
        e.atk = 'none';
      }
      if (e.atk !== 'none') {
        // 攻撃中：予備動作 → 攻撃 → 隙
        e.atkT += dt;
        if (e.atk === 'wind') {
          // 予備動作の前半はプレイヤーの方へ向きを合わせ、後半は向きが固まる
          if (e.atkT < A.wind * 0.5) {
            e.ax = dx / d;
            e.ay = dy / d;
          }
          if (e.atkT >= A.wind) {
            e.atk = 'strike';
            e.atkT = 0;
            e.atkHit = false;
            this.enemyStrike(e);
          }
        } else if (e.atk === 'strike') {
          if (A.kind === 'lunge') {
            mx = e.ax;
            my = e.ay;
            spd = A.speed ?? e.speed;
            // 飛びかかって体が当たったらダメージ
            if (!e.atkHit && Math.abs(e.x - p.x) < (e.w + p.w) / 2 + 2 && Math.abs(e.y - p.y) < (e.h + p.h) / 2 + 2) {
              e.atkHit = true;
              this.damagePlayer(e.dmg, e.x, e.y, e);
            }
          }
          if (e.atkT >= A.strike) {
            e.atk = 'rest';
            e.atkT = 0;
          }
        } else if (e.atkT >= A.rest) {
          this.endAttack(e, A.cd * rand(0.8, 1.3));
        }
        if (e.ax !== 0) e.facing = e.ax > 0 ? 1 : -1;
      } else if (e.aggro && e.startle > 0) {
        // 気づいた瞬間はプレイヤーの方を向いて立ち止まる
        e.startle -= dt;
        e.facing = dx > 0 ? 1 : -1;
      } else if (e.aggro) {
        e.facing = dx > 0 ? 1 : -1;
        if (e.def.ranged) {
          if (d < 110) {
            mx = -dx / d;
            my = -dy / d;
          } else if (d > 170) {
            mx = dx / d;
            my = dy / d;
          }
        } else {
          mx = dx / d;
          my = dy / d;
        }
        if (e.def.id === 'bat') {
          mx += Math.sin(this.time * 8 + e.seed) * 0.8;
          my += Math.cos(this.time * 7 + e.seed) * 0.8;
        }
        // 届くところまで来たら、予備動作に入る
        e.atkCd -= dt;
        if (e.atkCd <= 0 && d < A.range * (e.def.scale ?? 1)) {
          e.atk = 'wind';
          e.atkT = 0;
          e.ax = dx / d;
          e.ay = dy / d;
          mx = my = 0;
        }
      } else {
        e.wanderT -= dt;
        // ボスは自分の部屋に居座って動かない
        if (e.def.boss) e.wanderT = 1;
        if (e.wanderT <= 0) {
          e.wanderT = rand(1, 3);
          if (Math.random() < 0.4) {
            e.wx = e.wy = 0;
          } else {
            const a = Math.random() * Math.PI * 2;
            e.wx = Math.cos(a);
            e.wy = Math.sin(a);
          }
        }
        mx = e.wx * 0.5;
        my = e.wy * 0.5;
        if (mx !== 0) e.facing = mx > 0 ? 1 : -1;
      }
      // 見た目の向き。攻撃中は攻撃の向き、追跡中はプレイヤーの方、それ以外は進む方を向く。
      // 斜めのときに横と縦が入れ替わり続けないよう、今の向きを少し優先する
      const fx = e.atk !== 'none' ? e.ax : e.aggro ? dx : mx;
      const fy = e.atk !== 'none' ? e.ay : e.aggro ? dy : my;
      if (fx !== 0 || fy !== 0) {
        const ax = Math.abs(fx);
        const ay = Math.abs(fy);
        const vertical = e.dir === 'side' ? ay > ax * 1.3 : ay * 1.3 >= ax;
        e.dir = vertical ? (fy > 0 ? 'down' : 'up') : 'side';
      }
    }
    const l = Math.hypot(mx, my);
    if (l > 1) {
      mx /= l;
      my /= l;
    }
    moveBox(this.map, e, (mx * spd + e.kbx) * dt, (my * spd + e.kby) * dt);
    const decay = Math.min(1, dt * 8);
    e.kbx -= e.kbx * decay;
    e.kby -= e.kby * decay;
  }

  private endAttack(e: Enemy, cd: number) {
    e.atk = 'none';
    e.atkT = 0;
    e.atkCd = cd;
  }

  /** 攻撃の円（swing・slam）：中心と半径 */
  attackArea(e: Enemy): { x: number; y: number; r: number } {
    const A = e.def.attack;
    const sc = e.def.scale ?? 1;
    const reach = (A.reach ?? 0) * sc + e.w / 2;
    return { x: e.x + e.ax * reach, y: e.y + e.ay * reach, r: (A.radius ?? 0) * sc };
  }

  /** 予備動作が終わって攻撃を出した瞬間 */
  private enemyStrike(e: Enemy) {
    const p = this.player;
    const A = e.def.attack;
    const sc = e.def.scale ?? 1;
    this.playSeAt(ENEMY_SE[A.kind], e.x, e.y);
    if (A.kind === 'shoot') {
      // 撃つ瞬間のプレイヤーの方へ
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      // ボスは扇形に3発
      const spread = e.def.boss ? [-0.32, 0, 0.32] : [0];
      const a = Math.atan2(dy, dx);
      for (const s of spread) {
        const vx = Math.cos(a + s) * 170;
        const vy = Math.sin(a + s) * 170;
        this.projectiles.push({ x: e.x, y: e.y, vx, vy, r: e.def.boss ? 8 : 6, dmg: e.dmg, life: 3, maxLife: 3, from: 'enemy', kind: 'fireball' });
      }
      return;
    }
    if (A.kind === 'lunge') {
      this.burst(e.x - e.ax * 6, e.y, 'rgba(200,190,170,0.8)', 5, 50);
      return;
    }
    const z = this.attackArea(e);
    const ang = Math.atan2(e.ay, e.ax);
    if (A.kind === 'swing') {
      this.effects.push({ type: 'slash', x: z.x, y: z.y + 4, ang, t: 0, dur: 0.2, size: 0.9 * sc, color: 'rgba(255,170,150,0.9)' });
    } else {
      this.ring(z.x, z.y, z.r * 0.3, z.r, '#e8c8a0', 0.35);
      this.burst(z.x, z.y, 'rgba(170,150,120,0.9)', 14, 120);
      this.shake = Math.max(this.shake, 0.15);
    }
    if (dist(z.x, z.y, p.x, p.y) < z.r + p.w / 2) this.damagePlayer(e.dmg, e.x, e.y, e);
  }

  private separateEnemies() {
    const es = this.enemies;
    for (let i = 0; i < es.length; i++) {
      for (let j = i + 1; j < es.length; j++) {
        const a = es[i];
        const b = es[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = ((a.w + b.w) / 2) * 0.8;
        if (d < min && d > 0.01) {
          const push = (min - d) / 2;
          moveBox(this.map, a, (-dx / d) * push, (-dy / d) * push);
          moveBox(this.map, b, (dx / d) * push, (dy / d) * push);
        }
      }
    }
  }

  private updateProjectiles(dt: number) {
    const p = this.player;
    for (const pr of this.projectiles) {
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      let dead = pr.life <= 0;
      if (!dead && this.map.solidAt(Math.floor(pr.x / TILE), Math.floor(pr.y / TILE))) dead = true;
      if (!dead && pr.from === 'player') {
        for (const e of this.enemies) {
          if (!e.alive || Math.abs(pr.x - e.x) >= e.w / 2 + pr.r || Math.abs(pr.y - e.y) >= e.h / 2 + pr.r + 4) continue;
          const hitKind: HitKind = pr.kind === 'fireball' ? 'fire' : pr.kind === 'orb' ? 'orb' : 'slash';
          if (pr.hits) {
            // 貫通：同じ敵には一度だけ当たり、そのまま飛び続ける
            if (pr.hits.includes(e)) continue;
            pr.hits.push(e);
            this.hitEnemy(e, pr.dmg, pr.x - pr.vx, pr.y - pr.vy, 160, hitKind);
            continue;
          }
          this.hitEnemy(e, pr.dmg, pr.x - pr.vx, pr.y - pr.vy, 160, hitKind);
          dead = true;
          break;
        }
      } else if (!dead && pr.from === 'enemy') {
        if (Math.abs(pr.x - p.x) < p.w / 2 + pr.r && Math.abs(pr.y - p.y) < p.h / 2 + pr.r) {
          if (this.reflectT > 0) {
            // 反射の盾：2倍の威力で跳ね返す
            pr.vx = -pr.vx * 1.3;
            pr.vy = -pr.vy * 1.3;
            pr.from = 'player';
            pr.dmg *= 2;
            pr.life = pr.maxLife;
            this.ring(p.x, p.y, 6, 26, '#ffe080', 0.2);
            this.comicFloat(p.x, p.y - 34, tr('キィィン！！', 'REFLECT!!'), '#ffe080', 'buff', 1.14);
            playSe('reflected');
          } else {
            // 霊布の衣：飛び道具のダメージが半分
            this.damagePlayer(pr.dmg * (this.armorEffect === 'ward' ? 0.5 : 1), pr.x - pr.vx * 0.1, pr.y - pr.vy * 0.1);
            if (p.hp <= 0) return;
            dead = true;
          }
        }
      }
      if (dead) {
        pr.life = -1;
        this.burst(pr.x, pr.y - 10, pr.kind === 'fireball' ? '#ff8030' : pr.kind === 'wave' ? '#c8e0ff' : pr.kind === 'orb' ? '#d8b0ff' : '#d0d8e0', 5, 50);
      }
    }
    this.projectiles = this.projectiles.filter((pr) => pr.life > 0);
  }

  private updatePickups(dt: number) {
    const p = this.player;
    for (const it of this.pickups) {
      it.t += dt;
      const d = dist(p.x, p.y, it.x, it.y);
      if (it.t > 0.3 && d < 70) {
        const s = Math.min(d, 260 * dt);
        it.x += ((p.x - it.x) / Math.max(d, 0.01)) * s;
        it.y += ((p.y - it.y) / Math.max(d, 0.01)) * s;
      }
      if (it.t > 0.3 && d < 16) {
        it.t = -1;
        playSe(PICK_SE[it.kind]);
        if (it.kind === 'gold') {
          const g = it.amount;
          this.data.gold += g;
          this.float(p.x, p.y - 34, `+${g} G`, '#ffd84a');
        } else if (it.kind === 'ore') {
          const ore = oreById(it.ore ?? 'iron');
          this.gainOre(ore.id, it.amount);
          this.float(p.x, p.y - 34, `+${it.amount} ${ore.name}`, ore.color[0]);
          this.ui.log(tr(`${ore.name}を ひろった！（${this.oreOf(ore.id)}こ）`, `Picked up ${ore.name}! (${this.oreOf(ore.id)})`), ore.color[0]);
        } else if (it.kind === 'mat') {
          const m = matById(it.mat ?? 'jelly');
          this.data.mats[m.id] = this.matOf(m.id) + it.amount;
          this.float(p.x, p.y - 34, `+${it.amount} ${m.name}`, m.color[0]);
          this.ui.log(tr(`${m.icon} ${m.name}を ひろった！（${this.matOf(m.id)}こ）`, `Picked up ${m.icon} ${m.name}! (${this.matOf(m.id)})`), m.color[0]);
        } else if (it.kind === 'potion') {
          this.data.potions += it.amount;
          this.ui.log(tr('かいふく薬を ひろった！', 'Picked up a Potion!'));
        } else {
          this.data.ethers += it.amount;
          this.ui.log(tr('エーテルを ひろった！', 'Picked up an Ether!'));
        }
      }
    }
    this.pickups = this.pickups.filter((it) => it.t >= 0);
  }

  private updateEffects(dt: number) {
    for (const ef of this.effects) {
      ef.t += dt;
      if (ef.type === 'particle') {
        ef.x += (ef.vx ?? 0) * dt;
        ef.y += (ef.vy ?? 0) * dt;
        ef.vy = (ef.vy ?? 0) + 120 * dt;
      }
    }
    this.effects = this.effects.filter((ef) => ef.t < ef.dur);
    if (this.flameT > 0 && Math.random() < 0.8) {
      const p = this.player;
      const a = Math.random() * Math.PI * 2;
      this.effects.push({ type: 'particle', x: p.x + Math.cos(a) * 60, y: p.y + Math.sin(a) * 40, t: 0, dur: 0.5, vx: 0, vy: -80, color: Math.random() < 0.5 ? '#ff8030' : '#ffd040', size: 3 });
    }
    for (const f of this.floats) {
      f.t += dt;
      if (f.style && f.style !== 'normal') {
        f.x += (f.vx ?? 0) * dt;
        f.y += (f.vy ?? 0) * dt;
        if (f.style !== 'heal') {
          const decay = Math.exp(-6.5 * dt);
          if (f.vx !== undefined) f.vx *= decay;
          if (f.vy !== undefined) f.vy *= decay;
        }
      } else {
        f.y -= 28 * dt;
      }
    }
    this.floats = this.floats.filter((f) => f.t < f.dur);
  }

  private updateExplore() {
    const R = Math.ceil(LIGHT_R / TILE) + 1;
    const px = Math.floor(this.player.x / TILE);
    const py = Math.floor(this.player.y / TILE);
    for (let dy = -R; dy <= R; dy++) {
      for (let dx = -R; dx <= R; dx++) {
        if (dx * dx + dy * dy > R * R) continue;
        this.map.explore(px + dx, py + dy);
      }
    }
  }

  private checkTraps() {
    const p = this.player;
    const k = this.map.key(Math.floor(p.x / TILE), Math.floor(p.y / TILE));
    if (!this.map.traps.has(k)) return;
    this.map.traps.delete(k);
    this.map.sprung.add(k);
    this.ui.log(tr('わなを ふんでしまった！', 'Stepped on a trap!'), '#ff8080');
    this.damagePlayer(10 + this.depth * 2, p.x, p.y - 1);
  }

  // ================================================================ 調べる

  private findInteract(): Interact | null {
    const p = this.player;
    // 宝箱と鉱脈：となり合っていても、いちばん近いものを調べる
    let best: Interact | null = null;
    let bestD = 40;
    for (const c of this.chests) {
      const d = dist(p.x, p.y, (c.tx + 0.5) * TILE, (c.ty + 0.5) * TILE);
      if (c.opened || d >= bestD) continue;
      // 物語のボスが立ちはだかっているあいだは開けられない
      if (c.legendary && this.enemies.some((e) => e.alive && e.def.outro)) continue;
      bestD = d;
      best = {
        label: c.legendary
          ? tr('たからの箱を開ける', 'Open Treasure Chest')
          : c.content.kind === 'conquer'
            ? tr('クリアの宝箱を開ける', 'Open Clear Chest')
            : c.content.kind === 'first'
              ? tr('古い宝箱を開ける', 'Open Old Chest')
              : c.locked
                ? tr('カギ付き宝箱を開ける', 'Open Locked Chest')
                : tr('宝箱を開ける', 'Open Chest'),
        act: () => this.openChest(c),
      };
    }
    for (const v of this.veins) {
      const d = dist(p.x, p.y, (v.tx + 0.5) * TILE, (v.ty + 0.5) * TILE);
      if (v.mined || d >= bestD) continue;
      bestD = d;
      best = { label: tr(`${oreById(v.ore).name}を ほる`, `Mine ${oreById(v.ore).name}`), act: () => this.mineVein(v) };
    }
    if (best) return best;
    // わが家の家具：家具の一番近い所までの距離で判定
    if (this.scene === 'home') {
      for (const f of this.furniture) {
        if (f.kind !== 'shelf' && f.kind !== 'bed' && f.kind !== 'box') continue;
        const nx = Math.max(f.x * TILE, Math.min((f.x + f.w) * TILE, p.x));
        const ny = Math.max(f.y * TILE, Math.min((f.y + f.h) * TILE, p.y));
        if (dist(p.x, p.y, nx, ny) < 22) {
          if (f.kind === 'shelf' && !this.seen('blank')) return { label: tr('ししょうの本だなを 調べる', "Inspect Master's Bookshelf"), act: () => this.playScene('blank') };
          if (f.kind === 'shelf') return { label: tr('本だなを見る', 'Open Bookshelf'), act: () => this.ui.showShelf() };
          if (f.kind === 'box') return { label: tr('ボックスを開ける', 'Open Storage Box'), act: () => this.ui.showBox() };
          return { label: tr('ベッドで休む（3時間）', 'Rest in Bed (3 hrs)'), act: () => this.sleep() };
        }
      }
    }
    const ptx = Math.floor(p.x / TILE);
    const pty = Math.floor(p.y / TILE);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = ptx + dx;
        const ty = pty + dy;
        if (dist(p.x, p.y, (tx + 0.5) * TILE, (ty + 0.5) * TILE) > 44) continue;
        switch (this.map.get(tx, ty)) {
          case T.SHOP_DOOR:
            return { label: tr('道具屋に入る', 'Enter Item Shop'), act: () => this.ui.showShop() };
          case T.SMITHY_DOOR:
            return { label: tr('ぶき・ぼうぐ屋に入る', 'Enter Smithy'), act: () => this.ui.showSmithy() };
          case T.HOME_DOOR:
            return { label: tr('家に入る', 'Enter Home'), act: () => this.startBlackout(BLACKOUT_MOVE, () => this.goHome(true)) };
          case T.HOME_EXIT:
            return { label: tr('外に出る', 'Go Outside'), act: () => this.startBlackout(BLACKOUT_MOVE, () => this.goTown(true, 'home')) };
          case T.TEMPLE_DOOR:
            return { label: tr('しんでんに入る', 'Enter Temple'), act: () => this.ui.showTemple() };
          case T.BANK_DOOR:
            return { label: tr('銀行に入る', 'Enter Bank'), act: () => this.ui.showBank() };
          case T.GUILD_DOOR:
            return { label: tr('ギルドに入る', 'Enter Hunter Guild'), act: () => this.ui.showGuild() };
          case T.ENTRANCE:
            return { label: tr('いせきに入る', 'Enter Ancient Ruins'), act: () => this.ui.showEntrance() };
          case T.STAIRS_DOWN:
            if (this.surrounded) return { label: tr('団員に かこまれている！', 'Surrounded by Collectors!'), act: () => {} };
            if (this.dungeon?.id === RUINS.id && this.floor === SEAL_FLOOR && !this.data.cleared && !this.seen('mem3')) return { label: tr('ふういんの かいだんを 調べる', 'Inspect Sealed Stairs'), act: () => this.ui.showTalk(sealTalk(this.data)) };
            return { label: tr('かいだんを おりる', 'Go Downstairs'), act: () => this.takeStairs('stairsDown', () => this.descend()) };
          case T.STAIRS_UP:
            if (this.surrounded) return { label: tr('団員に かこまれている！', 'Surrounded by Collectors!'), act: () => {} };
            return { label: tr('町へ もどる', 'Return to Town'), act: () => this.takeStairs('stairsUp', () => this.goTown(true)) };
        }
      }
    }
    return null;
  }

  private openChest(c: Chest) {
    c.opened = true;
    const cx = (c.tx + 0.5) * TILE;
    const cy = (c.ty + 0.5) * TILE;
    this.burst(cx, cy - 10, '#ffd84a', 16, 80);
    const ct = c.content;
    playSe(c.locked ? 'chestLocked' : 'chest');
    playSe(LOOT_SE[ct.kind]);
    switch (ct.kind) {
      case 'gold': {
        const g = ct.amount;
        this.data.gold += g;
        this.ui.log(tr(`${g} ゴールドを 手に入れた！`, `Found ${g} Gold!`), '#ffd84a');
        this.float(cx, cy - 30, `+${g} G`, '#ffd84a');
        break;
      }
      case 'potion':
        this.data.potions += ct.amount;
        this.effects.push({ type: 'icon', icon: 'potion', x: cx, y: cy, t: 0, dur: 1.6 });
        this.ring(cx, cy, 6, 48, '#ff7070', 0.5);
        this.burst(cx, cy - 10, '#ff8a80', 12, 70);
        this.ui.log(tr(`かいふく薬を ${ct.amount}こ 手に入れた！`, `Found ${ct.amount} Potion${ct.amount > 1 ? 's' : ''}!`));
        break;
      case 'ether':
        this.data.ethers += ct.amount;
        this.effects.push({ type: 'icon', icon: 'ether', x: cx, y: cy, t: 0, dur: 1.6 });
        this.ring(cx, cy, 6, 48, '#60a8ff', 0.5);
        this.burst(cx, cy - 10, '#8ac8ff', 12, 70);
        this.ui.log(tr(`エーテルを ${ct.amount}こ 手に入れた！`, `Found ${ct.amount} Ether${ct.amount > 1 ? 's' : ''}!`));
        break;
      case 'ore': {
        const ore = oreById(ct.ore);
        this.gainOre(ore.id, ct.amount);
        this.ui.log(tr(`${ore.name}を ${ct.amount}こ 手に入れた！（${this.oreOf(ore.id)}こ）`, `Found ${ct.amount} ${ore.name}! (${this.oreOf(ore.id)})`), ore.color[0]);
        this.float(cx, cy - 30, `+${ct.amount} ${ore.name}`, ore.color[0]);
        break;
      }
      case 'book': {
        const b = bookById(ct.book);
        // ダンジョンで拾った本は未鑑定
        this.pickUpUnidentified(b.id);
        this.effects.push({ type: 'icon', x: cx, y: cy, t: 0, dur: 1.6, color: UNIDENTIFIED_COLOR });
        this.ring(cx, cy, 6, 50, UNIDENTIFIED_COLOR, 0.5);
        this.burst(cx, cy - 10, '#5a2a7a', 14, 70);
        break;
      }
      case 'conquer': {
        const d = this.data;
        const dg = this.dungeon;
        const first = !!dg && !d.conquered.includes(dg.id);
        if (dg && first) d.conquered.push(dg.id);
        d.gold += ct.gold;
        const ore = oreById(ct.ore);
        this.gainOre(ore.id, ct.ores);
        d.potions += 1;
        this.ring(cx, cy, 6, 90, '#ffd84a', 0.8);
        this.burst(cx, cy - 10, '#ffd84a', 30, 130);
        this.float(cx, cy - 30, `+${ct.gold} G`, '#ffd84a');
        this.ui.log(
          tr(
            `クリアの宝箱から ${ct.gold} G・${ore.name} ${ct.ores}こ・かいふく薬を 手に入れた！`,
            `Clear Chest: ${ct.gold} G, ${ct.ores} ${ore.name}, and 1 Potion!`,
          ),
          '#ffd84a',
        );
        if (dg && first) {
          this.banner(tr(`${dg.name} クリア！`, `${dg.name} Cleared!`));
          this.ui.log(
            tr(
              `${dg.name}を クリアした！ ギルドで ランクアップテストが うけられるよ。`,
              `Cleared ${dg.name}! You can take the promotion trial at the Guild.`,
            ),
            '#ffe8a0',
          );
        }
        saveGame(d);
        // 地下水路か灼熱の坑道の奥で、蒐集教団が待ち伏せている
        if (dg && (dg.id === 'sewer' || dg.id === 'mine') && !this.seen('cult1')) this.playScene('cult1');
        break;
      }
      case 'first':
        this.playScene('awaken');
        break;
      case 'treasure': {
        this.ring(cx, cy, 6, 120, '#e0a0ff', 1);
        this.burst(cx, cy - 10, '#e0a0ff', 40, 160);
        this.ui.log(tr(`まぼろしの本『${treasureName()}』を 手に入れた……？`, `Obtained the phantom ${treasureName()}...?`), '#e0a0ff');
        this.playScene('fake');
        break;
      }
    }
  }

  // ================================================================ エフェクト補助

  private float(x: number, y: number, text: string, color: string) {
    if (this.floats.length >= 24) this.floats.shift();
    this.floats.push({ x, y, text, color, t: 0, dur: 0.9, style: 'normal' });
  }

  /** 漫画調オノマトペのフローティング文字（傾き・飛び出し弾け演出つき） */
  private comicFloat(x: number, y: number, text: string, color: string, style: FloatStyle, scale = 1, dx = 0) {
    if (this.floats.length >= 24) this.floats.shift();
    const dur = style === 'crit' ? 0.95 : style === 'heal' ? 1.0 : style === 'buff' ? 0.9 : style === 'hurt' ? 0.85 : 0.78;
    const rot = style === 'heal' ? rand(-0.1, 0.1) : rand(-0.24, 0.24);
    const vx =
      style === 'heal' ? 0
      : style === 'buff' ? rand(-12, 12)
      : dx * 28 + rand(-24, 24);
    const vy =
      style === 'heal' ? -32
      : style === 'buff' ? -54
      : style === 'crit' ? rand(-86, -60)
      : rand(-76, -50);
    this.floats.push({ x, y, text, color, t: 0, dur, style, rot, scale, vx, vy });
  }

  private burst(x: number, y: number, color: string, n: number, speed: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(0.3, 1) * speed;
      this.effects.push({ type: 'particle', x, y, t: 0, dur: rand(0.3, 0.6), vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, color, size: Math.random() < 0.5 ? 2 : 3 });
    }
  }

  private ring(x: number, y: number, r0: number, r1: number, color: string, dur: number) {
    this.effects.push({ type: 'ring', x, y, t: 0, dur, r0, r1, color });
  }

  // ================================================================ カメラ

  private cameraTarget() {
    const mw = this.map.w * TILE;
    const mh = this.map.h * TILE;
    const vw = this.VW / this.zoom;
    const vh = this.VH / this.zoom;
    const tx = mw <= vw ? (mw - vw) / 2 : Math.max(0, Math.min(mw - vw, this.player.x - vw / 2));
    const ty = mh <= vh ? (mh - vh) / 2 : Math.max(0, Math.min(mh - vh, this.player.y - 16 - vh / 2));
    return { tx, ty };
  }

  private snapCamera() {
    const { tx, ty } = this.cameraTarget();
    this.camX = tx;
    this.camY = ty;
  }

  private updateCamera(dt: number) {
    const { tx, ty } = this.cameraTarget();
    const k = Math.min(1, dt * 10);
    this.camX += (tx - this.camX) * k;
    this.camY += (ty - this.camY) * k;
  }

  // ================================================================ 描画

  /** ワールド座標 → 画面（CSSピクセル）座標 */
  private toScreen(x: number, y: number, camX: number, camY: number) {
    return { sx: (x - camX) * this.zoom, sy: (y - camY) * this.zoom };
  }

  private render() {
    const ctx = this.ctx;
    const d = this.dpr;
    const z = this.zoom;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = this.scene === 'dungeon' ? '#050308' : this.scene === 'home' ? '#0e0905' : '#23401d';
    ctx.fillRect(0, 0, this.VW, this.VH);
    const sky = skyOf(this.data.minutes);
    this.terrain.night = this.scene === 'town' ? sky.lamp : 0;
    this.terrain.clock = clockOf(this.data.minutes);

    const camX = this.camX + (this.shake > 0 ? rand(-3, 3) : 0);
    const camY = this.camY + (this.shake > 0 ? rand(-3, 3) : 0);
    const view: View = { x0: camX, y0: camY, x1: camX + this.VW / z, y1: camY + this.VH / z };

    // ワールド
    const k = d * z;
    ctx.setTransform(k, 0, 0, k, -camX * k, -camY * k);
    if (this.scene === 'home') {
      // しまってある本のあとに、未鑑定の本も並べる
      this.terrain.shelfColors = [
        ...this.data.books.filter((b) => !this.data.carried.includes(b)).map((b) => bookById(b).color),
        ...this.data.cursed.map(() => UNIDENTIFIED_COLOR),
      ];
      this.terrain.cleared = this.data.cleared;
    }
    this.terrain.drawGround(ctx, view, this.time);
    this.drawTraps(view);
    this.drawHazards();
    for (const it of this.pickups) drawPickup(ctx, it.kind, it.x, it.y, this.time, it.ore ? oreById(it.ore).color : it.mat ? matById(it.mat).color : undefined);
    this.drawActors(view);
    this.drawProjectiles();
    this.drawEffects();

    // 暗闇と灯り（町とわが家は時刻で明るさが変わる）
    if (this.scene === 'dungeon') this.drawDarkness(view, camX, camY);
    else this.drawDaylight(view, camX, camY);

    // 敵の感情アイコン（暗がりの敵が気づいたのも分かるよう、暗闇の上に描く）
    ctx.setTransform(k, 0, 0, k, -camX * k, -camY * k);
    for (const e of this.enemies) {
      if (!e.alive || !e.emote || e.x < view.x0 - 40 || e.x > view.x1 + 40 || e.y < view.y0 - 40 || e.y > view.y1 + 120) continue;
      const top = e.y + e.h / 2 - e.def.height - hoverOf(e, this.time);
      drawEmote(ctx, e.x, top - 5, e.emote, e.emoteT, EMOTE_DUR[e.emote]);
    }

    // 画面に重ねる表示
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (this.scene === 'town') this.drawLabels(camX, camY);
    this.drawFloats(camX, camY);
    this.drawPrompt(camX, camY);
    if (this.scene === 'dungeon') this.drawMinimap();
    this.drawBossBar();
    this.drawBlackout();
    this.drawBanner();
  }

  /** 暗転の黒幕（暗くなる → しばらく真っ暗 → 明るくなる） */
  private drawBlackout() {
    const b = this.blackout;
    if (!b) return;
    const { t, len } = b;
    const a =
      t < len.out ? t / len.out
      : t < len.out + len.hold ? 1
      : 1 - (t - len.out - len.hold) / len.in;
    const ctx = this.ctx;
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, this.VW, this.VH);
    ctx.globalAlpha = 1;
  }

  /** ボスの体力（画面の上）。討伐依頼のボスは気づいてから出す */
  private drawBossBar() {
    const boss = this.enemies.find((e) => e.alive && e.def.boss);
    if (!boss || (!this.dungeon?.trial && !this.dungeon?.arena && !boss.aggro)) return;
    const ctx = this.ctx;
    // 左上の HUD と右上の地図をよけて、画面の上の真ん中に出す
    const w = Math.max(200, Math.min(340, this.VW - 640));
    const x = (this.VW - w) / 2;
    const y = 32;
    ctx.font = `bold 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1a0f08';
    ctx.strokeText(boss.def.name, this.VW / 2, y - 8);
    ctx.fillStyle = '#ffd0a0';
    ctx.fillText(boss.def.name, this.VW / 2, y - 8);
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(x - 2, y - 2, w + 4, 12);
    const k = Math.max(0, boss.hp) / boss.maxHp;
    const g = ctx.createLinearGradient(0, y, 0, y + 8);
    g.addColorStop(0, '#ff7060');
    g.addColorStop(1, '#a8201c');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w * k, 8);
    ctx.strokeStyle = 'rgba(255,220,160,0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 2.5, y - 2.5, w + 5, 13);
    // 共鳴の高まり
    if (this.resonance) {
      ctx.font = `bold 15px ${FONT}`;
      const txt = tr(
        `きょうめい　${this.resUsed.size} / ${this.resSkills.length} の わざ　ダメージ ×${this.resMult.toFixed(2)}`,
        `Resonance  ${this.resUsed.size} / ${this.resSkills.length} Skills  Damage x${this.resMult.toFixed(2)}`,
      );
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0a1420';
      ctx.strokeText(txt, this.VW / 2, y + 30);
      ctx.fillStyle = '#8fd8ff';
      ctx.fillText(txt, this.VW / 2, y + 30);
    }
  }

  private drawTraps(v: View) {
    const ctx = this.ctx;
    const m = this.map;
    const draw = (key: number, sprung: boolean) => {
      const tx = key % m.w;
      const ty = Math.floor(key / m.w);
      const cx = (tx + 0.5) * TILE;
      const cy = (ty + 0.5) * TILE;
      if (!m.isExplored(tx, ty) || cx < v.x0 - 32 || cx > v.x1 + 32 || cy < v.y0 - 32 || cy > v.y1 + 32) return;
      ctx.fillStyle = sprung ? '#3a3440' : 'rgba(200,70,70,0.22)';
      ctx.beginPath();
      ctx.roundRect(cx - 11, cy - 11, 22, 22, 3);
      ctx.fill();
      ctx.strokeStyle = sprung ? '#6a6274' : 'rgba(255,120,120,0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          const px = cx - 6 + i * 6;
          const py = cy - 5 + j * 6;
          if (sprung) {
            ctx.fillStyle = '#d8dce6';
            ctx.beginPath();
            ctx.moveTo(px - 2, py + 2);
            ctx.lineTo(px, py - 5);
            ctx.lineTo(px + 2, py + 2);
            ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(255,140,140,0.7)';
            ellipsePath(ctx, px, py, 1.1, 1.1);
            ctx.fill();
          }
        }
      }
    };
    for (const key of m.sprung) draw(key, true);
  }

  private drawActors(v: View) {
    const ctx = this.ctx;
    const p = this.player;
    const inView = (x: number, y: number, pad: number) => x > v.x0 - pad && x < v.x1 + pad && y > v.y0 - pad && y < v.y1 + pad * 2;
    const list: Sortable[] = this.terrain.objects(v, this.time);

    list.push({
      y: p.y + p.h / 2,
      draw: () => {
        const feet = p.y + p.h / 2;
        if (this.flameT > 0) {
          ctx.save();
          ctx.strokeStyle = `rgba(255,128,48,${0.35 + Math.sin(this.time * 20) * 0.1})`;
          ctx.lineWidth = 2;
          ellipsePath(ctx, p.x, p.y, 74, 50);
          ctx.stroke();
          ctx.restore();
        }
        if (this.sanctT > 0) {
          // 聖域：足元の光の輪
          ctx.save();
          ctx.globalAlpha = Math.min(1, this.sanctT) * (0.55 + Math.sin(this.time * 4) * 0.15);
          ctx.fillStyle = 'rgba(255,240,160,0.12)';
          ctx.strokeStyle = '#ffe890';
          ctx.lineWidth = 1.5;
          ellipsePath(ctx, p.x, p.y + 2, 70, 46);
          ctx.fill();
          ctx.stroke();
          ellipsePath(ctx, p.x, p.y + 2, 58, 38);
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.restore();
        }
        if (this.ironwallT > 0) glow(ctx, p.x, feet - 20, 26, '#80b0ff', 0.4 + Math.sin(this.time * 6) * 0.1);
        // 2段階の書の状態：足もとにゆらめくオーラ
        for (const st of this.stances) {
          const c = STANCES[st].color;
          glow(ctx, p.x, feet - 14, 24, c, 0.28 + Math.sin(this.time * 4) * 0.08);
          if (Math.random() < 0.15) this.effects.push({ type: 'particle', x: p.x + rand(-10, 10), y: feet - rand(0, 8), t: 0, dur: rand(0.5, 0.9), vx: 0, vy: -40, color: c, size: 2 });
        }
        groundShadow(ctx, p.x, feet, 11, 4);
        // 技の予備動作：体に光をまとう（技ごとの色。発動が近づくほど強く）
        const castK = p.castId ? 1 - p.castT / p.castDur : -1;
        const castC = p.castId ? skillCast(p.castId).color : '';
        if (castK >= 0) glow(ctx, p.x, feet - 16, 20 + castK * 14, castC, 0.35 + castK * 0.45);
        const blink = p.invuln > 0 && Math.floor(this.time * 20) % 2 === 0;
        ctx.save();
        if (blink) ctx.globalAlpha = 0.4;
        drawHunter(ctx, p.x, feet, {
          facing: p.facing,
          dir: p.dir,
          walk: p.anim * WALK_RATE,
          moving: p.moving,
          attack: p.attackAnim > 0 ? 1 - p.attackAnim / p.attackDur : -1,
          windup: p.windup > 0 ? 1 - p.windup / p.windDur : -1,
          cast: p.castId ? 1 - p.castT / p.castDur : -1,
          time: this.time,
          weapon: this.data.weapon,
          weaponPlus: this.plusOf(this.data.weapon),
          armor: this.data.armor,
          wtype: this.weaponType,
          sit: p.sitT,
        });
        ctx.restore();
        if (castK >= 0) this.drawCastSparks(p.x, feet - 16, castK, castC);
        if (this.reflectT > 0) {
          ctx.save();
          ctx.strokeStyle = `rgba(255,224,128,${0.5 + Math.sin(this.time * 12) * 0.25})`;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 3]);
          ctx.lineDashOffset = -this.time * 30;
          ellipsePath(ctx, p.x, feet - 20, 22, 27);
          ctx.stroke();
          ctx.restore();
        }
        if (p.barrier > 0) {
          const gold = this.bulwarkT > 0;
          ctx.save();
          ctx.fillStyle = gold ? 'rgba(255,224,128,0.16)' : 'rgba(200,160,255,0.14)';
          ctx.strokeStyle = gold ? `rgba(255,230,140,${0.6 + Math.sin(this.time * 10) * 0.2})` : `rgba(210,175,255,${0.55 + Math.sin(this.time * 10) * 0.2})`;
          ctx.lineWidth = 1.5;
          ellipsePath(ctx, p.x, feet - 20, 20, 25);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      },
    });

    if (this.hasShiori) {
      const s = this.shiori;
      list.push({ y: s.y + p.h / 2, draw: () => drawShiori(ctx, s.x, s.y - 20, this.time, p.x < s.x ? -1 : 1, shioriSilent(this.data)) });
    }

    // 旋舞剣：奥にある剣はキャラの後ろ、手前の剣はキャラの前に描く
    for (let i = 0; i < this.orbit.length; i++) {
      const b = this.orbitPos(i);
      const tip = Math.atan2(Math.cos(b.a) * ORBIT_RY, -Math.sin(b.a) * ORBIT_RX);
      list.push({ y: b.y + p.h / 2, draw: () => drawOrbitSword(ctx, b.x, b.y - 16, tip, this.time) });
    }

    for (const c of this.corpses) {
      if (!inView(c.e.x, c.e.y, 100)) continue;
      list.push({ y: c.e.y + c.e.h / 2, draw: () => drawCorpse(ctx, c, this.time) });
    }

    for (const e of this.enemies) {
      if (!e.alive || !inView(e.x, e.y, 60)) continue;
      list.push({
        y: e.y + e.h / 2,
        draw: () => {
          drawEnemy(ctx, e, this.time);
          // 攻撃を受けた瞬間は白く光る
          if (e.flash > 0) {
            const hw = Math.max(24, e.w + 6);
            const top = e.y + e.h / 2 - e.def.height - 30;
            drawWhite(ctx, e.x - hw, top, hw * 2, e.def.height + 36, 0.75, (c) => drawEnemy(c, e, this.time));
          } else if (e.atk === 'wind') {
            // 予備動作のあいだは赤く明滅する（攻撃が近づくほど強く）
            const k = e.atkT / e.def.attack.wind;
            const hw = Math.max(24, e.w + 6);
            const top = e.y + e.h / 2 - e.def.height - 30;
            const a = (0.12 + 0.33 * k) * (0.6 + 0.4 * Math.sin(this.time * 30));
            drawWhite(ctx, e.x - hw, top, hw * 2, e.def.height + 36, a, (c) => drawEnemy(c, e, this.time), '#ff3020');
          }
          const top = e.y + e.h / 2 - e.def.height - hoverOf(e, this.time);
          if (e.stun > 0) {
            ctx.fillStyle = '#ffe060';
            for (let i = 0; i < 3; i++) {
              const a = this.time * 5 + (i * Math.PI * 2) / 3;
              star(ctx, e.x + Math.cos(a) * 9, top - 3 + Math.sin(a) * 2.5, 2.4);
            }
          }
        },
      });
    }

    for (const c of this.chests) {
      const cx = (c.tx + 0.5) * TILE;
      const cy = (c.ty + 0.5) * TILE + 9;
      if (this.scene === 'dungeon' && !this.map.isExplored(c.tx, c.ty)) continue;
      if (!inView(cx, cy, 40)) continue;
      list.push({ y: cy, draw: () => drawChest(ctx, cx, cy, c.legendary ? 'legend' : c.locked ? 'locked' : 'normal', c.opened, this.time) });
    }

    for (const sh of this.shelves) {
      const sx = (sh.tx + 0.5) * TILE;
      const sy = (sh.ty + 1) * TILE - 4;
      if (!this.map.isExplored(sh.tx, sh.ty) || !inView(sx, sy, 50)) continue;
      list.push({ y: sy, draw: () => drawBookshelf(ctx, sx, sy, sh.tx * 31 + sh.ty * 17) });
    }

    for (const v of this.veins) {
      const vx = (v.tx + 0.5) * TILE;
      const vy = (v.ty + 0.5) * TILE + 8;
      if (!this.map.isExplored(v.tx, v.ty) || !inView(vx, vy, 40)) continue;
      const ore = oreById(v.ore);
      // たたいた直後は左右に小刻みに揺れて、すぐ収まる
      const k = (v.shake ?? 0) / VEIN_SHAKE;
      const sx = k > 0 ? Math.sin(k * 40) * 3 * k : 0;
      list.push({ y: vy, draw: () => drawOreVein(ctx, vx + sx, vy, ore.color, v.mined ? 0 : v.hits, this.time) });
    }

    list.sort((a, b) => a.y - b.y);
    for (const it of list) it.draw(ctx);
  }

  private drawProjectiles() {
    const ctx = this.ctx;
    for (const pr of this.projectiles) {
      if (pr.kind === 'orb') {
        groundShadow(ctx, pr.x, pr.y + 2, 5, 1.6, 0.2);
        drawOrb(ctx, pr.x, pr.y - 16, this.time);
      } else if (pr.kind === 'wave') {
        drawSlashWave(ctx, pr.x, pr.y - 16, Math.atan2(pr.vy, pr.vx), pr.life / pr.maxLife);
      } else {
        groundShadow(ctx, pr.x, pr.y + 2, 6, 2, 0.2);
        drawFireball(ctx, pr.x, pr.y - 16, pr.vx, pr.vy, this.time);
      }
    }
  }

  private drawEffects() {
    const ctx = this.ctx;
    for (const ef of this.effects) {
      const k = ef.t / ef.dur;
      ctx.save();
      switch (ef.type) {
        case 'slash': {
          // 三日月形の斬撃の軌跡
          const a = ef.ang ?? 0;
          const sc = ef.size ?? 1;
          const cx = ef.x - Math.cos(a) * 10 * sc;
          const cy = ef.y - 16 - Math.sin(a) * 8 * sc;
          const sweep = 1.3;
          const s0 = a - sweep + k * 0.5;
          const s1 = a + sweep * (0.3 + k * 0.7);
          ctx.globalAlpha = 1 - k;
          ctx.fillStyle = ef.color ?? 'rgba(255,255,255,0.9)';
          ctx.beginPath();
          ctx.arc(cx, cy, 25 * sc, s0, s1);
          ctx.arc(cx + Math.cos(a) * 5 * sc, cy + Math.sin(a) * 5 * sc, 19 * sc, s1, s0, true);
          ctx.closePath();
          ctx.fill();
          glow(ctx, cx + Math.cos(a) * 20 * sc, cy + Math.sin(a) * 20 * sc, 16 * sc, '#c8e0ff', 0.4 * (1 - k));
          break;
        }
        case 'ring': {
          const r = (ef.r0 ?? 0) + ((ef.r1 ?? 0) - (ef.r0 ?? 0)) * (1 - (1 - k) ** 2);
          ctx.globalAlpha = 1 - k;
          ctx.strokeStyle = ef.color ?? '#fff';
          ctx.lineWidth = 2.5;
          ellipsePath(ctx, ef.x, ef.y, r, r * 0.7);
          ctx.stroke();
          ctx.globalAlpha = (1 - k) * 0.25;
          ctx.lineWidth = 7;
          ctx.stroke();
          break;
        }
        case 'particle': {
          ctx.globalAlpha = 1 - k;
          ctx.fillStyle = ef.color ?? '#fff';
          ellipsePath(ctx, ef.x, ef.y - 6, (ef.size ?? 2) * 0.7, (ef.size ?? 2) * 0.7);
          ctx.fill();
          break;
        }
        case 'bolt': {
          const pts = ef.pts ?? [];
          ctx.globalAlpha = 1 - k;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (const [w, c] of [
            [7, 'rgba(90,200,255,0.35)'],
            [3, '#8ad8ff'],
            [1.2, '#ffffff'],
          ] as const) {
            ctx.strokeStyle = c;
            ctx.lineWidth = w;
            ctx.beginPath();
            pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
            ctx.stroke();
          }
          break;
        }
        case 'after':
        {
          // 残像：白く光る姿だけを描く
          const fy = ef.y + this.player.h / 2;
          drawWhite(ctx, ef.x - 34, fy - 56, 68, 62, 0.45 * (1 - k), (c) =>
            drawHunter(c, ef.x, fy, { facing: ef.facing ?? 1, dir: ef.dir, walk: 0, moving: false, attack: -1, time: this.time, weapon: this.data.weapon, weaponPlus: this.plusOf(this.data.weapon), armor: this.data.armor, wtype: this.weaponType }),
            '#f4f8ff',
          );
          break;
        }
        case 'fall': {
          // メテオで空から降ってくるもの（t が負のあいだは出番待ち）
          if (ef.t < 0) break;
          const lift = 170 * (1 - k);
          ctx.globalAlpha = Math.min(1, (1 - k) * 3);
          ctx.translate(ef.x, ef.y - 12 - lift);
          ctx.scale(1.6, 1.6);
          drawFireball(ctx, 0, 0, 0, 1, this.time);
          ctx.scale(1 / 1.6, 1 / 1.6);
          ctx.translate(-ef.x, -(ef.y - 12 - lift));
          if (k > 0.8) glow(ctx, ef.x, ef.y - 6, 10, '#ffffff', 0.4);
          break;
        }
        case 'icon': {
          ctx.globalAlpha = Math.min(1, (1 - k) * 2);
          const iy = ef.y - 40 - k * 30;
          if (ef.icon === 'potion' || ef.icon === 'ether') drawBottle(ctx, ef.x, iy, ef.icon, 18);
          else drawBook(ctx, ef.x, iy, ef.color ?? '#c8a030', 18);
          break;
        }
      }
      ctx.restore();
    }
  }

  /** 暗闇を作り、灯りの部分だけ切り抜いて重ねる */
  private drawDarkness(v: View, camX: number, camY: number) {
    const p = this.player;
    const lights: Light[] = [{ x: p.x, y: p.y - 10, r: LIGHT_R }, ...this.terrain.lights(v)];
    for (const pr of this.projectiles) {
      if (pr.kind === 'fireball') lights.push({ x: pr.x, y: pr.y - 16, r: 60, tint: 'rgba(255,120,40,0.2)' });
      if (pr.kind === 'orb') lights.push({ x: pr.x, y: pr.y - 16, r: 50, tint: 'rgba(190,140,255,0.2)' });
    }
    if (this.sanctT > 0) lights.push({ x: this.player.x, y: this.player.y, r: 120, tint: 'rgba(255,230,140,0.15)' });
    for (const ef of this.effects) {
      if (ef.type === 'ring' && ef.color === '#ffb030') lights.push({ x: ef.x, y: ef.y, r: 140 * (1 - ef.t / ef.dur), tint: 'rgba(255,160,60,0.25)' });
      if (ef.type === 'bolt') lights.push({ x: ef.x, y: ef.y, r: 120 * (1 - ef.t / ef.dur), tint: 'rgba(140,210,255,0.25)' });
    }
    if (this.flameT > 0) lights.push({ x: p.x, y: p.y, r: 150, tint: 'rgba(255,130,50,0.14)' });
    for (const c of this.chests) if (c.legendary && !c.opened) lights.push({ x: (c.tx + 0.5) * TILE, y: (c.ty + 0.5) * TILE, r: 110, tint: 'rgba(200,130,255,0.18)' });
    this.shade(lights, 'rgba(4,2,10,0.94)', camX, camY);
  }

  /**
   * 町とわが家の時刻の明るさ。朝焼け・夕焼けの色を乗算で掛け、夜は暗くして街灯や窓の灯りだけ明るく残す。
   * わが家は外より少し穏やかで、夜は暖炉とろうそくの灯りだけが明るく残る
   */
  private drawDaylight(v: View, camX: number, camY: number) {
    const sky = skyOf(this.data.minutes);
    const home = this.scene === 'home';
    const ctx = this.ctx;
    // 室内は外の光が少し差しこむだけ
    const tintA = home ? sky.tintA * 0.45 : sky.tintA;
    if (tintA > 0.01) {
      const [r, g, b] = sky.tint.map(Math.round);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = `rgba(${r},${g},${b},${tintA})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.restore();
    }
    if (home) {
      if (sky.dark > 0.01) {
        const p = this.player;
        this.shade([{ x: p.x, y: p.y - 10, r: 90 }, ...this.terrain.lights(v)], `rgba(10,8,30,${(sky.dark * 0.85).toFixed(3)})`, camX, camY);
      }
      return;
    }
    if (sky.dark > 0.01) {
      const p = this.player;
      const lights: Light[] = [{ x: p.x, y: p.y - 10, r: 120 }, ...this.terrain.lights(v)];
      for (const pr of this.projectiles) {
        if (pr.kind === 'fireball') lights.push({ x: pr.x, y: pr.y - 16, r: 60, tint: 'rgba(255,120,40,0.2)' });
        if (pr.kind === 'orb') lights.push({ x: pr.x, y: pr.y - 16, r: 50, tint: 'rgba(190,140,255,0.2)' });
      }
      this.shade(lights, `rgba(6,10,34,${sky.dark.toFixed(3)})`, camX, camY);
    }
    this.terrain.drawNightGlow(ctx, v, this.time);
  }

  /** 画面を fill の色で暗くし、灯りの部分だけ切り抜いて重ねる */
  private shade(lights: Light[], fill: string, camX: number, camY: number) {
    const g = this.darkCtx;
    const kd = this.zoom * this.dpr * this.darkScale;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, this.dark.width, this.dark.height);
    g.fillStyle = fill;
    g.fillRect(0, 0, this.dark.width, this.dark.height);
    g.globalCompositeOperation = 'destination-out';
    for (const l of lights) {
      const sx = (l.x - camX) * kd;
      const sy = (l.y - camY) * kd;
      const r = l.r * kd;
      if (r <= 0.5 || sx < -r || sy < -r || sx > this.dark.width + r || sy > this.dark.height + r) continue;
      const gr = g.createRadialGradient(sx, sy, r * 0.05, sx, sy, r);
      gr.addColorStop(0, 'rgba(0,0,0,1)');
      gr.addColorStop(0.45, 'rgba(0,0,0,0.85)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(sx - r, sy - r, r * 2, r * 2);
    }
    const ctx = this.ctx;
    const k = this.zoom * this.dpr;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.dark, 0, 0, this.canvas.width, this.canvas.height);
    // 灯りの色味
    ctx.globalCompositeOperation = 'lighter';
    for (const l of lights) {
      if (!l.tint) continue;
      const sx = (l.x - camX) * k;
      const sy = (l.y - camY) * k;
      const r = l.r * k * 0.8;
      if (r <= 1) continue;
      const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      gr.addColorStop(0, l.tint);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  private drawLabels(camX: number, camY: number) {
    const ctx = this.ctx;
    ctx.font = `17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const l of this.labels) {
      const { sx, sy } = this.toScreen(l.x, l.y, camX, camY);
      const w = ctx.measureText(l.text).width + 24;
      ctx.fillStyle = 'rgba(40,24,12,0.88)';
      ctx.beginPath();
      ctx.roundRect(sx - w / 2, sy - 14, w, 28, 5);
      ctx.fill();
      ctx.strokeStyle = '#d8b060';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffe8b0';
      ctx.fillText(l.text, sx, sy + 1);
    }
    // セールをしている店の看板に札を下げる
    const sale = this.todaySale();
    const shopLabel = sale && this.labels.find((l) => l.kind === sale.shop);
    if (sale && shopLabel) {
      const { sx, sy } = this.toScreen(shopLabel.x, shopLabel.y, camX, camY);
      const text = `SALE ${offText(sale.off)}`;
      ctx.font = `bold 15px ${FONT}`;
      const w = ctx.measureText(text).width + 18;
      const y = sy + 28 + Math.sin(this.time * 3) * 2;
      ctx.save();
      ctx.translate(sx, y);
      ctx.rotate(Math.sin(this.time * 2.1) * 0.04);
      ctx.fillStyle = '#d8283a';
      ctx.beginPath();
      ctx.roundRect(-w / 2, -12, w, 24, 4);
      ctx.fill();
      ctx.strokeStyle = '#ffe070';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fff6d0';
      ctx.fillText(text, 0, 1);
      ctx.restore();
    }
    ctx.textBaseline = 'alphabetic';
  }

  private drawFloats(camX: number, camY: number) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    for (const f of this.floats) {
      const { sx, sy } = this.toScreen(f.x, f.y, camX, camY);
      const alpha = Math.min(1, (1 - f.t / f.dur) * 2.2);
      if (alpha <= 0) continue;
      const style = f.style ?? 'normal';
      if (style === 'normal') {
        ctx.globalAlpha = alpha;
        ctx.font = `bold 19px ${FONT}`;
        ctx.textBaseline = 'alphabetic';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.strokeText(f.text, sx, sy);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, sx, sy);
        continue;
      }

      // 漫画調：飛び出しオーバーシュート拡大 + 傾き + シアー変形 + 影・太フチ
      const baseScale = f.scale ?? 1;
      const peak = style === 'crit' ? 1.48 : style === 'heal' ? 1.2 : 1.35;
      const t0 = style === 'crit' ? 0.08 : style === 'heal' ? 0.12 : 0.07;
      const t1 = style === 'crit' ? 0.18 : style === 'heal' ? 0.24 : 0.16;
      const pop =
        f.t < t0 ? 0.4 + (f.t / t0) * (peak - 0.4)
        : f.t < t1 ? peak - ((f.t - t0) / (t1 - t0)) * (peak - 1)
        : 1;
      const jitter =
        style === 'crit' && f.t < 0.22 ? Math.sin(f.t * 75) * 2 * (1 - f.t / 0.22)
        : style === 'hurt' && f.t < 0.2 ? Math.sin(f.t * 68) * 2.4 * (1 - f.t / 0.2)
        : 0;
      const sway = style === 'heal' ? Math.sin(f.t * 7) * 4 : 0;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(sx + jitter + sway, sy - 6);
      ctx.rotate(f.rot ?? 0);
      ctx.scale(baseScale * pop, baseScale * pop);

      // 会心時は出た直後に放射状の集中線を添える
      if (style === 'crit' && f.t < 0.28) {
        const rk = 1 - f.t / 0.28;
        ctx.save();
        ctx.globalAlpha = alpha * rk * 0.9;
        ctx.strokeStyle = '#fff6b0';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.2;
          const r0 = 14;
          const r1 = 22 + (1 - rk) * 10;
          ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 0.65);
          ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 * 0.65);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 斜体風のシアーで勢いを出す
      ctx.transform(1, 0, style === 'heal' ? -0.1 : -0.2, 1, 0, 0);
      ctx.font = `bold 20px ${FONT}`;
      ctx.textBaseline = 'middle';

      // ドロップシャドウ
      ctx.lineWidth = style === 'crit' ? 5.2 : 4.2;
      ctx.strokeStyle = 'rgba(12,6,18,0.92)';
      ctx.strokeText(f.text, 2, 2);

      // 外枠
      ctx.strokeStyle = f.stroke ?? (style === 'crit' ? '#3a1400' : '#140b1c');
      ctx.strokeText(f.text, 0, 0);

      // 本文（会心は金〜オレンジのグラデーション）
      if (style === 'crit') {
        const g = ctx.createLinearGradient(0, -11, 0, 11);
        g.addColorStop(0, '#fff9c4');
        g.addColorStop(0.55, '#ffe040');
        g.addColorStop(1, '#ff9820');
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = f.color;
      }
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
    ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = 1;
  }

  private drawPrompt(camX: number, camY: number) {
    if (!this.interact || this.ui.modalOpen || !this.started) return;
    const ctx = this.ctx;
    const p = this.player;
    const { sx, sy: base } = this.toScreen(p.x, p.y - 54, camX, camY);
    const sy = base + Math.sin(this.time * 4) * 2;
    const text = `[E] ${this.interact.label}`;
    ctx.font = `16px ${FONT}`;
    ctx.textAlign = 'center';
    const w = ctx.measureText(text).width + 20;
    ctx.fillStyle = 'rgba(20,14,26,0.88)';
    ctx.beginPath();
    ctx.roundRect(sx - w / 2, sy - 17, w, 28, 5);
    ctx.fill();
    ctx.strokeStyle = '#d8b060';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillText(text, sx, sy + 2);
  }

  private drawMinimap() {
    const ctx = this.ctx;
    const m = this.map;
    const s = 3;
    const mw = m.w * s;
    const mh = m.h * s;
    const ox = this.VW - mw - 14;
    const oy = 14;
    ctx.fillStyle = 'rgba(10,6,16,0.72)';
    ctx.beginPath();
    ctx.roundRect(ox - 6, oy - 6, mw + 12, mh + 12, 6);
    ctx.fill();
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let y = 0; y < m.h; y++) {
      for (let x = 0; x < m.w; x++) {
        const t = m.get(x, y);
        const explored = m.isExplored(x, y);
        if (!explored) continue;
        else if (t === T.STAIRS_DOWN) ctx.fillStyle = '#7ad0ff';
        else if (t === T.WALL) ctx.fillStyle = '#433a52';
        else if (t === T.STAIRS_UP) ctx.fillStyle = '#f0e0b0';
        else ctx.fillStyle = '#8a8098';
        ctx.fillRect(ox + x * s, oy + y * s, s, s);
      }
    }
    for (const c of this.chests) {
      if (c.opened || !m.isExplored(c.tx, c.ty)) continue;
      ctx.fillStyle = c.legendary ? '#e0a0ff' : '#ffd84a';
      ctx.fillRect(ox + c.tx * s - 1, oy + c.ty * s - 1, s + 2, s + 2);
    }
    for (const v of this.veins) {
      if (v.mined || !m.isExplored(v.tx, v.ty)) continue;
      ctx.fillStyle = oreById(v.ore).color[1];
      ctx.fillRect(ox + v.tx * s, oy + v.ty * s, s, s);
    }
    if (Math.floor(this.time * 4) % 2 === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + (this.player.x / TILE) * s - 2, oy + (this.player.y / TILE) * s - 2, 4, 4);
    }
  }

  private drawBanner() {
    if (this.bannerT <= 0 || !this.started) return;
    const ctx = this.ctx;
    ctx.globalAlpha = Math.min(1, this.bannerT);
    let size = 44;
    ctx.font = `bold ${size}px ${FONT}`;
    const maxW = this.VW - 48;
    const tw = ctx.measureText(this.bannerText).width;
    if (tw > maxW && maxW > 0) {
      size = Math.max(22, Math.floor((size * maxW) / tw));
      ctx.font = `bold ${size}px ${FONT}`;
    }
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1a0f08';
    const y = this.VH * 0.24;
    ctx.strokeText(this.bannerText, this.VW / 2, y);
    ctx.fillStyle = '#ffe8b0';
    ctx.fillText(this.bannerText, this.VW / 2, y);
    ctx.globalAlpha = 1;
  }
}

/** 歩きの動きの速さ（anim 1秒あたりの脚の振りの角度） */
const WALK_RATE = 17;
/** 座るとき・立つときの動きの長さ（秒） */
const SIT_DOWN = 0.35;
const SIT_UP = 0.15;
/** 座っているあいだに1秒で回復する体力 */
const SIT_HEAL = 3;
/** 効果音が聞こえる距離 */
const SE_RANGE = 420;
/** 敵の攻撃の種類ごとの音 */
const ENEMY_SE = { lunge: 'enemyLunge', swing: 'enemySwing', slam: 'enemySlam', shoot: 'enemyShoot' } as const;
/** 拾ったものごとの音 */
const PICK_SE = { gold: 'pickGold', potion: 'pickPotion', ether: 'pickPotion', ore: 'pickOre', mat: 'pickMat' } as const;
/** 宝箱の中身ごとの音 */
const LOOT_SE = { gold: 'lootGold', potion: 'lootItem', ether: 'lootItem', ore: 'lootItem', book: 'lootBook', first: 'lootBook', conquer: 'lootConquer', treasure: 'lootTreasure' } as const;
/** 足音の間隔の下限（秒） */
const STEP_MIN_GAP = 0.14;
/** 歩き始めてから足が着いた回数。脚の振り（drawHunter）は、角度が π/2 + nπ のときに足が着く */
const stepCount = (anim: number) => Math.floor((anim * WALK_RATE) / Math.PI + 0.5);

/** 討伐依頼を報告して受け取った報酬 */
export interface BountyResult {
  boss: RuinBossDef;
  floor: number;
  gold: number;
  flame: number;
  mats: number;
  /** ボスのもとになった魔物の素材 */
  mat: MatDef | undefined;
}

/** 暗転の長さ（秒）：暗くなる・真っ暗・明るくなる */
interface BlackoutLen {
  out: number;
  hold: number;
  in: number;
}
const BLACKOUT_SLEEP: BlackoutLen = { out: 0.6, hold: 0.7, in: 0.8 };
/** 階段・家の出入り・ダンジョンへの出発。何度も使うので短め */
const BLACKOUT_MOVE: BlackoutLen = { out: 0.35, hold: 0.25, in: 0.45 };

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}
