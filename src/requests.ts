/**
 * 町の人の頼みごと。かなえると、その人が大切にしてきたスキルブックをゆずってもらえる。
 * 素材と鉱石は渡す。預金は見せるだけで減らない。かなえた頼みごとはセーブの requests に入る。
 */
import { MATS, ORES } from './equipment';
import type { SaveData } from './state';
import { inPrologue, type SceneDef } from './story';

export type RequestNpc = 'shop' | 'smith' | 'priest' | 'clerk' | 'banker';
export const REQUEST_NPC_NAME: Record<RequestNpc, string> = { shop: 'てんしゅ', smith: 'おやかた', priest: 'しんかん', clerk: 'うけつけ', banker: 'ぎんこう員' };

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
    title: 'われない くすりびん',
    ask: 'スライムゼリーで、われない くすりびんを 作りたいんだ。少し わけてくれないか。',
    mats: { jelly: 4 },
    book: 'luck1',
    thanks: {
      lines: [
        ['shop', 'おお、たすかる！ これで みんなが ビンをわって なくことも なくなるな。'],
        ['shop', 'お礼に この本を やるよ。店を始めた日に、さいしょの お客さんが くれた本だ。'],
        ['shiori', 'やさしい 字だね……。うん、ちゃんと うつせたよ！'],
      ],
    },
  },
  {
    id: 'savings',
    npc: 'banker',
    rank: 1,
    title: 'しんようの あかし',
    ask: 'あずけたお金が 1500 G に なったら、お見せしたい 本が ございます。',
    bank: 1500,
    book: 'luck3',
    thanks: {
      lines: [
        ['banker', 'こんなに たくさん あずけてくださるとは。あなたなら おゆずりしても 大じょうぶです。'],
        ['banker', 'むかしの 銀行の人が 大切にしていた 本です。うんは 人のしんようから 来るそうですよ。'],
        ['shiori', 'お金の本かと 思ったら、人との つながりの本 だったね。'],
      ],
    },
  },
  {
    id: 'hammer',
    npc: 'smith',
    rank: 2,
    title: 'まぼろしの ごうきん',
    ask: 'まほうぎんに ゴブリンのキバの こなを まぜてみたい。ざいりょうが そろったら 持ってきてくれ。',
    mats: { fang: 4 },
    ores: { silver: 4 },
    book: 'atk3',
    thanks: {
      lines: [
        ['smith', '……よし、おれの ししょうが 言ったとおりの色だ。30年 かかったが、やっと できた。'],
        ['smith', 'こいつは ししょうの 大切な本だ。おれのうでには もう ついている。つぎは おまえが 持ってけ。'],
        ['hero', '大切に します。'],
        ['shiori', 'うけつぐって、こういうこと なんだね。'],
      ],
    },
  },
  {
    id: 'vigil',
    npc: 'priest',
    rank: 2,
    title: 'やすらかな ねむり',
    ask: 'ししょうさまが らくに ねむれる おこうを たきたいのです。ゴーストの玉を わけてください。',
    mats: { ecto: 4 },
    book: 'mag3',
    thanks: {
      lines: [
        ['priest', 'ありがとうございます。……ごらんなさい。ししょうさまの いきが、らくに なりました。'],
        ['priest', 'この本は、ししょうさまが むかし あずけていったもの。「いつか あの子が 読めるように」と。'],
        ['hero', 'ししょうが……。'],
        ['shiori', 'あなたが 読めるようになるって、しんじて いたんだね。'],
      ],
    },
  },
  {
    id: 'memorial',
    npc: 'clerk',
    rank: 2,
    title: '帰らなかった ハンター',
    ask: '地下すいろから 帰らなかった ハンターたちの ホネを、ギルドへ 持ってかえって あげたいんです。',
    mats: { bone: 4 },
    book: 'def3',
    thanks: {
      lines: [
        ['clerk', 'ありがとうございます。これで みなさんを かぞくのもとへ 帰せます……。'],
        ['clerk', 'この本は、いちばん まもりが かたかった ハンターが のこしたものです。あなたを まもってくれますように。'],
        ['shiori', '帰ってこなかった人の わざも、ここに のこるよ。'],
      ],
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
    ...(r.bank ? [{ icon: '🏦', name: 'あずけたお金（へらない）', have: d.bank, need: r.bank }] : []),
  ];
}

export function requestReady(d: SaveData, r: RequestDef): boolean {
  return requestNeeds(d, r).every((n) => n.have >= n.need);
}
