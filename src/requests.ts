/**
 * 町の人の頼みごと。かなえると、その人が大切にしてきたスキルブックをゆずってもらえる。
 * 素材と鉱石は渡す。預金は見せるだけで減らない。かなえた頼みごとはセーブの requests に入る。
 */
import { MATS, ORES } from './equipment';
import type { SaveData } from './state';
import { inPrologue, type SceneDef } from './story';

export type RequestNpc = 'shop' | 'smith' | 'priest' | 'clerk' | 'banker';
export const REQUEST_NPC_NAME: Record<RequestNpc, string> = { shop: '店主', smith: '親方', priest: '神官', clerk: '受付嬢', banker: '頭取' };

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
    title: '割れない薬びん',
    ask: 'スライムゼリーで、割れない薬びんを作りたいんだ。少し分けちゃくれないか。',
    mats: { jelly: 4 },
    book: 'luck1',
    thanks: {
      lines: [
        ['shop', 'おお、助かる！ これで駆け出しの連中が、薬を割って泣くこともなくなるな。'],
        ['shop', '礼にこいつを持ってけ。店を始めた日に、最初の客がくれた本でな。おかげで、ここまでやってこられた。'],
        ['shiori', 'やさしい字……。うん、ちゃんと写せたよ。'],
      ],
    },
  },
  {
    id: 'savings',
    npc: 'banker',
    rank: 1,
    title: '信用のあかし',
    ask: '金庫の信用は、預けてくださる方がいてこそ。預金が 1500 G になったら、お見せしたいものがございます。',
    bank: 1500,
    book: 'luck3',
    thanks: {
      lines: [
        ['banker', 'これほどお預けくださるとは。あなたになら、お譲りしてもよいでしょう。'],
        ['banker', '先代が肌身離さず持っていた本です。運とは、人の信を積み重ねたものだと、よく申しておりました。'],
        ['shiori', 'お金の本かと思ったら、人の本だったね。'],
      ],
    },
  },
  {
    id: 'hammer',
    npc: 'smith',
    rank: 2,
    title: '幻の合金',
    ask: '魔法銀にゴブリンの牙の粉を混ぜる、古い合金を試したい。材料がそろったら持ってきてくれ。',
    mats: { fang: 4 },
    ores: { silver: 4 },
    book: 'atk3',
    thanks: {
      lines: [
        ['smith', '……よし、師匠の言ったとおりの色だ。三十年かかったが、やっと追いついた。'],
        ['smith', 'こいつは師匠の形見の本だ。わしの腕には、もう写ってる。次はおまえが持っていけ。'],
        ['hero', '大切にします。'],
        ['shiori', '受け継ぐって、こういうことなんだね。'],
      ],
    },
  },
  {
    id: 'vigil',
    npc: 'priest',
    rank: 2,
    title: '眠りの香',
    ask: 'お師匠さまの眠りを安らかにする香を焚きたいのです。霊気の結晶を分けてはいただけませんか。',
    mats: { ecto: 4 },
    book: 'mag3',
    thanks: {
      lines: [
        ['priest', 'ありがとうございます。……ごらんなさい。お師匠さまの息が、おだやかになりました。'],
        ['priest', 'この書は、お師匠さまが昔、神殿に預けていかれたもの。「いつか、あの子が読める日のために」と。'],
        ['hero', '師匠が……。'],
        ['shiori', 'あなたが読めるようになるって、信じてたんだね。'],
      ],
    },
  },
  {
    id: 'memorial',
    npc: 'clerk',
    rank: 2,
    title: '帰らなかったハンター',
    ask: '地下水路から帰らなかったハンターたちの骨を、ギルドで弔いたいんです。見つけたら、届けていただけますか。',
    mats: { bone: 4 },
    book: 'def3',
    thanks: {
      lines: [
        ['clerk', 'ありがとうございます。これで、みなさんを家族のもとへ帰せます……。'],
        ['clerk', 'この本は、いちばん守りの固かったハンターが遺したものです。どうか、あなたを守ってくれますように。'],
        ['shiori', '帰ってこなかった人の技も、ここに残るよ。'],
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
    ...(r.bank ? [{ icon: '🏦', name: '預金（減らない）', have: d.bank, need: r.bank }] : []),
  ];
}

export function requestReady(d: SaveData, r: RequestDef): boolean {
  return requestNeeds(d, r).every((n) => n.have >= n.need);
}
