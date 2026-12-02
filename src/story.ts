/**
 * 物語の台本と進み具合。会話の場面（SCENES）は、見終わるとセーブの seen に id が入る。
 * いま何幕か・次に何をするかは seen から決まる。場面を見終わったときに起きることは game.ts の endScene にある。
 * キー操作の説明は登場人物に言わせず、地の文（text）で出す。
 */
import { BOOKS, bookById } from './skills';
import { HIDEOUT_ID, LIBRARY_ID, TOWER_ID, RANK_B, RUINS, FIELD_DUNGEONS, dungeonById, rankDef, trialFor, type DungeonDef } from './dungeons';
import type { SaveData } from './state';

export const GAME_TITLE = '白紙のグリモアと消えたスキルブック';
export const GRIMOIRE_NAME = '白紙のグリモア';

/**
 * 序章 opening: 冒頭 / blank: 白紙の本を見つける / awaken: 書庫の宝箱で本が目覚める / meet: シオリとの出会い
 * 第1幕 mem1: ひとつめの断章 / cult1・cult1win: 蒐集教団に襲われる・退ける / mem2: ふたつめの断章（隠れ家の場所）
 *       officerMeet・officerWin: 霧の谷の館で幹部ヴェルムと戦う
 * 第2幕 mem3: みっつめの断章（遺跡の封印）/ griefMeet・griefWin: 遺跡の最深部で大蒐集家グリーフと戦う
 *       fake: 写本だと分かる / drain: スキルが消えはじめる
 * 第3幕 mem4: 第五の断章（図書館の場所）/ libMeet・truth: 沈める図書館の番人と戦い、真実を知る。本の力を奪われる
 * 第4幕 despair: 静まりかえった町 / heart…: 町の人に会い、本の力を取り戻す / rally: シオリが目を覚ます
 *       popeMeet・void・voices・popeFall: 書の塔で教主オルドと戦う（void で共鳴が始まり、voices で町の人の声が届く）
 * 終章 ending・epilogue
 * legacy・legacy2・legacy3: 物語ができる前のセーブの続き（いま・ランクB以上・秘宝を入手済み）
 */
export type SceneId =
  | 'opening'
  | 'blank'
  | 'awaken'
  | 'meet'
  | 'mem1'
  | 'cult1'
  | 'cult1win'
  | 'mem2'
  | 'officerMeet'
  | 'officerWin'
  | 'mem3'
  | 'griefMeet'
  | 'griefWin'
  | 'fake'
  | 'drain'
  | 'mem4'
  | 'libMeet'
  | 'truth'
  | 'despair'
  | 'heartShop'
  | 'heartSmith'
  | 'heartPriest'
  | 'heartClerk'
  | 'heartBanker'
  | 'rally'
  | 'popeMeet'
  | 'void'
  | 'voices'
  | 'popeFall'
  | 'ending'
  | 'epilogue'
  | 'legacy'
  | 'legacy2'
  | 'legacy3';

export interface SpeakerDef {
  name: string;
  color: string;
  /** 会話の窓に出す姿。art は絵、なければ icon の絵文字（どちらもなければ地の文） */
  art?: 'hero' | 'shiori' | 'cultist' | 'officer' | 'grief' | 'pope';
  icon?: string;
}

export type SpeakerId = 'text' | 'hero' | 'voice' | 'shiori' | 'memo' | 'shop' | 'smith' | 'priest' | 'clerk' | 'banker' | 'cult' | 'officer' | 'grief' | 'guard' | 'pope' | 'master';

export const SPEAKERS: Record<SpeakerId, SpeakerDef> = {
  text: { name: '', color: '#e8dcc0' },
  hero: { name: 'あなた', color: '#ffd88a', art: 'hero' },
  voice: { name: '？？？', color: '#8fd8ff', icon: '✨' },
  shiori: { name: 'シオリ', color: '#8fd8ff', art: 'shiori' },
  memo: { name: 'ししょうのメモ', color: '#d8b890', icon: '📜' },
  shop: { name: 'てんしゅ', color: '#ffb080', icon: '🏪' },
  smith: { name: 'おやかた', color: '#ff9a70', icon: '🔨' },
  priest: { name: 'しんかん', color: '#f0d878', icon: '⛪' },
  clerk: { name: 'うけつけ', color: '#ff9ab8', icon: '🎖️' },
  banker: { name: 'ぎんこう員', color: '#9fd8a0', icon: '🏦' },
  cult: { name: '団員', color: '#c0a0e0', art: 'cultist' },
  officer: { name: 'ヴェルム', color: '#ff7a8a', art: 'officer' },
  grief: { name: 'グリーフ', color: '#e8c860', art: 'grief' },
  guard: { name: 'ばんにん', color: '#8fd8c8', icon: '🗿' },
  pope: { name: 'オルド', color: '#e0b0ff', art: 'pope' },
  master: { name: 'ししょう', color: '#d8b890', icon: '🧓' },
};

export interface SceneDef {
  /** 背景を真っ暗にする（語りの場面） */
  dark?: boolean;
  lines: [SpeakerId, string][];
}

/** 断章が浮かぶのに要る、写した本の数 */
export const MEM_BOOKS = { mem1: 3, mem2: 7, mem3: 12, mem4: 15 } as const;
/** 古代遺跡の、封印された下り階段のある階 */
export const SEAL_FLOOR = RUINS.depths.length - 1;

/** ずかんにうかぶ「きおくのページ」。scene を見ると読めるようになる */
export const FRAGMENTS: { scene: SceneId; text: string; hint: string }[] = [
  { scene: 'mem1', text: '1つめのきおく　すべての わざは、一さつの本から 分かれた。', hint: `うつした本が ${MEM_BOOKS.mem1} さつになり、森のどうくつを クリアすると うかぶ` },
  { scene: 'mem2', text: '2つめのきおく　うつわは 空っぽだから、なんでも 入る。', hint: `うつした本が ${MEM_BOOKS.mem2} さつになると うかぶ（コレクター団を たおし、ランクCになってから）` },
  { scene: 'mem3', text: '3つめのきおく　12のわざが ひびくとき、底のドアは 開く。', hint: `うつした本が ${MEM_BOOKS.mem3} さつになると うかぶ（ランクBになってから）` },
  { scene: 'drain', text: '4つめのきおく　しずむ図書館に、はじまりのページが ある。', hint: '古いいせきの 底で、何かが 分かったときに うかぶ' },
  { scene: 'mem4', text: '5つめのきおく　みずうみの底、ばんにんは ページの数を とく。', hint: `うつした本が ${MEM_BOOKS.mem4} さつになると うかぶ（第3まく）` },
  { scene: 'truth', text: 'さいごのきおく　ゼロの書は、みんなで 分けあうための 本。', hint: 'しずむ図書館の 奥に ほられている' },
];

export const SCENES: Record<SceneId, SceneDef> = {
  // ---------------------------------------------------------------- 序章
  opening: {
    dark: true,
    lines: [
      ['text', 'この世界では、「スキルブック」という本を 読むと、わざや まほうが 使えるようになる。'],
      ['text', 'だれもが 本を読んで いきている。……ただ一人、あなたをのぞいて。'],
      ['text', 'どんな本を 読んでも、一つも わざを おぼえられない。みんなは あなたを「スキルゼロ」と よんだ。'],
      ['text', 'そんな あなたを そだててくれたのが、ししょうだった。その ししょうが、3日前から 目をさまさない。'],
      ['priest', 'ししょうは、しんでんの 奥で ねむっています。……ただの 病気ではありません。'],
      ['priest', 'わざも きおくも、少しずつ 消えていく のろいです。わたしたちの いのりでは とけません。'],
      ['priest', 'たすけるには、どんなねがいも かなう まぼろしの本『ゼロの書・アカシャ』を さがすしか……。'],
      ['hero', 'おとぎ話でも いい。手がかりがあるなら、さがしに行く！'],
      ['text', 'ししょうは むかし、その本を 追っていたという。家の 本だなに、何か のこっているかもしれない。'],
    ],
  },
  blank: {
    lines: [
      ['text', '家の 本だなの 奥に、なにも 書かれていない 本があった。'],
      ['text', '開いてみる。どのページも まっ白だ。'],
      ['hero', 'まっ白な……スキルブック？'],
      ['text', 'さいごのページに、ししょうの メモが はさまっていた。'],
      ['memo', '『わすれられた書庫』の 奥。本が読めない者にだけ、開く本がある。'],
      ['text', `『${GRIMOIRE_NAME}』を 手に入れた！`],
      ['hero', 'わすれられた書庫……。ギルドなら 場所を 知っているはずだ。'],
    ],
  },
  awaken: {
    lines: [
      ['text', 'たから箱の中に、『けんの書・初級』が 入っていた。だれもが さいしょに 読む本だ。'],
      ['hero', '……やっぱり だめだ。文字が 頭に入ってこない。'],
      ['text', 'そのとき、かげから まものが 飛び出してきた！'],
      ['text', `持っていた『${GRIMOIRE_NAME}』が、ひとりでに 開いた。`],
      ['voice', '――その本、かして！ あなたが 読めないなら、わたしが うつしてあげる！'],
      ['text', '本の文字が 光になって、まっ白なページへ すいこまれていく。'],
      ['text', '『けんの書・初級』を うつした！ Lv1になり、「つよい一げき」を おぼえた！'],
      ['voice', 'いまだよ！ うつした わざで、やっつけて！'],
      ['text', '[1] キーか、下の アイコンを おすと「つよい一げき」が 使える。'],
    ],
  },
  meet: {
    lines: [
      ['shiori', 'ふう……。あぶなかったね。'],
      ['hero', '本が、しゃべった……？'],
      ['shiori', '本じゃなくて、はさまってた しおり！ なまえは……シオリでいいや。ほかのことは わすれちゃった。'],
      ['shiori', 'でも、これだけは 分かる。この本は 空っぽの うつわ。ほかの本を うつして、あなたの力に できるよ。'],
      ['hero', 'うまれつきの 力が なくても？'],
      ['shiori', 'ないからだよ。白紙だからこそ、なんでも 書きこめるでしょ？'],
      ['shiori', 'わたし、まぼろしの本を 見つけなきゃいけない気がする。どうしてかは 分からないけど。'],
      ['hero', 'おれも さがしている。ししょうを たすけるために。'],
      ['shiori', 'じゃあ きまり！ いろんな本を うつせば、きっと 思いだせる。いっしょに 行こう！'],
      ['shiori', 'まよったら、わたしに 聞いてね。つぎに することを いっしょに 考えるから。'],
      ['text', 'しおりのようせい シオリが なかまになった！ [T] キーで シオリに そうだんできる。'],
      ['text', '[K] キーで スキルブックを開き、SPを使うと 本のレベルを 上げられる。持ち歩ける本は 3さつまで。'],
      ['text', '[B] キーで「ずかん」を 開ける。手ばなした本の きろくも、ずっと のこる。'],
    ],
  },
  // ---------------------------------------------------------------- 第1幕
  mem1: {
    lines: [
      ['text', `『${GRIMOIRE_NAME}』の ページが めくれた。まっ白な紙に、うすい文字が うかんでいる。`],
      ['shiori', '……思いだした。すこしだけ。'],
      ['shiori', 'スキルブックはね、むかしは 一さつの本だったの。だれかが それを分けて、世界じゅうに くばった。'],
      ['hero', '分けた？ どうして。'],
      ['shiori', 'そこまでは まだ……。でも、本をうつすほど、文字が こくなっていくみたい。'],
      ['shiori', 'もっと 集めよう。きっと つづきが 読めるよ。'],
      ['text', 'ずかんに「きおくのページ」が ふえた。[B] キーで 読める。'],
    ],
  },
  cult1: {
    lines: [
      ['text', 'たから箱を とじようとしたとき、くらい所から 足音が 近づいてきた。'],
      ['cult', 'その本を、わたしてもらおう。'],
      ['hero', 'だれだ！'],
      ['cult', 'おれたちは コレクター団。世界の わざは すべて、おれたちの ものだ。'],
      ['cult', '……待て。その白い本、まさか「空のうつわ」か？ うつわごと もらうぞ！'],
      ['shiori', '来るよ！ 気をつけて！'],
    ],
  },
  cult1win: {
    lines: [
      ['text', '黒いマントの 人たちは、けむりのように 消えた。あとには、はいになった 本の山が のこっている。'],
      ['shiori', 'ひどい……。この本たち、力を すいとられて、空っぽにされてる。'],
      ['hero', '本を、もやしたのか。'],
      ['shiori', 'わるい まほうの ねんりょうにしたんだよ。わざをのこうした人の、気持ちごと……。'],
      ['shiori', 'わたしたちが うつした本は、なくならない。うけついでいるだけだもの。あの人たちとは ちがうよ。'],
      ['text', 'はいの中に、一さつだけ ぶじな本があった。'],
    ],
  },
  mem2: {
    lines: [
      ['text', 'グリモアの ページが めくれ、地図のような 線が うかんだ。'],
      ['shiori', '見て！ 本のしるしが 集まってる。きりの谷の 古いやかた……コレクター団の かくれ家だよ！'],
      ['hero', 'うばわれた本が、そこに あるのか。'],
      ['shiori', 'たぶん。……ねえ、わたし どうして この場所を 知ってるんだろう。ずっと昔、そこで 本を読んでいた 気がする。'],
      ['hero', '行けば 分かる。本を とり返そう。'],
      ['text', 'ギルドから「きりの谷のやかた」へ 行けるようになった。'],
    ],
  },
  officerMeet: {
    lines: [
      ['officer', 'ようこそ、スキルゼロくん。わたしは ヴェルム。コレクター団で、本の「うつし」をあずかる者だ。'],
      ['officer', 'わざを持たずに 生まれて、くやしかったろう？ 団長は、その さ を なくそうとしている。'],
      ['hero', '本から 力を うばって、か。'],
      ['officer', 'すべてを 一さつに集め、みんなで 分けあうのだ。そのために、今の持ち主から 返してもらう。'],
      ['shiori', 'うそだ！ うばわれた人は、空っぽに なっちゃうんだよ！'],
      ['officer', '……うるさい しおりだ。うつわと いっしょに、いただこう！'],
    ],
  },
  officerWin: {
    lines: [
      ['officer', 'なぜだ……。バラバラの わざの よせ集めに……。'],
      ['hero', 'よせ集めじゃない。一つずつ、うけついだ わざだ。'],
      ['officer', '……だが、もう おそい。大コレクターの グリーフさまが、古いいせきで『ゼロの書』を見つけた。'],
      ['text', 'ヴェルムは マントを ひるがえし、きりの中へ 消えた。奥の へやには、うばわれた本が のこされていた。'],
      ['shiori', '古いいせき……！ いそがなきゃ。ゼロの書を わたしちゃ だめ！'],
      ['hero', 'いせきに入れるのは、ランクBの ハンターだけだ。まずは ランクアップテストを うけよう。'],
    ],
  },
  // ---------------------------------------------------------------- 第2幕
  mem3: {
    lines: [
      ['text', 'グリモアが ふるえ、うつした本の 文字が いっせいに 光りだした。'],
      ['shiori', 'いせきの底には、ふういんの ドアがあるの。たくさんの わざが ひびきあわないと 開かない。'],
      ['shiori', '……今の わたしたちなら、開けられる。'],
      ['hero', 'シオリ？ ふるえているのか。'],
      ['shiori', 'なんだか こわいの。この先は、思いだしちゃ いけないことのような 気がして。'],
      ['hero', 'いっしょに行く。一人で 思いだすことはない。'],
      ['shiori', '……うん。ありがとう。'],
    ],
  },
  griefMeet: {
    lines: [
      ['grief', '来たか、うつわの 持ち主。見ろ！ 40年かけて さがした『ゼロの書』だ。'],
      ['grief', 'だが、この本は 開かない。千さつの本を ささげても、1ページも……。おまえの うつわが あれば 開くはずだ！'],
      ['hero', 'どうして、そこまで するんだ。'],
      ['grief', 'わしも、わざを 持たずに生まれた。だから 集めた。おまえになら 分かるだろう。'],
      ['hero', '気持ちは 分かる。でも、うばった本は、なにも おしえてくれなかったはずだ。'],
      ['grief', '……だまれ！ うつわを よこせ！'],
    ],
  },
  griefWin: {
    lines: [
      ['grief', '……ああ。千さつ そろえて、ただの一つも 自分のものに ならなかった。'],
      ['grief', 'おしえてくれる人も、わたす相手も、いなかったからな……。その箱は、おまえが 開けろ。'],
      ['text', 'グリーフは つえを おき、くらい所へ 消えていった。'],
      ['shiori', '……箱を 開けよう。'],
    ],
  },
  fake: {
    lines: [
      ['text', '箱の中に、星のもようの 本があった。『ゼロの書・アカシャ』。'],
      ['hero', 'これで、ししょうを たすけられる……！'],
      ['text', 'ページを開く。グリモアが 光り、文字を うつそうとする。――だが、すぐに 止まった。'],
      ['shiori', '……ちがう。'],
      ['shiori', 'これ、うつしだよ。だれかが まねて書いた ニセモノ。ほんものじゃない！'],
      ['hero', 'ニセモノ、なのか。'],
      ['text', 'そのとき、ニセモノの本から 光がぬけ、遠くへ すいあげられていく！'],
      ['shiori', 'この本だけじゃない……。だれかが、世界じゅうの わざを すいあげてる！ ニセモノは、そのための 目じるしだったんだ！'],
      ['hero', '町が しんぱいだ。もどろう！'],
    ],
  },
  drain: {
    lines: [
      ['text', '町は 大さわぎに なっていた。'],
      ['smith', 'おかしい……。きのうまで できていた うちかたが、どうしても 思いだせんのだ。'],
      ['clerk', 'ハンターのみなさんが、つぎつぎに わざを 使えなくなっています。本の文字が 消えていくって……。'],
      ['priest', '……ししょうさまと 同じ のろいです。わざも きおくも、ぬけ落ちてゆく。世界じゅうで 起きているのでしょう。'],
      ['hero', 'ししょうは、さいしょに すわれたのか。ゼロの書を いちばん近くまで 追っていたから。'],
      ['shiori', '団長が、世界じゅうの わざを 集めてるんだ。でも、わたしたちの本は 消えてない。空のうつわの 中にあるから。'],
      ['text', 'グリモアに 新しい文字が うかぶ。「しずむ図書館に、はじまりのページが ある」。'],
      ['shiori', 'しずむ図書館……。そこに、ぜんぶの 答えがある。わたしが わすれたことも、きっと。'],
    ],
  },
  // ---------------------------------------------------------------- 第3幕
  mem4: {
    lines: [
      ['text', 'グリモアの ページに、水面のような もようが ゆれている。'],
      ['shiori', '見えた……。しずむ図書館は、北の みずうみの底。むかし、けんじゃたちが 一さつの本を 分けた場所。'],
      ['hero', 'けんじゃ？'],
      ['shiori', 'うん。……わたしも そこにいた。ずっと、ずっと前に。'],
      ['hero', '行こう。わすれたままでいるより、きっといい。'],
      ['shiori', '……うん。あなたと いっしょなら。'],
      ['text', 'ギルドから「しずむ図書館」へ 行けるようになった。'],
    ],
  },
  libMeet: {
    lines: [
      ['guard', 'うつわを 持つ者よ。ここは、分けられた書の 場所。'],
      ['guard', 'ページの数を 見せよ。その手にあるものは、うばったものか。それとも、うけついだものか。'],
      ['hero', 'うけついだものだ。一つ のこらず。'],
      ['guard', 'ならば、わざで 示せ。'],
    ],
  },
  truth: {
    lines: [
      ['guard', '……よい。うばった わざは、持ち主の手で さびる。おまえの わざは、どれも 生きている。'],
      ['text', '石の本だなが 左右に開き、かべいっぱいの 文字が あらわれた。'],
      ['guard', 'ゼロの書は、世界を書きかえる おそろしい力。一人が 手にすれば、ほかのみんなが 空っぽになる。世界は 一ど ほろびかけた。'],
      ['guard', 'けんじゃたちは 本をほどき、たくさんの ページに分けて くばった。少しずつ持てば、だれも ひとりじめ できない。'],
      ['hero', 'それが スキルブック……。じゃあ、ゼロの書を 元にもどすというのは。'],
      ['guard', '世界じゅうから、わざを うばうということだ。'],
      ['shiori', '……思いだした。このグリモアは、ゼロの書の ひょうし。中身を ほどかれて 空っぽになった うつわ。'],
      ['shiori', 'わたしは、さいごのページに はさまれた しおり。だれも 二どと 開かないように、ねむりつづけるはずだった……。'],
      ['shiori', 'わたしが 目をさましたから、コレクター団は うつわを 見つけた。ぜんぶ わたしのせいで……。'],
      ['pope', 'いや、きみのおかげだよ、シオリ。よくぞ うつわを ここまで そだててくれた。'],
      ['text', '空中に、白いふくの 人が うかんでいた。'],
      ['pope', 'わたしは オルド。コレクター団の 団長だ。きみの ししょうとは、いっしょに ゼロの書を 追った仲でね。'],
      ['pope', 'かれは とちゅうで 引きかえした。「わざは 分けあうものだ」とね。だから、さいしょに すわせてもらった。'],
      ['hero', 'ししょうを、あんな目に……！'],
      ['pope', 'すべてを 一さつにして わたしが くばれば、この ずるさは 終わる。さあ、きみの わざも 返してもらおう！'],
      ['text', 'まぶしい 光のなみ！ グリモアの文字が はがれ、すいあげられていく！'],
      ['shiori', 'だめ……！ みんなの わざが……！'],
      ['text', 'あとには、文字をなくした グリモアと、声をなくした しおりだけが のこされた。'],
      ['text', 'うつした本の力が、すべて うばわれた。わざも のうりょくも、使えなくなっている。'],
    ],
  },
  // ---------------------------------------------------------------- 第4幕
  despair: {
    lines: [
      ['text', '町は しずまりかえっていた。かじやの 音も、うたも 聞こえない。だれもが わざをわすれ、立ちつくしている。'],
      ['hero', 'シオリ。……シオリ？'],
      ['text', 'しおりは うすく光るだけで、返事をしない。グリモアは、さいしょの日みたいに まっ白だ。'],
      ['hero', '……ページは 消えた。でも、おそわったことまで 消えたわけじゃない。'],
      ['hero', '会いに行こう。わざを わたしてくれた、町のみんなに。'],
      ['text', '道具屋・ぶき・ぼうぐ屋・しんでん・銀行・ギルドを たずねよう。'],
    ],
  },
  heartShop: {
    lines: [
      ['shop', 'おう……いらっしゃい、だったかな。ねだんを みんな わすれちまってな。いくらで売ればいいか 分からないんだ。'],
      ['shop', 'だが、一つだけ わすれてない。しなものってのは、だれかの手に わたって はじめて 生きものになるんだ。'],
      ['shop', 'だから、持ってけ。お金は 帰ってきてからでいい！'],
      ['hero', '本も、きっと 同じですね。'],
      ['text', '「二だん」の書の 文字が、グリモアに もどってきた！'],
    ],
  },
  heartSmith: {
    lines: [
      ['smith', '……うちかたを、すっかり わすれた。30年 やってきて、このざまだ。'],
      ['smith', 'だがな、なんのために うつのかは わすれちゃいない。おまえが、生きて 帰ってくるためだ。'],
      ['smith', '手を見せてみろ。……ほら、たこは 消えてないじゃないか。体が おぼえてる、思いだせ！'],
      ['text', 'けんの書と、力の書の 文字が、グリモアに もどってきた！'],
    ],
  },
  heartPriest: {
    lines: [
      ['priest', 'いのりの ことばは、すべて わすれました。……けれど、いのる心は ここにあります。'],
      ['priest', 'ししょうさまは、よく 話しておられました。「あの子は 読めないのではない。自分の よはくを 知っているだけだ」と。'],
      ['hero', 'よはく……。'],
      ['priest', '空いているからこそ、うけとれる。どうか、もう一ど。'],
      ['text', 'まほうの書と、まりょくの書の 文字が、グリモアに もどってきた！'],
    ],
  },
  heartClerk: {
    lines: [
      ['clerk', 'しょるいの 読みかたを、わすれてしまって……。だめですね、うけつけ なのに。'],
      ['clerk', 'でも、あなたのことは おぼえています。ランクEの、わざが 一つもなかったころから、ずっと 見ていましたから。'],
      ['clerk', 'だれかを まもって 帰ってくるたびに、少しずつ 大きくなっていく せなかを。'],
      ['text', 'たての書と、まもりの書の 文字が、グリモアに もどってきた！'],
    ],
  },
  heartBanker: {
    lines: [
      ['banker', '数を、かぞえられなくなりました。金庫の中が 多いのか 少ないのかも 分かりません。'],
      ['banker', 'ですが、ご恩だけは わすれません。この町が どれほど あなたに たすけられたか。'],
      ['banker', 'しんようとは、ノートに 書けないもの。今こそ お返しいたします！'],
      ['text', '幸運の書の 文字が、グリモアに もどってきた！'],
    ],
  },
  rally: {
    lines: [
      ['text', '5つの 光が、グリモアの上で 重なった。'],
      ['shiori', '……きこえる。みんなの 声！'],
      ['hero', 'シオリ！'],
      ['shiori', '文字は すわれても、わたした気持ちは 消えないんだね。だから、もう一ど うつせた！'],
      ['shiori', 'ゼロの書には、これがない。一人で 持つ本だから。'],
      ['shiori', 'オルドは「書のとう」にいる。ニセの うつわに 世界じゅうの わざを つめこんで、ゼロの書を 作り直そうとしてる。'],
      ['hero', '行こう。みんなの わざを、返してもらいに。'],
      ['text', 'ギルドから「書のとう」へ 行けるようになった。これが さいごの 戦いだ。'],
    ],
  },
  popeMeet: {
    lines: [
      ['pope', '来たか。見ろ！ すべての わざが、いま 一さつに もどる。'],
      ['hero', 'ニセの うつわに つめこんだだけだ。'],
      ['shiori', 'オルド。この本はね、だれも ひとりじめできないように、みんなで 分けたものなの。'],
      ['pope', 'みんな？ その「みんな」が、わたしに なにをくれた！ わざを持たない子どもに、石のほかに なにをなげた！'],
      ['hero', '……ここにも、持たずに生まれた者がいる。でも、わたされたのは 石だけじゃなかった。'],
      ['pope', 'ならば 見せてもらおう。うけとったという、その わざを！'],
    ],
  },
  void: {
    lines: [
      ['pope', '終わりだ。ゼロの書・さいごの ページ――「無」！'],
      ['text', 'すべての わざが 消えた。けんの重さも、まほうの ことばも、なにも 思いだせない。'],
      ['pope', 'これが さいきょうの 一つ。どんな わざも、この 1ページには かなわない。'],
      ['shiori', '……一つだけ なら、ね。'],
      ['shiori', '思いだして。あなたが うつしたのは、わざだけじゃないよ！'],
      ['text', 'グリモアの ページが いっせいに めくれる。一さつ、また一さつ。うつした すべての本が よびあう！'],
      ['shiori', 'ひびけ、みんなの わざ！'],
      ['text', '【きょうめい】うつした ぜんぶの本の わざが、ぶきに かんけいなく 使える！'],
      ['text', '[1]〜[5] で わざ、[G] で つぎの わざの組に きりかわる。いろいろな わざを使うほど ダメージが ふえる！'],
    ],
  },
  voices: {
    lines: [
      ['pope', 'なぜだ……なぜ おされる！ ただの 小さな わざの よせ集めに！'],
      ['smith', 'うて！ そいつは おれの ハンマーだ！'],
      ['clerk', 'あなたなら、まもれます！'],
      ['priest', 'いのりは、とどいています。'],
      ['banker', 'お礼をつけて、返してやりなさい！'],
      ['shop', 'お金は あとでいいからな！'],
      ['hero', '一人で 手に入れた わざなんて、一つもない！'],
      ['text', '町の人たちの 声が、グリモアに 重なった。HPと MPが ぜんかいふくした！'],
    ],
  },
  popeFall: {
    lines: [
      ['pope', '……空っぽだ。すべての わざを 集めて、わたしの中は 空っぽの ままだった。'],
      ['hero', '空っぽなら、まだ 書ける。'],
      ['pope', '……！'],
      ['shiori', 'よはくが なければ、なにも 書きこめないんだよ。'],
      ['text', 'ゼロの書が ほどけていく。光の ページが とうの まどから、世界じゅうへ とんでいく。'],
      ['text', 'ひざをついた オルドの手もとに、一さつだけ 本が のこった。『けんの書・初級』――だれもが さいしょに 読む本だ。'],
      ['pope', '……わたしにも、読めるだろうか。'],
      ['shiori', '読めなかったら、だれかに おしえてもらえば いいよ。'],
    ],
  },
  // ---------------------------------------------------------------- 終章
  ending: {
    dark: true,
    lines: [
      ['text', '世界に、わざが もどっていく。かじやの音が もどり、うたが もどり、町の 声が もどってくる。'],
      ['text', 'グリモアの さいごのページに、ゆっくり 文字が うかんだ。'],
      ['shiori', 'ねえ、たいとるが 書いてある。……『ゼロの書・アカシャ』。'],
      ['hero', 'まぼろしの、スキルブック……。'],
      ['shiori', 'でもね、中身は おそろしい わざじゃないよ。書庫で見つけた さいしょの一さつ。てんしゅの本、おやかたの本、しんかんの本……。'],
      ['shiori', 'あなたが 出会った わざと、わたしてくれた 人の なまえ。ぜんぶ 書いてある。'],
      ['shiori', '世界を しはいする 本じゃなくて。これは、あなただけの スキルブック。'],
      ['hero', '……帰ろう。みんなの ところへ。'],
    ],
  },
  epilogue: {
    lines: [
      ['text', '家に、しらせが とどいた。ししょうが 目をさましたのだ。'],
      ['master', '……長い ゆめを 見ていた。おまえが、本を 読んでいる ゆめだ。'],
      ['hero', '読めるように なったよ、ししょう。'],
      ['master', '知っているとも。わしの メモを 読んだのだからな。'],
      ['master', 'オルドは、わしが とちゅうで 手をはなしてしまった 友だちだ。……歩けるようになったら、会いに行こう。'],
      ['text', 'グリモアを めくっていた シオリが、声をあげた。'],
      ['shiori', 'ねえ、見て！ まだ 白いページが あるよ！'],
      ['shiori', 'まだ だれも 見つけていない「消えたスキルブック」が、世界に ねむってるんだって。'],
      ['hero', 'じゃあ、さがしに 行こうか。'],
      ['shiori', 'うん！ いっしょにね。'],
    ],
  },
  // ---------------------------------------------------------------- 物語ができる前のセーブ
  legacy: {
    lines: [
      ['text', '家の 本だなの 奥で、何かが 光っている。せびょうしに なにも 書かれていない 本だ。'],
      ['shiori', 'やっと 見つけてくれた！ わたしは シオリ。この『白紙のグリモア』の、しおりのようせい。'],
      ['shiori', 'あなたが 集めてきた本は、ぜんぶ この本に うつしておいたよ。'],
      ['shiori', 'どんなねがいも かなう まぼろしの本『ゼロの書・アカシャ』。それを 見つけなきゃいけない気がするの。'],
      ['shiori', 'しんでんで ねむりつづけている、あなたの ししょうを たすけるためにも。いっしょに さがそう！'],
      ['text', 'しおりのようせい シオリが なかまになった！ [T] キーで シオリに そうだんできる。'],
      ['text', '[B] キーで「ずかん」を 開ける。手ばなした本の きろくも、ずっと のこる。'],
    ],
  },
  legacy2: {
    lines: [
      ['shiori', 'あなたの 本を読んでいたら、いろいろ 思いだしたよ。スキルブックは、むかし 一さつの本だったのを、みんなで 分けたんだって。'],
      ['shiori', 'その本を うばって回っている、コレクター団っていう 人たちがいるの。本の力を わるいことに 使ってるの。'],
      ['shiori', '大コレクターの グリーフが、いせきの底で『まぼろしの本』を 見つけたって。急がなきゃ！'],
      ['hero', 'いせきの底へ いそごう。'],
    ],
  },
  legacy3: {
    lines: [
      ['text', '古いいせきで 手に入れた たからを、シオリが じっと 見ている。すると たからは、星のもようの本に すがたを変えた。'],
      ['shiori', '『ゼロの書・アカシャ』……。ううん、これ うつしだよ。だれかが まねて書いた ニセモノ。'],
      ['text', '本から 光がぬけ、遠くへ すいあげられていく。'],
      ['shiori', 'コレクター団だ。本から 力を うばっている人たち。ニセモノは、わざを すいあげる 目じるしだったんだ！'],
    ],
  },
};

/** 物語ができる前のセーブで、見たことにする場面（legacy だけを、続きを始めたときに見せる） */
export const LEGACY_SEEN: string[] = ['opening', 'blank', 'awaken', 'meet', 'old'];
/** legacy2・legacy3 を見たら、見たことにする場面 */
export const LEGACY2_SKIP: SceneId[] = ['mem1', 'cult1', 'cult1win', 'mem2', 'officerMeet', 'officerWin'];
export const LEGACY3_SKIP: SceneId[] = [...LEGACY2_SKIP, 'mem3', 'griefMeet', 'griefWin', 'fake'];

/** 第4幕で会いに行く町の人と、会うと力が戻る本 */
export const HEARTS: { npc: 'shop' | 'smith' | 'priest' | 'clerk' | 'banker'; scene: SceneId; place: string }[] = [
  { npc: 'smith', scene: 'heartSmith', place: 'ぶき・ぼうぐ屋' },
  { npc: 'priest', scene: 'heartPriest', place: 'しんでん' },
  { npc: 'clerk', scene: 'heartClerk', place: 'ギルド' },
  { npc: 'shop', scene: 'heartShop', place: '道具屋' },
  { npc: 'banker', scene: 'heartBanker', place: '銀行' },
];

/** その本の力を取り戻す場面 */
function heartOf(bookId: string): SceneId {
  const b = bookById(bookId);
  if (b.tier === 4) return 'heartShop';
  const key = b.school ?? b.stat?.key;
  return key === 'sword' || key === 'atk' ? 'heartSmith' : key === 'magic' || key === 'mag' ? 'heartPriest' : key === 'shield' || key === 'def' ? 'heartClerk' : 'heartBanker';
}

/** 教主に力を奪われている本か（第4幕。町の人に会うと戻る） */
export const sealedBook = (d: SaveData, bookId: string) => d.seen.includes('truth') && !d.seen.includes(heartOf(bookId));
/** 教主に技を吸われ、シオリが声を失っている */
export const shioriSilent = (d: SaveData) => d.seen.includes('truth') && !d.seen.includes('rally');
/** 蒐集教団が各地のダンジョンをうろついている（第3幕から、物語が終わるまで） */
export const cultRoams = (d: SaveData) => d.seen.includes('drain') && !d.seen.includes('popeFall');

/** 白紙の本が目覚めた（本を写して技を覚えられる） */
export const canRead = (d: SaveData) => d.seen.includes('awaken');
/** 序章のあいだ（シオリと出会うまで） */
export const inPrologue = (d: SaveData) => !d.seen.includes('meet');

/** 町かわが家にいるときに、ひとりでに始まる場面（序章のあと。なければ null） */
export function townScene(d: SaveData): SceneId | null {
  const seen = (id: SceneId) => d.seen.includes(id);
  // 物語ができる前のセーブ：遺跡に入れるランクなのに、第1幕を見ていない
  if (d.rank >= RANK_B && !seen('officerWin')) return d.cleared ? 'legacy3' : 'legacy2';
  const n = d.codex.length;
  if (!seen('mem1') && d.conquered.includes('forest') && n >= MEM_BOOKS.mem1) return 'mem1';
  if (seen('mem1') && !seen('mem2') && seen('cult1win') && d.rank >= 2 && n >= MEM_BOOKS.mem2) return 'mem2';
  if (seen('officerWin') && !seen('mem3') && !d.cleared && d.rank >= RANK_B && n >= MEM_BOOKS.mem3) return 'mem3';
  if (seen('fake') && !seen('drain')) return 'drain';
  if (seen('drain') && !seen('mem4') && n >= MEM_BOOKS.mem4) return 'mem4';
  if (seen('truth') && !seen('despair')) return 'despair';
  if (seen('despair') && !seen('rally') && HEARTS.every((h) => seen(h.scene))) return 'rally';
  if (seen('ending') && !seen('epilogue')) return 'epilogue';
  return null;
}

/** いまの幕の題と、次にすること */
export function storyNow(d: SaveData): { chapter: string; goal: string } {
  if (inPrologue(d)) {
    const goal = canRead(d)
      ? 'わざを使って まものを たおす'
      : d.seen.includes('blank')
        ? 'ギルドから「わすれられた書庫」へ行き、奥のたから箱を開ける'
        : '家の 本だなを 調べる';
    return { chapter: 'プロローグ　白紙の本と さいしょの1ページ', goal };
  }
  const chapter = d.seen.includes('popeFall')
    ? 'エピローグ　さいごの 1ページ'
    : d.seen.includes('truth')
      ? '第4まく　集めた力の さいごの戦い'
      : d.seen.includes('drain')
        ? '第3まく　しずむ図書館の ひみつ'
        : d.seen.includes('officerWin')
          ? '第2まく　ひびきあう本と 世界のいへん'
          : '第1まく　消えた わざをもとめて';
  return { chapter, goal: nextStep(d).goal };
}

interface Step {
  /** 画面の左上に出す目的 */
  goal: string;
  /** シオリの助言 */
  advice: string;
  /** 行き先のダンジョン */
  target?: DungeonDef;
}

/** 物語を進めるための次の一歩 */
function nextStep(d: SaveData): Step {
  const seen = (id: SceneId) => d.seen.includes(id);
  const lack = (n: number) => n - d.codex.length;
  const howTo = '宝箱や 道具屋で さがすか、町の人の おねがいを かなえてみよう。';
  if (d.cleared) {
    if (!seen('drain')) return { goal: '町へ もどる', advice: '町のみんなが しんぱいだよ。もどろう！' };
    if (!seen('mem4')) {
      const n = Math.max(0, lack(MEM_BOOKS.mem4));
      return {
        goal: `本を ${MEM_BOOKS.mem4} さつ うつす（あと ${n} さつ）`,
        advice: `「しずむ図書館」の場所、あと ${n} さつ うつせば 思いだせそう。${howTo}各地にいる コレクター団に 気をつけてね。`,
      };
    }
    if (!seen('truth')) {
      const lib = dungeonById(LIBRARY_ID)!;
      return { goal: `『${lib.name}』の おくへ 行く`, advice: `ギルドから『${lib.name}』へ 行こう。おくで 何かが まってる。……こわいけど、たしかめなきゃ。`, target: lib };
    }
    if (!seen('despair')) return { goal: '町へ もどる', advice: '' };
    if (!seen('rally')) {
      const rest = HEARTS.filter((h) => !seen(h.scene)).map((h) => h.place);
      return { goal: rest.length ? `町の人に 会う（${rest.join('・')}）` : 'グリモアの光を 見まもる', advice: '' };
    }
    if (!seen('popeFall')) {
      const tower = dungeonById(TOWER_ID)!;
      return {
        goal: `『${tower.name}』で オルドを 止める`,
        advice: `ギルドから『${tower.name}』へ 行こう。さいごの 戦いだ。うつした本が 多いほど 強くなるよ（今は ${d.codex.length} さつ）。`,
        target: tower,
      };
    }
    if (!seen('epilogue')) return { goal: '家に 帰る', advice: '家に 帰ろう。みんなが 待ってる。' };
    const left = lack(BOOKS.length);
    return left > 0
      ? { goal: `のこりの本を 集める（あと ${left} さつ）`, advice: `まだ うつしていない本が あと ${left} さつ あるよ。のんびり 集めていこう。` }
      : { goal: '「消えたスキルブック」の うわさを待つ', advice: 'すごい！ 今ある本は ぜんぶ うつしたね！ のんびり ぼうけんを 楽しもう。' };
  }
  if (d.rank >= RANK_B) {
    if (!seen('mem3')) {
      const n = lack(MEM_BOOKS.mem3);
      return {
        goal: `本を ${MEM_BOOKS.mem3} さつ うつす（あと ${Math.max(0, n)} さつ）`,
        advice: `いせきの底には ふういんがあるみたい。あと ${n} さつ うつせば 開け方を 思いだせそう。${howTo}`,
      };
    }
    return {
      goal: `${RUINS.name}の さいしんぶ（地下${RUINS.depths.length}かい）へ行く`,
      advice: `町の 入口から ${RUINS.name}へ 行こう。地下 ${RUINS.depths.length} かいに グリーフがいるはず。じゅんびしてね。`,
      target: RUINS,
    };
  }
  const field = FIELD_DUNGEONS.find((x) => x.rank === d.rank && !d.conquered.includes(x.id));
  const toField = (x: DungeonDef): Step => ({
    goal: `『${x.name}』を クリアする`,
    advice: `ギルドから『${x.name}』へ 行こう。地下 ${x.depths.length} かいの クリアの宝箱を 開けると テストが うけられるよ。`,
    target: x,
  });
  if (d.rank === 2) {
    const hideout = dungeonById(HIDEOUT_ID)!;
    if (seen('mem2') && !seen('officerWin')) {
      return {
        goal: `『${hideout.name}』へ のりこむ`,
        advice: `ギルドから『${hideout.name}』へ 行こう。コレクター団が たくさんいるはず。かいふく薬は 足りてる？`,
        target: hideout,
      };
    }
    if (field) return toField(field);
    if (!seen('cult1win')) {
      const mine = dungeonById('mine')!;
      return {
        goal: `『${mine.name}』の 奥を もう一ど調べる`,
        advice: `『${mine.name}』の おくから いやな けはいがする。もう一ど クリアの宝箱の ところへ 行ってみよう。`,
        target: mine,
      };
    }
    if (!seen('mem2')) {
      return {
        goal: `本を ${MEM_BOOKS.mem2} さつ うつす（あと ${Math.max(0, lack(MEM_BOOKS.mem2))} さつ）`,
        advice: `あと ${Math.max(0, lack(MEM_BOOKS.mem2))} さつ うつせば、コレクター団の 手がかりを 思いだせそう。${howTo}`,
      };
    }
  }
  if (field) return toField(field);
  const trial = trialFor(d.rank);
  return {
    goal: `テストに ごうかくして ランク ${rankDef(d.rank + 1).name} になる`,
    advice: `ギルドで ランクアップテストを うけられるよ。${trial?.trial ? `ボスは ${trial.trial.name}。` : ''}ごうかくすれば 新しい場所へ 行けるよ。`,
    target: trial,
  };
}

/** シオリに「次は何をする？」と聞いたときの会話。where: いまいるダンジョンと階（町・わが家では null） */
export function shioriTalk(d: SaveData, where: { id: string; floor: number } | null, can: { levelUp: boolean; pray: boolean; request: boolean; fighting: boolean }): SceneDef {
  const step = nextStep(d);
  const lines: SceneDef['lines'] = [];
  if (shioriSilent(d)) return { lines: [['text', 'しおりは、うすく光るだけで 返事をしない。'], ['hero', `……${step.goal}。今は それしかない。`]] };
  const here = where ? dungeonById(where.id) : undefined;
  if (can.fighting) {
    lines.push(['shiori', '話はあと！ まずは この人たちを たおさなきゃ！']);
  } else if (here && where && here.id === step.target?.id) {
    const left = here.depths.length - where.floor;
    const boss = here.trial ?? here.arena;
    lines.push([
      'shiori',
      left > 0
        ? `ここが『${here.name}』だよ。いま 地下 ${where.floor} かい、奥まで あと ${left} かい。かいだんを さがそう！`
        : boss
          ? `${boss.name}を たおそう！`
          : here.final
            ? d.seen.includes('griefWin')
              ? 'グリーフは もういない。奥の 箱を 開けてみよう。'
              : 'ここが いちばん奥だよ。グリーフを 止めよう！'
            : 'ここが いちばんおく。クリアの宝箱を さがそう！',
    ]);
  } else {
    lines.push(['shiori', step.advice]);
  }
  if (can.fighting) return { lines };
  if (d.cursed.length) lines.push(['shiori', `なぞの本を ${d.cursed.length} さつ 持っているね。道具屋で しらべてもらえば 使えるようになるよ。`]);
  if (can.request) lines.push(['shiori', '町の人の おねがいを かなえてあげられそうだよ。お店に よってみよう！']);
  if (can.levelUp) lines.push(['shiori', 'SPが あまっているみたい。かばんの本の レベルを 上げられるよ。']);
  else if (can.pray) lines.push(['shiori', 'EXPが たまっているね。町の しんでんで SPに かえてもらえるよ。']);
  return { lines };
}

/** 封印された階段を調べたとき */
export function sealTalk(d: SaveData): SceneDef {
  const n = MEM_BOOKS.mem3 - d.codex.length;
  return {
    lines: [
      ['text', '下りかいだんは、光る文字の カベに ふさがれている。'],
      ['shiori', n > 0 ? `もっと わざが ひびきあわないと 開かないみたい。うつした本が ${MEM_BOOKS.mem3} さつあれば……あと ${n} さつだよ。` : 'もう少しで 思いだせそうなの。一ど 町に もどってみよう。'],
    ],
  };
}

/** 物語の進み具合で変わる、町の人のひとこと（なければ空） */
export function townLine(d: SaveData, npc: 'shop' | 'smith' | 'priest' | 'clerk' | 'banker'): string {
  const seen = (id: SceneId) => d.seen.includes(id);
  if (inPrologue(d)) return '';
  if (seen('epilogue')) {
    return {
      shop: 'てんしゅ「ねだんの ふだを見るたび うれしくなるぜ。お金？ もう もらったさ！」',
      smith: 'おやかた「わすれてみて 分かった。わざってのは、ありがたいもんだな。」',
      priest: 'しんかん「ししょうさまは、今朝も にわを 歩いておられましたよ。」',
      clerk: 'うけつけ「オルドという方が、初級の本をかかえて 来られました。読みかたを おしえてほしいって。」',
      banker: 'ぎんこう員「世界一の しんようを お持ちのあなたに、言うことは なにもございません。」',
    }[npc];
  }
  if (seen('rally')) {
    return {
      shop: 'てんしゅ「お金は 帰ってきてからでいい。だから ぶじに 帰ってこいよ。」',
      smith: 'おやかた「思いだせたぶんで、うてるだけ うってやる。行ってこい！」',
      priest: 'しんかん「ことばは なくとも、いのっております。」',
      clerk: 'うけつけ「書のとうへは、ここから 出発できます。……いってらっしゃい。」',
      banker: 'ぎんこう員「お礼は 帰ってきてから。どうか お気をつけて。」',
    }[npc];
  }
  if (seen('drain')) {
    return {
      shop: 'てんしゅ「売り物の本の 字が、朝より うすくなってる 気がするんだ……。」',
      smith: 'おやかた「体が おぼえてるぶんだけは まだうてる。だが、いつまでもつか……。」',
      priest: 'しんかん「同じ ねむりにつく人が、一人、また一人と……どうか ししょうさまを。」',
      clerk: 'うけつけ「わざを 失ったハンターが ふえています。たよれるのは あなただけかも。」',
      banker: 'ぎんこう員「お金の けいさんまで わすれてしまっては、しごとに なりません……。」',
    }[npc];
  }
  if (seen('officerWin')) {
    return {
      shop: 'てんしゅ「いせきのほうへ、黒マントの 連中が 向かったって話だ。気をつけろよ。」',
      smith: 'おやかた「いせきの底へ 行くなら、しっかり そうびを きたえていけよ。」',
      priest: 'しんかん「ししょうさまが ねごとで『それは うつしだ』と……。なんのことでしょう。」',
      clerk: 'うけつけ「きりの谷のやかたの けん、お見事でした！ うばわれた本は 持ち主に 返しています。」',
      banker: 'ぎんこう員「大コレクター グリーフ。むかしは うちの 一ばんのお客さまでした。」',
    }[npc];
  }
  if (seen('cult1win')) {
    return {
      shop: 'てんしゅ「黒マントの連中が、本をぜんぶ売れって しつこいんだ。ことわったがな。」',
      smith: 'おやかた「コレクター団だと？ 人のわざを よこどりするやつに、うってやる けんはねえ。」',
      priest: 'しんかん「わざを うばわれた本は、しずまりかえっています。なんと ひどいことを……。」',
      clerk: 'うけつけ「コレクター団に 本を うばわれたという そうだんが ふえているんです。」',
      banker: 'ぎんこう員「本を あずかってほしいという 人が きゅうに ふえました。へんな話です。」',
    }[npc];
  }
  return '';
}

/** 索引に写した本の数と、本の総数 */
export function codexCount(d: SaveData): { n: number; all: number } {
  return { n: d.codex.length, all: BOOKS.length };
}
