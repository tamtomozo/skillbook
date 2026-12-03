/**
 * 町の人の頼みごと。かなえると、その人が大切にしてきたスキルブックをゆずってもらえる。
 * 素材と鉱石は渡す。預金は見せるだけで減らない。かなえた頼みごとはセーブの requests に入る。
 */
import { tr } from './i18n';
import { MATS, ORES } from './equipment';
import type { SaveData } from './state';
import { inPrologue, type SceneDef } from './story';

export type RequestNpc = 'shop' | 'smith' | 'priest' | 'clerk' | 'banker';
export const REQUEST_NPC_NAME: Record<RequestNpc, string> = {
  get shop() { return tr('てんしゅ', 'Shopkeeper'); },
  get smith() { return tr('おやかた', 'Blacksmith'); },
  get priest() { return tr('しんかん', 'Priest'); },
  get clerk() { return tr('うけつけ', 'Receptionist'); },
  get banker() { return tr('ぎんこう員', 'Banker'); },
};

export interface RequestDef {
  id: string;
  npc: RequestNpc;
  /** 頼まれるようになるランク */
  rank: number;
  title: string;
  /** 頼みごとのせりふ */
  ask: string;
  mats?: Record<string, number>;
  ores?: Record<string, number>;
  /** 預金の額 */
  bank?: number;
  /** お礼の本 */
  book: string;
  thanks: SceneDef;
}

export const REQUESTS: RequestDef[] = [
  {
    id: 'jelly',
    npc: 'shop',
    rank: 0,
    get title() { return tr('われない くすりびん', 'Unbreakable Potion Bottles'); },
    get ask() { return tr('スライムゼリーで、われない くすりびんを 作りたいんだ。少し わけてくれないか。', 'I want to make shatterproof potion bottles using Slime Jelly. Could you spare some?'); },
    mats: { jelly: 4 },
    book: 'luck1',
    thanks: {
      get lines(): SceneDef['lines'] {
        return [
          ['shop', tr('おお、たすかる！ これで みんなが ビンをわって なくことも なくなるな。', 'Oh, thank you! Now nobody has to cry over shattered potion bottles.')],
          ['shop', tr('お礼に この本を やるよ。店を始めた日に、さいしょの お客さんが くれた本だ。', 'Take this book as thanks. My very first customer gave it to me the day I opened shop.')],
          ['shiori', tr('やさしい 字だね……。うん、ちゃんと うつせたよ！', 'Such gentle handwriting... Yep, I transcribed it cleanly!')],
        ];
      },
    },
  },
  {
    id: 'savings',
    npc: 'banker',
    rank: 1,
    get title() { return tr('しんようの あかし', 'Proof of Trust'); },
    get ask() { return tr('あずけたお金が 1500 G に なったら、お見せしたい 本が ございます。', 'Once your bank savings reach 1500 G, there is a book I would like to entrust to you.'); },
    bank: 1500,
    book: 'luck3',
    thanks: {
      get lines(): SceneDef['lines'] {
        return [
          ['banker', tr('こんなに たくさん あずけてくださるとは。あなたなら おゆずりしても 大じょうぶです。', 'To entrust so much gold to us... I know you are worthy of this tome.')],
          ['banker', tr('むかしの 銀行の人が 大切にしていた 本です。うんは 人のしんようから 来るそうですよ。', 'It was treasured by a banker of old. They say true fortune comes from the trust of others.')],
          ['shiori', tr('お金の本かと 思ったら、人との つながりの本 だったね。', 'I thought it would be about money, but it was really about bonds between people.')],
        ];
      },
    },
  },
  {
    id: 'hammer',
    npc: 'smith',
    rank: 2,
    get title() { return tr('まぼろしの ごうきん', 'The Phantom Alloy'); },
    get ask() { return tr('まほうぎんに ゴブリンのキバの こなを まぜてみたい。ざいりょうが そろったら 持ってきてくれ。', 'I want to try blending powdered Goblin Fang into Mithril Silver. Bring me the materials when you have them.'); },
    mats: { fang: 4 },
    ores: { silver: 4 },
    book: 'atk3',
    thanks: {
      get lines(): SceneDef['lines'] {
        return [
          ['smith', tr('……よし、おれの ししょうが 言ったとおりの色だ。30年 かかったが、やっと できた。', '...Look at that hue—just as my master described. Took thirty years, but I finally pulled it off.')],
          ['smith', tr('こいつは ししょうの 大切な本だ。おれのうでには もう ついている。つぎは おまえが 持ってけ。', "This was my master's prized tome. Everything inside is already in these arms of mine. Now it's yours.")],
          ['hero', tr('大切に します。', "I'll treasure it.")],
          ['shiori', tr('うけつぐって、こういうこと なんだね。', 'So this is what it really means to pass something on.')],
        ];
      },
    },
  },
  {
    id: 'vigil',
    npc: 'priest',
    rank: 2,
    get title() { return tr('やすらかな ねむり', 'Peaceful Slumber'); },
    get ask() { return tr('ししょうさまが らくに ねむれる おこうを たきたいのです。ゴーストの玉を わけてください。', 'I wish to burn soothing incense for your Master. Could you bring me some Spirit Orbs?'); },
    mats: { ecto: 4 },
    book: 'mag3',
    thanks: {
      get lines(): SceneDef['lines'] {
        return [
          ['priest', tr('ありがとうございます。……ごらんなさい。ししょうさまの いきが、らくに なりました。', 'Thank you... Look. Your Master is breathing much more easily now.')],
          ['priest', tr('この本は、ししょうさまが むかし あずけていったもの。「いつか あの子が 読めるように」と。', 'He left this book in my care years ago, saying, "Keep this for the day that child can read it."')],
          ['hero', tr('ししょうが……。', 'Master...')],
          ['shiori', tr('あなたが 読めるようになるって、しんじて いたんだね。', 'He always believed you would find a way.')],
        ];
      },
    },
  },
  {
    id: 'memorial',
    npc: 'clerk',
    rank: 2,
    get title() { return tr('帰らなかった ハンター', 'The Hunters Who Never Returned'); },
    get ask() { return tr('地下すいろから 帰らなかった ハンターたちの ホネを、ギルドへ 持ってかえって あげたいんです。', 'I want to bring the bones of the hunters lost in the Underground Canal back home to the Guild.'); },
    mats: { bone: 4 },
    book: 'def3',
    thanks: {
      get lines(): SceneDef['lines'] {
        return [
          ['clerk', tr('ありがとうございます。これで みなさんを かぞくのもとへ 帰せます……。', 'Thank you so much. Now we can finally return them to their families...')],
          ['clerk', tr('この本は、いちばん まもりが かたかった ハンターが のこしたものです。あなたを まもってくれますように。', 'This tome belonged to our staunchest defender. May it watch over you as well.')],
          ['shiori', tr('帰ってこなかった人の わざも、ここに のこるよ。', 'Even the skills of those who never returned live on right here.')],
        ];
      },
    },
  },
];

export function requestById(id: string): RequestDef | undefined {
  return REQUESTS.find((r) => r.id === id);
}

/** いま頼まれている頼みごと（なければ undefined） */
export function openRequest(d: SaveData, npc: RequestNpc): RequestDef | undefined {
  return inPrologue(d) ? undefined : REQUESTS.find((r) => r.npc === npc && d.rank >= r.rank && !d.requests.includes(r.id));
}

/** 頼みごとに要るものと、いま持っている数 */
export function requestNeeds(d: SaveData, r: RequestDef): { icon: string; name: string; have: number; need: number }[] {
  return [
    ...MATS.filter((m) => r.mats?.[m.id]).map((m) => ({ icon: m.icon, name: m.name, have: d.mats[m.id] ?? 0, need: r.mats![m.id] })),
    ...ORES.filter((o) => r.ores?.[o.id]).map((o) => ({ icon: o.icon, name: o.name, have: d.ores[o.id] ?? 0, need: r.ores![o.id] })),
    ...(r.bank ? [{ icon: '🏦', name: tr('あずけたお金（へらない）', 'Bank Savings (kept)'), have: d.bank, need: r.bank }] : []),
  ];
}

export function requestReady(d: SaveData, r: RequestDef): boolean {
  return requestNeeds(d, r).every((n) => n.have >= n.need);
}
