/**
 * 物語の台本と進み具合。会話の場面（SCENES）は、見終わるとセーブの seen に id が入る。
 * いま何幕か・次に何をするかは seen から決まる。場面を見終わったときに起きることは game.ts の endScene にある。
 * キー操作の説明は登場人物に言わせず、地の文（text）で出す。
 */
import { tr } from './i18n';
import { BOOKS, bookById } from './skills';
import { HIDEOUT_ID, LIBRARY_ID, TOWER_ID, RANK_B, RUINS, FIELD_DUNGEONS, dungeonById, rankDef, trialFor, type DungeonDef } from './dungeons';
import type { SaveData } from './state';

export function gameTitle(): string {
  return tr('白紙のグリモアと消えたスキルブック', 'The Blank Grimoire & the Lost Skillbooks');
}
export function grimoireName(): string {
  return tr('白紙のグリモア', 'Blank Grimoire');
}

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
  hero: { get name() { return tr('あなた', 'You'); }, color: '#ffd88a', art: 'hero' },
  voice: { get name() { return tr('？？？', '???'); }, color: '#8fd8ff', icon: '✨' },
  shiori: { get name() { return tr('シオリ', 'Shiori'); }, color: '#8fd8ff', art: 'shiori' },
  memo: { get name() { return tr('ししょうのメモ', "Master's Note"); }, color: '#d8b890', icon: '📜' },
  shop: { get name() { return tr('てんしゅ', 'Shopkeeper'); }, color: '#ffb080', icon: '🏪' },
  smith: { get name() { return tr('おやかた', 'Blacksmith'); }, color: '#ff9a70', icon: '🔨' },
  priest: { get name() { return tr('しんかん', 'Priest'); }, color: '#f0d878', icon: '⛪' },
  clerk: { get name() { return tr('うけつけ', 'Receptionist'); }, color: '#ff9ab8', icon: '🎖️' },
  banker: { get name() { return tr('ぎんこう員', 'Banker'); }, color: '#9fd8a0', icon: '🏦' },
  cult: { get name() { return tr('団員', 'Collector'); }, color: '#c0a0e0', art: 'cultist' },
  officer: { get name() { return tr('ヴェルム', 'Velm'); }, color: '#ff7a8a', art: 'officer' },
  grief: { get name() { return tr('グリーフ', 'Grief'); }, color: '#e8c860', art: 'grief' },
  guard: { get name() { return tr('ばんにん', 'Guardian'); }, color: '#8fd8c8', icon: '🗿' },
  pope: { get name() { return tr('オルド', 'Ordo'); }, color: '#e0b0ff', art: 'pope' },
  master: { get name() { return tr('ししょう', 'Master'); }, color: '#d8b890', icon: '🧓' },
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
  {
    scene: 'mem1',
    get text() { return tr('1つめのきおく　すべての わざは、一さつの本から 分かれた。', 'Memory I: All skills were once divided from a single tome.'); },
    get hint() { return tr(`うつした本が ${MEM_BOOKS.mem1} さつになり、森のどうくつを クリアすると うかぶ`, `Appears after transcribing ${MEM_BOOKS.mem1} books and clearing Forest Cavern`); },
  },
  {
    scene: 'mem2',
    get text() { return tr('2つめのきおく　うつわは 空っぽだから、なんでも 入る。', 'Memory II: Because the vessel is empty, it can hold anything.'); },
    get hint() { return tr(`うつした本が ${MEM_BOOKS.mem2} さつになると うかぶ（コレクター団を たおし、ランクCになってから）`, `Appears at ${MEM_BOOKS.mem2} books (after fighting off the Collectors & reaching Rank C)`); },
  },
  {
    scene: 'mem3',
    get text() { return tr('3つめのきおく　12のわざが ひびくとき、底のドアは 開く。', 'Memory III: When twelve skills resonate, the sealed door in the depths opens.'); },
    get hint() { return tr(`うつした本が ${MEM_BOOKS.mem3} さつになると うかぶ（ランクBになってから）`, `Appears at ${MEM_BOOKS.mem3} books (after reaching Rank B)`); },
  },
  {
    scene: 'drain',
    get text() { return tr('4つめのきおく　しずむ図書館に、はじまりのページが ある。', 'Memory IV: The Sunken Library holds the pages of the beginning.'); },
    get hint() { return tr('古いいせきの 底で、何かが 分かったときに うかぶ', 'Appears after uncovering the truth in the depths of Ancient Ruins'); },
  },
  {
    scene: 'mem4',
    get text() { return tr('5つめのきおく　みずうみの底、ばんにんは ページの数を とく。', 'Memory V: Beneath the lake, the Guardian tests the number of your pages.'); },
    get hint() { return tr(`うつした本が ${MEM_BOOKS.mem4} さつになると うかぶ（第3まく）`, `Appears at ${MEM_BOOKS.mem4} books (Act 3)`); },
  },
  {
    scene: 'truth',
    get text() { return tr('さいごのきおく　ゼロの書は、みんなで 分けあうための 本。', 'Final Memory: The Tome of Zero was meant to be shared by everyone.'); },
    get hint() { return tr('しずむ図書館の 奥に ほられている', 'Carved deep inside the Sunken Library'); },
  },
];

export const SCENES: Record<SceneId, SceneDef> = {
  // ---------------------------------------------------------------- 序章
  opening: {
    dark: true,
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('どの本を 読んでも わざが使えず、「スキルゼロ」と よばれてきた あなたへ――。', 'To you, who could never use a single skill from any book, and were called "Skill-Zero"—')],
        ['text', tr('わざを 一つも おぼえられない あなたにしか、使いこなせない「最強の本」が ある。', 'There exists an ultimate tome that only someone who cannot learn skills can wield.')],
        ['text', tr('この世界では、スキルブックを 読めば けんも まほうも 使える。……けれど、あなただけは 文字が 頭に入らなかった。', 'In this world, reading a Skillbook grants mastery of sword and magic. Yet for you alone, the words never took root.')],
        ['text', tr('そんな あなたを そだてた ししょうが、わざも きおくも 消えていく のろいで 目をさまさなくなった。たすける方法は、まぼろしの本『ゼロの書・アカシャ』を さがすことだけ。', 'Now the Master who raised you lies trapped in endless sleep by a curse that drains skills and memories. The only cure is the phantom book: the Tome of Zero: Akasha.')],
        ['text', tr('うまれつきの 力が なくても 大じょうぶ。白紙の本に スキルブックを うつせば、どんな わざも あなたの力になり、ししょうを 助ける道が ひらける！', 'No innate talent is needed. Transcribe Skillbooks onto blank pages, make every art your own, and open the path to save your Master!')],
        ['text', tr('まずは 家の 本だなを しらべてみよう。ししょうが のこした まっ白な 本が、あなたを 待っている。', 'First, inspect the bookshelf in your home. The blank tome your Master left behind awaits you.')],
      ];
    },
  },
  blank: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('家の 本だなの 奥に、なにも 書かれていない 本があった。', 'Tucked deep on your bookshelf sits a book with nothing written on its spine.')],
        ['text', tr('開いてみる。どのページも まっ白だ。', 'You open it. Every single page is completely blank.')],
        ['hero', tr('まっ白な……スキルブック？', 'A blank... Skillbook?')],
        ['text', tr('さいごのページに、ししょうの メモが はさまっていた。', "Slipping out from the back page is a note in your Master's handwriting.")],
        ['memo', tr('『わすれられた書庫』の 奥。本が読めない者にだけ、開く本がある。', 'Deep within the Forgotten Archive lies a book that opens only for one who cannot read.')],
        ['text', tr(`『${grimoireName()}』を 手に入れた！`, `Obtained ${grimoireName()}!`)],
        ['hero', tr('わすれられた書庫……。ギルドなら 場所を 知っているはずだ。', 'The Forgotten Archive... The Hunter Guild should know where it is.')],
      ];
    },
  },
  awaken: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('たから箱の中に、『けんの書・初級』が 入っていた。だれもが さいしょに 読む本だ。', 'Inside the chest lies Tome of the Sword: Novice—the first book every adventurer reads.')],
        ['hero', tr('……やっぱり だめだ。文字が 頭に入ってこない。', "...No good. The words still won't sink in.")],
        ['text', tr('そのとき、かげから まものが 飛び出してきた！', 'Just then, a monster leaps out from the shadows!')],
        ['text', tr(`持っていた『${grimoireName()}』が、ひとりでに 開いた。`, `The ${grimoireName()} in your hands flies open on its own!`)],
        ['voice', tr('――その本、かして！ あなたが 読めないなら、わたしが うつしてあげる！', "—Hand that book over! If you can't read it, I'll transcribe it for you!")],
        ['text', tr('本の文字が 光になって、まっ白なページへ すいこまれていく。', 'Glowing letters rise from the tome and pour onto your blank pages.')],
        ['text', tr('『けんの書・初級』を うつした！ Lv1になり、「つよい一げき」を おぼえた！', 'Transcribed Tome of the Sword: Novice! Reached Lv1 and learned Power Slash!')],
        ['voice', tr('いまだよ！ うつした わざで、やっつけて！', 'Now! Use the skill we just transcribed!')],
        ['text', tr('[1] キーか、下の アイコンを おすと「つよい一げき」が 使える。', 'Press [1] or click the skill icon below to unleash Power Slash.')],
      ];
    },
  },
  meet: {
    get lines(): SceneDef['lines'] {
      return [
        ['shiori', tr('ふう……。あぶなかったね。', 'Phew... That was close.')],
        ['hero', tr('本が、しゃべった……？', 'Did the book just... talk?')],
        ['shiori', tr('本じゃなくて、はさまってた しおり！ なまえは……シオリでいいや。ほかのことは わすれちゃった。', "Not the book—the bookmark tucked inside it! You can call me Shiori. I don't remember anything else, though.")],
        ['shiori', tr('でも、これだけは 分かる。この本は 空っぽの うつわ。ほかの本を うつして、あなたの力に できるよ。', 'Still, one thing I know for sure: this book is an empty vessel. It can copy other tomes and make their power yours.')],
        ['hero', tr('うまれつきの 力が なくても？', 'Even without any innate talent?')],
        ['shiori', tr('ないからだよ。白紙だからこそ、なんでも 書きこめるでしょ？', "Because you don't have any. Blank pages can hold anything, right?")],
        ['shiori', tr('わたし、まぼろしの本を 見つけなきゃいけない気がする。どうしてかは 分からないけど。', "I feel like I have to find a phantom book. I don't know why yet...")],
        ['hero', tr('おれも さがしている。ししょうを たすけるために。', "I'm searching for it too—to save my Master.")],
        ['shiori', tr('じゃあ きまり！ いろんな本を うつせば、きっと 思いだせる。いっしょに 行こう！', "Then it's settled! If we transcribe lots of books, my memories will come back. Let's go together!")],
        ['shiori', tr('まよったら、わたしに 聞いてね。つぎに することを いっしょに 考えるから。', "Whenever you're unsure what to do next, just ask me!")],
        ['text', tr('しおりのようせい シオリが なかまになった！ [T] キーで シオリに そうだんできる。', 'Bookmark Fairy Shiori joined you! Press [T] anytime to talk to Shiori.')],
        ['text', tr('[K] キーで スキルブックを開き、SPを使うと 本のレベルを 上げられる。持ち歩ける本は 3さつまで。', 'Press [K] to open Skillbooks and spend SP to level them up. You can carry up to 3 books.')],
        ['text', tr('[B] キーで「ずかん」を 開ける。手ばなした本の きろくも、ずっと のこる。', 'Press [B] to open your Codex. Every book you transcribe stays recorded even if you sell it.')],
      ];
    },
  },
  // ---------------------------------------------------------------- 第1幕
  mem1: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr(`『${grimoireName()}』の ページが めくれた。まっ白な紙に、うすい文字が うかんでいる。`, `A page of the ${grimoireName()} turns by itself, revealing faint script on the blank parchment.`)],
        ['shiori', tr('……思いだした。すこしだけ。', '...I remember. Just a little.')],
        ['shiori', tr('スキルブックはね、むかしは 一さつの本だったの。だれかが それを分けて、世界じゅうに くばった。', 'Skillbooks used to be a single tome long ago. Someone divided it and scattered its pieces across the world.')],
        ['hero', tr('分けた？ どうして。', 'Divided it? Why?')],
        ['shiori', tr('そこまでは まだ……。でも、本をうつすほど、文字が こくなっていくみたい。', "I can't recall that far yet... But the more books we transcribe, the clearer the writing grows.")],
        ['shiori', tr('もっと 集めよう。きっと つづきが 読めるよ。', "Let's keep collecting. We'll be able to read the rest soon.")],
        ['text', tr('ずかんに「きおくのページ」が ふえた。[B] キーで 読める。', 'Added a Memory Page to your Codex! Press [B] to read it.')],
      ];
    },
  },
  cult1: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('たから箱を とじようとしたとき、くらい所から 足音が 近づいてきた。', 'As you close the chest, footsteps echo from the dark corridor.')],
        ['cult', tr('その本を、わたしてもらおう。', 'Hand over that book.')],
        ['hero', tr('だれだ！', 'Who are you?!')],
        ['cult', tr('おれたちは コレクター団。世界の わざは すべて、おれたちの ものだ。', 'We are the Collectors. Every skill in this world belongs to us.')],
        ['cult', tr('……待て。その白い本、まさか「空のうつわ」か？ うつわごと もらうぞ！', '...Wait. That white tome—is that the Empty Vessel?! We will take the vessel too!')],
        ['shiori', tr('来るよ！ 気をつけて！', 'Here they come! Watch out!')],
      ];
    },
  },
  cult1win: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('黒いマントの 人たちは、けむりのように 消えた。あとには、はいになった 本の山が のこっている。', 'The cloaked figures vanish like smoke, leaving behind a pile of ash-burned books.')],
        ['shiori', tr('ひどい……。この本たち、力を すいとられて、空っぽにされてる。', 'How awful... They drained all the power out of these books until nothing was left.')],
        ['hero', tr('本を、もやしたのか。', 'They burned them out.')],
        ['shiori', tr('わるい まほうの ねんりょうにしたんだよ。わざをのこうした人の、気持ちごと……。', 'Used them as fuel for dark magic—along with the wishes of everyone who left those skills behind.')],
        ['shiori', tr('わたしたちが うつした本は、なくならない。うけついでいるだけだもの。あの人たちとは ちがうよ。', "The books we transcribe never vanish. We're inheriting them, not stealing them. We're nothing like them.")],
        ['text', tr('はいの中に、一さつだけ ぶじな本があった。', 'Amid the ashes, a single tome survived intact.')],
      ];
    },
  },
  mem2: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('グリモアの ページが めくれ、地図のような 線が うかんだ。', 'The grimoire flips open, tracing lines across the paper like a map.')],
        ['shiori', tr('見て！ 本のしるしが 集まってる。きりの谷の 古いやかた……コレクター団の かくれ家だよ！', "Look! Bookmarks are converging on one spot. An old manor in Misty Valley... That's the Collectors' hideout!")],
        ['hero', tr('うばわれた本が、そこに あるのか。', 'So the stolen books are there.')],
        ['shiori', tr('たぶん。……ねえ、わたし どうして この場所を 知ってるんだろう。ずっと昔、そこで 本を読んでいた 気がする。', "Probably. ...Wait, why do I recognize that place? It feels like I used to read books there long ago.")],
        ['hero', tr('行けば 分かる。本を とり返そう。', "We'll find out when we get there. Let's take those books back.")],
        ['text', tr('ギルドから「きりの谷のやかた」へ 行けるようになった。', 'Misty Valley Manor is now open at the Hunter Guild.')],
      ];
    },
  },
  officerMeet: {
    get lines(): SceneDef['lines'] {
      return [
        ['officer', tr('ようこそ、スキルゼロくん。わたしは ヴェルム。コレクター団で、本の「うつし」をあずかる者だ。', 'Welcome, little Skill-Zero. I am Velm, keeper of transcriptions for the Collectors.')],
        ['officer', tr('わざを持たずに 生まれて、くやしかったろう？ 団長は、その さ を なくそうとしている。', 'Born without a shred of talent—bitter, was it not? Our Leader means to erase that divide forever.')],
        ['hero', tr('本から 力を うばって、か。', 'By ripping power out of books?')],
        ['officer', tr('すべてを 一さつに集め、みんなで 分けあうのだ。そのために、今の持ち主から 返してもらう。', 'By gathering every skill into one tome to share anew. We merely reclaim them from their current owners.')],
        ['shiori', tr('うそだ！ うばわれた人は、空っぽに なっちゃうんだよ！', "That's a lie! Everyone you steal from is left completely hollow!")],
        ['officer', tr('……うるさい しおりだ。うつわと いっしょに、いただこう！', '...What a noisy bookmark. I shall claim both you and your vessel!')],
      ];
    },
  },
  officerWin: {
    get lines(): SceneDef['lines'] {
      return [
        ['officer', tr('なぜだ……。バラバラの わざの よせ集めに……。', 'How... defeated by a patchwork of scattered skills...')],
        ['hero', tr('よせ集めじゃない。一つずつ、うけついだ わざだ。', 'Not a patchwork. Every one of them was entrusted to me.')],
        ['officer', tr('……だが、もう おそい。大コレクターの グリーフさまが、古いいせきで『ゼロの書』を見つけた。', '...No matter. You are too late. Grand Collector Grief has found the Tome of Zero in the Ancient Ruins.')],
        ['text', tr('ヴェルムは マントを ひるがえし、きりの中へ 消えた。奥の へやには、うばわれた本が のこされていた。', 'Velm sweeps his cloak and vanishes into the mist. In the back room, the stolen books remain.')],
        ['shiori', tr('古いいせき……！ いそがなきゃ。ゼロの書を わたしちゃ だめ！', "The Ancient Ruins...! We have to hurry! We can't let them take the Tome of Zero!")],
        ['hero', tr('いせきに入れるのは、ランクBの ハンターだけだ。まずは ランクアップテストを うけよう。', 'Only Rank B hunters are allowed into the ruins. First, we pass the promotion trial.')],
      ];
    },
  },
  // ---------------------------------------------------------------- 第2幕
  mem3: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('グリモアが ふるえ、うつした本の 文字が いっせいに 光りだした。', 'The grimoire trembles, and every transcribed word shines in unison.')],
        ['shiori', tr('いせきの底には、ふういんの ドアがあるの。たくさんの わざが ひびきあわないと 開かない。', "Deep in the ruins lies a sealed gate. It only opens when enough skills resonate together.")],
        ['shiori', tr('……今の わたしたちなら、開けられる。', '...With what we have now, we can open it.')],
        ['hero', tr('シオリ？ ふるえているのか。', 'Shiori? Are you shaking?')],
        ['shiori', tr('なんだか こわいの。この先は、思いだしちゃ いけないことのような 気がして。', "I'm a little scared. It feels like whatever lies ahead is something I wasn't meant to remember.")],
        ['hero', tr('いっしょに行く。一人で 思いだすことはない。', "We're going together. You won't have to face it alone.")],
        ['shiori', tr('……うん。ありがとう。', '...Yeah. Thank you.')],
      ];
    },
  },
  griefMeet: {
    get lines(): SceneDef['lines'] {
      return [
        ['grief', tr('来たか、うつわの 持ち主。見ろ！ 40年かけて さがした『ゼロの書』だ。', 'So you came, bearer of the vessel. Behold! The Tome of Zero I hunted for forty years!')],
        ['grief', tr('だが、この本は 開かない。千さつの本を ささげても、1ページも……。おまえの うつわが あれば 開くはずだ！', 'Yet it refuses to open. Even after sacrificing a thousand books, not a single page... With your vessel, it will!')],
        ['hero', tr('どうして、そこまで するんだ。', 'Why go this far?')],
        ['grief', tr('わしも、わざを 持たずに生まれた。だから 集めた。おまえになら 分かるだろう。', 'I too was born without a single skill. So I hoarded them all. Surely you understand.')],
        ['hero', tr('気持ちは 分かる。でも、うばった本は、なにも おしえてくれなかったはずだ。', 'I understand how it feels. Still, stolen books never truly taught you anything, did they?')],
        ['grief', tr('……だまれ！ うつわを よこせ！', '...Silence! Hand over the vessel!')],
      ];
    },
  },
  griefWin: {
    get lines(): SceneDef['lines'] {
      return [
        ['grief', tr('……ああ。千さつ そろえて、ただの一つも 自分のものに ならなかった。', '...Ah. A thousand tomes gathered, and not one ever truly became mine.')],
        ['grief', tr('おしえてくれる人も、わたす相手も、いなかったからな……。その箱は、おまえが 開けろ。', 'I had no one to teach me, and no one to pass them on to... Open that chest yourself.')],
        ['text', tr('グリーフは つえを おき、くらい所へ 消えていった。', 'Grief sets down his staff and slips away into the shadows.')],
        ['shiori', tr('……箱を 開けよう。', "...Let's open the chest.")],
      ];
    },
  },
  fake: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('箱の中に、星のもようの 本があった。『ゼロの書・アカシャ』。', 'Inside rests a book patterned with stars: the Tome of Zero: Akasha.')],
        ['hero', tr('これで、ししょうを たすけられる……！', 'Now we can save Master...!')],
        ['text', tr('ページを開く。グリモアが 光り、文字を うつそうとする。――だが、すぐに 止まった。', 'You open the cover. Your grimoire glows to transcribe it—then abruptly stops.')],
        ['shiori', tr('……ちがう。', '...No. This is wrong.')],
        ['shiori', tr('これ、うつしだよ。だれかが まねて書いた ニセモノ。ほんものじゃない！', "This is just a copy! A counterfeit someone forged. It's not the real one!")],
        ['hero', tr('ニセモノ、なのか。', 'A fake...?')],
        ['text', tr('そのとき、ニセモノの本から 光がぬけ、遠くへ すいあげられていく！', 'Suddenly, streams of light burst from the counterfeit tome and soar away into the distance!')],
        ['shiori', tr('この本だけじゃない……。だれかが、世界じゅうの わざを すいあげてる！ ニセモノは、そのための 目じるしだったんだ！', "It's not just this book... Someone is draining skills from across the whole world! This fake was a beacon!")],
        ['hero', tr('町が しんぱいだ。もどろう！', "I'm worried about the town. Let's head back!")],
      ];
    },
  },
  drain: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('町は 大さわぎに なっていた。', 'The town is in an uproar.')],
        ['smith', tr('おかしい……。きのうまで できていた うちかたが、どうしても 思いだせんのだ。', "This makes no sense... Techniques I've hammered for decades—I can't remember a single swing!")],
        ['clerk', tr('ハンターのみなさんが、つぎつぎに わざを 使えなくなっています。本の文字が 消えていくって……。', 'Hunters everywhere are losing their skills one after another. The words in their books are fading away...')],
        ['priest', tr('……ししょうさまと 同じ のろいです。わざも きおくも、ぬけ落ちてゆく。世界じゅうで 起きているのでしょう。', '...The very same curse that struck your Master. Skills and memories slipping away—across the entire world.')],
        ['hero', tr('ししょうは、さいしょに すわれたのか。ゼロの書を いちばん近くまで 追っていたから。', 'Master was drained first because he got closest to the Tome of Zero.')],
        ['shiori', tr('団長が、世界じゅうの わざを 集めてるんだ。でも、わたしたちの本は 消えてない。空のうつわの 中にあるから。', "The Collectors' Leader is pulling every skill to himself. Yet ours haven't vanished—they're safe inside the Empty Vessel.")],
        ['text', tr('グリモアに 新しい文字が うかぶ。「しずむ図書館に、はじまりのページが ある」。', 'New words surface on your grimoire: "In the Sunken Library lie the pages of the beginning."')],
        ['shiori', tr('しずむ図書館……。そこに、ぜんぶの 答えがある。わたしが わすれたことも、きっと。', 'The Sunken Library... Every answer is waiting there. Even what I forgot.')],
      ];
    },
  },
  // ---------------------------------------------------------------- 第3幕
  mem4: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('グリモアの ページに、水面のような もようが ゆれている。', 'Ripples like water shimmer across the pages of the grimoire.')],
        ['shiori', tr('見えた……。しずむ図書館は、北の みずうみの底。むかし、けんじゃたちが 一さつの本を 分けた場所。', 'I see it... The Sunken Library lies beneath the northern lake, where the sages once split the Tome.')],
        ['hero', tr('けんじゃ？', 'The sages?')],
        ['shiori', tr('うん。……わたしも そこにいた。ずっと、ずっと前に。', 'Yes. ...I was there too. A long, long time ago.')],
        ['hero', tr('行こう。わすれたままでいるより、きっといい。', "Let's go. Remembering is better than staying in the dark.")],
        ['shiori', tr('……うん。あなたと いっしょなら。', '...Yeah. As long as you are with me.')],
        ['text', tr('ギルドから「しずむ図書館」へ 行けるようになった。', 'The Sunken Library is now open at the Hunter Guild.')],
      ];
    },
  },
  libMeet: {
    get lines(): SceneDef['lines'] {
      return [
        ['guard', tr('うつわを 持つ者よ。ここは、分けられた書の 場所。', 'Bearer of the vessel. Here lies the birthplace of the divided tomes.')],
        ['guard', tr('ページの数を 見せよ。その手にあるものは、うばったものか。それとも、うけついだものか。', 'Show me the measure of your pages. Are the skills in your hands stolen—or inherited?')],
        ['hero', tr('うけついだものだ。一つ のこらず。', 'Inherited. Every single one.')],
        ['guard', tr('ならば、わざで 示せ。', 'Then prove it with your strength.')],
      ];
    },
  },
  truth: {
    get lines(): SceneDef['lines'] {
      return [
        ['guard', tr('……よい。うばった わざは、持ち主の手で さびる。おまえの わざは、どれも 生きている。', '...Well fought. Stolen skills rust in the thief’s hands. Every skill you wield is alive.')],
        ['text', tr('石の本だなが 左右に開き、かべいっぱいの 文字が あらわれた。', 'Stone bookshelves part to either side, revealing ancient script carved across the wall.')],
        ['guard', tr('ゼロの書は、世界を書きかえる おそろしい力。一人が 手にすれば、ほかのみんなが 空っぽになる。世界は 一ど ほろびかけた。', 'The Tome of Zero wields terrifying power to rewrite the world. When one claims it, all others are hollowed out. Once, the world nearly perished.')],
        ['guard', tr('けんじゃたちは 本をほどき、たくさんの ページに分けて くばった。少しずつ持てば、だれも ひとりじめ できない。', 'So the sages unbound the tome and shared its pages among many. If each holds a piece, no single soul can hoard it all.')],
        ['hero', tr('それが スキルブック……。じゃあ、ゼロの書を 元にもどすというのは。', 'Those became the Skillbooks... Then restoring the Tome of Zero means—')],
        ['guard', tr('世界じゅうから、わざを うばうということだ。', 'Stealing every skill from everyone in the world.')],
        ['shiori', tr('……思いだした。このグリモアは、ゼロの書の ひょうし。中身を ほどかれて 空っぽになった うつわ。', '...I remember everything. This grimoire is the binding of the Tome of Zero—the empty vessel left behind when its pages were unbound.')],
        ['shiori', tr('わたしは、さいごのページに はさまれた しおり。だれも 二どと 開かないように、ねむりつづけるはずだった……。', 'And I am the bookmark placed at the final page. I was meant to sleep forever so no one would ever open it again...')],
        ['shiori', tr('わたしが 目をさましたから、コレクター団は うつわを 見つけた。ぜんぶ わたしのせいで……。', 'Because I woke up, the Collectors found the vessel. This is all my fault...')],
        ['pope', tr('いや、きみのおかげだよ、シオリ。よくぞ うつわを ここまで そだててくれた。', 'No, I have you to thank, Shiori. You nurtured the vessel marvelously.')],
        ['text', tr('空中に、白いふくの 人が うかんでいた。', 'A figure in white robes hovers in midair.')],
        ['pope', tr('わたしは オルド。コレクター団の 団長だ。きみの ししょうとは、いっしょに ゼロの書を 追った仲でね。', 'I am Ordo, Leader of the Collectors. Your Master and I once sought the Tome of Zero together.')],
        ['pope', tr('かれは とちゅうで 引きかえした。「わざは 分けあうものだ」とね。だから、さいしょに すわせてもらった。', 'He turned back halfway, claiming skills were meant to be shared. So I saw fit to drain him first.')],
        ['hero', tr('ししょうを、あんな目に……！', 'You did that to Master...!')],
        ['pope', tr('すべてを 一さつにして わたしが くばれば、この ずるさは 終わる。さあ、きみの わざも 返してもらおう！', 'When I bind all skills into one tome and distribute them myself, this unfair world ends. Now, return your skills as well!')],
        ['text', tr('まぶしい 光のなみ！ グリモアの文字が はがれ、すいあげられていく！', 'A blinding wave of light surges! The words peel off your grimoire and are pulled upward!')],
        ['shiori', tr('だめ……！ みんなの わざが……！', "No...! Everyone's skills...!")],
        ['text', tr('あとには、文字をなくした グリモアと、声をなくした しおりだけが のこされた。', 'Left behind are only a wordless grimoire and a silent bookmark.')],
        ['text', tr('うつした本の力が、すべて うばわれた。わざも のうりょくも、使えなくなっている。', 'All power from your transcribed books has been stolen. Both skills and stats are sealed.')],
      ];
    },
  },
  // ---------------------------------------------------------------- 第4幕
  despair: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('町は しずまりかえっていた。かじやの 音も、うたも 聞こえない。だれもが わざをわすれ、立ちつくしている。', 'Silence hangs heavy over town. No clang of the anvil, no song in the air. Everyone stands frozen, stripped of their craft.')],
        ['hero', tr('シオリ。……シオリ？', 'Shiori. ...Shiori?')],
        ['text', tr('しおりは うすく光るだけで、返事をしない。グリモアは、さいしょの日みたいに まっ白だ。', 'The bookmark only glimmers faintly, giving no reply. The grimoire is as blank as the day you found it.')],
        ['hero', tr('……ページは 消えた。でも、おそわったことまで 消えたわけじゃない。', "...The pages are gone. But what they taught me isn't.")],
        ['hero', tr('会いに行こう。わざを わたしてくれた、町のみんなに。', "I'll go see them—everyone in town who entrusted their skills to me.")],
        ['text', tr('道具屋・ぶき・ぼうぐ屋・しんでん・銀行・ギルドを たずねよう。', 'Visit the Item Shop, Smithy, Temple, Bank, and Hunter Guild.')],
      ];
    },
  },
  heartShop: {
    get lines(): SceneDef['lines'] {
      return [
        ['shop', tr('おう……いらっしゃい、だったかな。ねだんを みんな わすれちまってな。いくらで売ればいいか 分からないんだ。', "Hey... welcome, I think? Forgot all my prices. Can't even remember what anything sells for.")],
        ['shop', tr('だが、一つだけ わすれてない。しなものってのは、だれかの手に わたって はじめて 生きものになるんだ。', "But one thing I haven't forgotten: goods only come alive once they're placed in someone's hands.")],
        ['shop', tr('だから、持ってけ。お金は 帰ってきてからでいい！', 'So take whatever you need. Pay me after you come back alive!')],
        ['hero', tr('本も、きっと 同じですね。', 'Books work the exact same way, don’t they?')],
        ['text', tr('「二だん」の書の 文字が、グリモアに もどってきた！', 'The script of the Twin-tier tomes returns to your grimoire!')],
      ];
    },
  },
  heartSmith: {
    get lines(): SceneDef['lines'] {
      return [
        ['smith', tr('……うちかたを、すっかり わすれた。30年 やってきて、このざまだ。', '...Thirty years at the anvil, and I forgot how to swing a hammer.')],
        ['smith', tr('だがな、なんのために うつのかは わすれちゃいない。おまえが、生きて 帰ってくるためだ。', "But I haven't forgotten WHY I forge. So you make it back alive.")],
        ['smith', tr('手を見せてみろ。……ほら、たこは 消えてないじゃないか。体が おぼえてる、思いだせ！', "Show me your hands. ...See those calluses? They're still there. Your body remembers—wake it up!")],
        ['text', tr('けんの書と、力の書の 文字が、グリモアに もどってきた！', 'The script of your Sword and Might tomes returns to your grimoire!')],
      ];
    },
  },
  heartPriest: {
    get lines(): SceneDef['lines'] {
      return [
        ['priest', tr('いのりの ことばは、すべて わすれました。……けれど、いのる心は ここにあります。', 'Every word of every prayer has slipped my mind... Yet the heart that prays remains right here.')],
        ['priest', tr('ししょうさまは、よく 話しておられました。「あの子は 読めないのではない。自分の よはくを 知っているだけだ」と。', 'Your Master often said: "It is not that the child cannot read. They simply know the space left blank within."')],
        ['hero', tr('よはく……。', 'Space left blank...')],
        ['priest', tr('空いているからこそ、うけとれる。どうか、もう一ど。', 'Because there is room inside, you can receive again. Please, try once more.')],
        ['text', tr('まほうの書と、まりょくの書の 文字が、グリモアに もどってきた！', 'The script of your Magic and Wisdom tomes returns to your grimoire!')],
      ];
    },
  },
  heartClerk: {
    get lines(): SceneDef['lines'] {
      return [
        ['clerk', tr('しょるいの 読みかたを、わすれてしまって……。だめですね、うけつけ なのに。', "I forgot how to read the guild ledgers... Not much of a receptionist, am I?")],
        ['clerk', tr('でも、あなたのことは おぼえています。ランクEの、わざが 一つもなかったころから、ずっと 見ていましたから。', "Still, I remember you. I've been watching since back at Rank E, when you didn't have a single skill.")],
        ['clerk', tr('だれかを まもって 帰ってくるたびに、少しずつ 大きくなっていく せなかを。', 'Every time you returned after protecting someone, your shoulders looked a little steadier.')],
        ['text', tr('たての書と、まもりの書の 文字が、グリモアに もどってきた！', 'The script of your Shield and Guard tomes returns to your grimoire!')],
      ];
    },
  },
  heartBanker: {
    get lines(): SceneDef['lines'] {
      return [
        ['banker', tr('数を、かぞえられなくなりました。金庫の中が 多いのか 少ないのかも 分かりません。', "I can no longer count numbers. I couldn't even tell if the vault is full or empty.")],
        ['banker', tr('ですが、ご恩だけは わすれません。この町が どれほど あなたに たすけられたか。', 'Even so, I cannot forget our gratitude—how many times you helped this town.')],
        ['banker', tr('しんようとは、ノートに 書けないもの。今こそ お返しいたします！', 'True trust is never written in a ledger. Let us repay it now!')],
        ['text', tr('幸運の書の 文字が、グリモアに もどってきた！', 'The script of your Fortune tomes returns to your grimoire!')],
      ];
    },
  },
  rally: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('5つの 光が、グリモアの上で 重なった。', 'Five lights converge above the grimoire.')],
        ['shiori', tr('……きこえる。みんなの 声！', '...I hear them. Everyone’s voices!')],
        ['hero', tr('シオリ！', 'Shiori!')],
        ['shiori', tr('文字は すわれても、わたした気持ちは 消えないんだね。だから、もう一ど うつせた！', 'Even if the words were stolen, the hearts that gave them never faded. That’s why we could transcribe them again!')],
        ['shiori', tr('ゼロの書には、これがない。一人で 持つ本だから。', 'The Tome of Zero doesn’t have this—because one person holds it alone.')],
        ['shiori', tr('オルドは「書のとう」にいる。ニセの うつわに 世界じゅうの わざを つめこんで、ゼロの書を 作り直そうとしてる。', 'Ordo is at the Tower of Tomes, stuffing the world’s skills into a false vessel to remake the Tome of Zero.')],
        ['hero', tr('行こう。みんなの わざを、返してもらいに。', "Let's go—to win back everyone's skills.")],
        ['text', tr('ギルドから「書のとう」へ 行けるようになった。これが さいごの 戦いだ。', 'The Tower of Tomes is now open at the Hunter Guild. This is the final battle.')],
      ];
    },
  },
  popeMeet: {
    get lines(): SceneDef['lines'] {
      return [
        ['pope', tr('来たか。見ろ！ すべての わざが、いま 一さつに もどる。', 'You arrived. Look! Every skill in existence now returns to a single tome!')],
        ['hero', tr('ニセの うつわに つめこんだだけだ。', 'All you did was cram them into a counterfeit vessel.')],
        ['shiori', tr('オルド。この本はね、だれも ひとりじめできないように、みんなで 分けたものなの。', 'Ordo, that tome was divided so nobody could ever monopolize it.')],
        ['pope', tr('みんな？ その「みんな」が、わたしに なにをくれた！ わざを持たない子どもに、石のほかに なにをなげた！', '"Everyone"? What did "everyone" ever give me?! What did they throw at a talentless child besides stones?!')],
        ['hero', tr('……ここにも、持たずに生まれた者がいる。でも、わたされたのは 石だけじゃなかった。', '...Someone born without talent stands right before you. Yet stones were not all that people handed me.')],
        ['pope', tr('ならば 見せてもらおう。うけとったという、その わざを！', 'Then show me these skills you claim to have received!')],
      ];
    },
  },
  void: {
    get lines(): SceneDef['lines'] {
      return [
        ['pope', tr('終わりだ。ゼロの書・さいごの ページ――「無」！', 'It ends here. The final page of the Tome of Zero—"Void"!')],
        ['text', tr('すべての わざが 消えた。けんの重さも、まほうの ことばも、なにも 思いだせない。', 'Every skill vanishes. The weight of a sword, the words of a spell—all slips away.')],
        ['pope', tr('これが さいきょうの 一つ。どんな わざも、この 1ページには かなわない。', 'Behold the supreme One. No skill can stand against this single page.')],
        ['shiori', tr('……一つだけ なら、ね。', '...If it were just one, maybe.')],
        ['shiori', tr('思いだして。あなたが うつしたのは、わざだけじゃないよ！', "Remember! Skills aren't the only thing you transcribed!")],
        ['text', tr('グリモアの ページが いっせいに めくれる。一さつ、また一さつ。うつした すべての本が よびあう！', 'Every page of the grimoire flies open at once. Tome after tome, every book you ever transcribed answers the call!')],
        ['shiori', tr('ひびけ、みんなの わざ！', "Resonate—everyone's skills!")],
        ['text', tr('【きょうめい】うつした ぜんぶの本の わざが、ぶきに かんけいなく 使える！', '[Resonance] Use skills from ALL transcribed books regardless of your equipped weapon!')],
        ['text', tr('[1]〜[5] で わざ、[G] で つぎの わざの組に きりかわる。いろいろな わざを使うほど ダメージが ふえる！', '[1]–[5] for skills, [G] to cycle skill sets. Using more distinct skills boosts your damage!')],
      ];
    },
  },
  voices: {
    get lines(): SceneDef['lines'] {
      return [
        ['pope', tr('なぜだ……なぜ おされる！ ただの 小さな わざの よせ集めに！', 'Impossible... How am I being pushed back by a heap of trivial skills?!')],
        ['smith', tr('うて！ そいつは おれの ハンマーだ！', "Swing true! That's my hammer behind you!")],
        ['clerk', tr('あなたなら、まもれます！', 'We know you can protect us!')],
        ['priest', tr('いのりは、とどいています。', 'Our prayers have reached you.')],
        ['banker', tr('お礼をつけて、返してやりなさい！', 'Pay him back with full interest!')],
        ['shop', tr('お金は あとでいいからな！', 'Put it all on my tab!')],
        ['hero', tr('一人で 手に入れた わざなんて、一つもない！', 'Not a single skill here was won alone!')],
        ['text', tr('町の人たちの 声が、グリモアに 重なった。HPと MPが ぜんかいふくした！', 'The voices of the townsfolk echo through the grimoire. HP & MP fully restored!')],
      ];
    },
  },
  popeFall: {
    get lines(): SceneDef['lines'] {
      return [
        ['pope', tr('……空っぽだ。すべての わざを 集めて、わたしの中は 空っぽの ままだった。', '...Empty. I gathered every skill in the world, yet inside I remained hollow.')],
        ['hero', tr('空っぽなら、まだ 書ける。', 'If the pages are blank, there is still room to write.')],
        ['pope', tr('……！', '...!')],
        ['shiori', tr('よはくが なければ、なにも 書きこめないんだよ。', 'Without blank space, nothing new can ever be written.')],
        ['text', tr('ゼロの書が ほどけていく。光の ページが とうの まどから、世界じゅうへ とんでいく。', 'The Tome of Zero unravels. Glowing pages drift out the tower windows and scatter back across the world.')],
        ['text', tr('ひざをついた オルドの手もとに、一さつだけ 本が のこった。『けんの書・初級』――だれもが さいしょに 読む本だ。', 'At the knees of the fallen Ordo remains a single book: Tome of the Sword: Novice—the first book everyone reads.')],
        ['pope', tr('……わたしにも、読めるだろうか。', '...Could even I learn to read it?')],
        ['shiori', tr('読めなかったら、だれかに おしえてもらえば いいよ。', "If you can't, just ask someone to teach you.")],
      ];
    },
  },
  // ---------------------------------------------------------------- 終章
  ending: {
    dark: true,
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('世界に、わざが もどっていく。かじやの音が もどり、うたが もどり、町の 声が もどってくる。', 'Skills return to the world. The ring of the hammer, the hum of song, the chatter of town all return.')],
        ['text', tr('グリモアの さいごのページに、ゆっくり 文字が うかんだ。', 'On the final page of the grimoire, words slowly emerge.')],
        ['shiori', tr('ねえ、たいとるが 書いてある。……『ゼロの書・アカシャ』。', 'Hey, look at the title... "Tome of Zero: Akasha."')],
        ['hero', tr('まぼろしの、スキルブック……。', 'The phantom Skillbook...')],
        ['shiori', tr('でもね、中身は おそろしい わざじゃないよ。書庫で見つけた さいしょの一さつ。てんしゅの本、おやかたの本、しんかんの本……。', "But inside aren't fearsome secrets. It's the first book from the archive, the Shopkeeper's tome, the Blacksmith's, the Priest's...")],
        ['shiori', tr('あなたが 出会った わざと、わたしてくれた 人の なまえ。ぜんぶ 書いてある。', 'Every skill you found and every person who shared it with you—every name is written here.')],
        ['shiori', tr('世界を しはいする 本じゃなくて。これは、あなただけの スキルブック。', 'Not a tome to rule the world. This is your very own Skillbook.')],
        ['hero', tr('……帰ろう。みんなの ところへ。', "...Let's go home. To everyone.")],
      ];
    },
  },
  epilogue: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('家に、しらせが とどいた。ししょうが 目をさましたのだ。', 'Word reaches your home: your Master has awakened.')],
        ['master', tr('……長い ゆめを 見ていた。おまえが、本を 読んでいる ゆめだ。', '...I had a long dream. A dream that you were reading books.')],
        ['hero', tr('読めるように なったよ、ししょう。', 'I can read them now, Master.')],
        ['master', tr('知っているとも。わしの メモを 読んだのだからな。', 'Of course you can. You read my note, after all.')],
        ['master', tr('オルドは、わしが とちゅうで 手をはなしてしまった 友だちだ。……歩けるようになったら、会いに行こう。', "Ordo was an old friend whose hand I let slip along the way. ...Once I'm back on my feet, I'll go see him.")],
        ['text', tr('グリモアを めくっていた シオリが、声をあげた。', 'Flipping through the grimoire, Shiori lets out a gasp.')],
        ['shiori', tr('ねえ、見て！ まだ 白いページが あるよ！', 'Hey, look! There are still blank pages left!')],
        ['shiori', tr('まだ だれも 見つけていない「消えたスキルブック」が、世界に ねむってるんだって。', 'They say undiscovered "Lost Skillbooks" are still sleeping out there in the world.')],
        ['hero', tr('じゃあ、さがしに 行こうか。', 'Shall we go look for them?')],
        ['shiori', tr('うん！ いっしょにね。', 'Yes! Together!')],
      ];
    },
  },
  // ---------------------------------------------------------------- 物語ができる前のセーブ
  legacy: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('家の 本だなの 奥で、何かが 光っている。せびょうしに なにも 書かれていない 本だ。', 'Something glimmers at the back of your bookshelf—a tome with a completely blank spine.')],
        ['shiori', tr('やっと 見つけてくれた！ わたしは シオリ。この『白紙のグリモア』の、しおりのようせい。', "You finally found me! I'm Shiori, the Bookmark Fairy of this Blank Grimoire.")],
        ['shiori', tr('あなたが 集めてきた本は、ぜんぶ この本に うつしておいたよ。', 'I went ahead and transcribed all the books you collected into this tome.')],
        ['shiori', tr('どんなねがいも かなう まぼろしの本『ゼロの書・アカシャ』。それを 見つけなきゃいけない気がするの。', 'I feel like we have to find the phantom tome that grants any wish: the Tome of Zero: Akasha.')],
        ['shiori', tr('しんでんで ねむりつづけている、あなたの ししょうを たすけるためにも。いっしょに さがそう！', 'To save your Master sleeping in the Temple too—let’s search for it together!')],
        ['text', tr('しおりのようせい シオリが なかまになった！ [T] キーで シオリに そうだんできる。', 'Bookmark Fairy Shiori joined you! Press [T] anytime to talk to Shiori.')],
        ['text', tr('[B] キーで「ずかん」を 開ける。手ばなした本の きろくも、ずっと のこる。', 'Press [B] to open your Codex. Records of sold books remain too.')],
      ];
    },
  },
  legacy2: {
    get lines(): SceneDef['lines'] {
      return [
        ['shiori', tr('あなたの 本を読んでいたら、いろいろ 思いだしたよ。スキルブックは、むかし 一さつの本だったのを、みんなで 分けたんだって。', 'Reading your books jogged my memory! Long ago, Skillbooks were one tome divided among everyone.')],
        ['shiori', tr('その本を うばって回っている、コレクター団っていう 人たちがいるの。本の力を わるいことに 使ってるの。', 'A group called the Collectors has been stealing those books and misusing their power.')],
        ['shiori', tr('大コレクターの グリーフが、いせきの底で『まぼろしの本』を 見つけたって。急がなきゃ！', 'Grand Collector Grief supposedly found the phantom tome in the depths of the ruins. Hurry!')],
        ['hero', tr('いせきの底へ いそごう。', "Let's hurry to the bottom of the ruins.")],
      ];
    },
  },
  legacy3: {
    get lines(): SceneDef['lines'] {
      return [
        ['text', tr('古いいせきで 手に入れた たからを、シオリが じっと 見ている。すると たからは、星のもようの本に すがたを変えた。', 'Shiori gazes at the treasure from the Ancient Ruins. It shifts form into a book patterned with stars.')],
        ['shiori', tr('『ゼロの書・アカシャ』……。ううん、これ うつしだよ。だれかが まねて書いた ニセモノ。', 'Tome of Zero: Akasha... No, wait—this is a copy! A counterfeit forged by someone.')],
        ['text', tr('本から 光がぬけ、遠くへ すいあげられていく。', 'Streams of light burst from the tome and soar away into the distance.')],
        ['shiori', tr('コレクター団だ。本から 力を うばっている人たち。ニセモノは、わざを すいあげる 目じるしだったんだ！', "It's the Collectors—they're draining skills from across the world. The fake was a beacon!")],
      ];
    },
  },
};

/** 物語ができる前のセーブで、見たことにする場面（legacy だけを、続きを始めたときに見せる） */
export const LEGACY_SEEN: string[] = ['opening', 'blank', 'awaken', 'meet', 'old'];
/** legacy2・legacy3 を見たら、見たことにする場面 */
export const LEGACY2_SKIP: SceneId[] = ['mem1', 'cult1', 'cult1win', 'mem2', 'officerMeet', 'officerWin'];
export const LEGACY3_SKIP: SceneId[] = [...LEGACY2_SKIP, 'mem3', 'griefMeet', 'griefWin', 'fake'];

/** 第4幕で会いに行く町の人と、会うと力が戻る本 */
export const HEARTS: { npc: 'shop' | 'smith' | 'priest' | 'clerk' | 'banker'; scene: SceneId; place: string }[] = [
  { npc: 'smith', scene: 'heartSmith', get place() { return tr('ぶき・ぼうぐ屋', 'Smithy'); } },
  { npc: 'priest', scene: 'heartPriest', get place() { return tr('しんでん', 'Temple'); } },
  { npc: 'clerk', scene: 'heartClerk', get place() { return tr('ギルド', 'Guild'); } },
  { npc: 'shop', scene: 'heartShop', get place() { return tr('道具屋', 'Item Shop'); } },
  { npc: 'banker', scene: 'heartBanker', get place() { return tr('銀行', 'Bank'); } },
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
      ? tr('わざを使って まものを たおす', 'Defeat the monster with your skill')
      : d.seen.includes('blank')
        ? tr('ギルドから「わすれられた書庫」へ行き、奥のたから箱を開ける', 'Visit the Guild, enter Forgotten Archive, and open the chest')
        : tr('家の 本だなを 調べる', 'Check the bookshelf at home');
    return { chapter: tr('プロローグ　白紙の本と さいしょの1ページ', 'Prologue: Blank Book & First Page'), goal };
  }
  const chapter = d.seen.includes('popeFall')
    ? tr('エピローグ　さいごの 1ページ', 'Epilogue: The Final Page')
    : d.seen.includes('truth')
      ? tr('第4まく　集めた力の さいごの戦い', 'Act 4: Final Battle of Gathered Bonds')
      : d.seen.includes('drain')
        ? tr('第3まく　しずむ図書館の ひみつ', 'Act 3: Secret of the Sunken Library')
        : d.seen.includes('officerWin')
          ? tr('第2まく　ひびきあう本と 世界のいへん', 'Act 2: Resonating Tomes & Crisis')
          : tr('第1まく　消えた わざをもとめて', 'Act 1: Seeking the Lost Skills');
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
  const howTo = tr(
    '宝箱や 道具屋で さがすか、町の人の おねがいを かなえてみよう。',
    'Look in chests and the Item Shop, or fulfill townsfolk requests.',
  );
  if (d.cleared) {
    if (!seen('drain')) return { goal: tr('町へ もどる', 'Return to town'), advice: tr('町のみんなが しんぱいだよ。もどろう！', "I'm worried about everyone in town. Let's head back!") };
    if (!seen('mem4')) {
      const n = Math.max(0, lack(MEM_BOOKS.mem4));
      return {
        goal: tr(`本を ${MEM_BOOKS.mem4} さつ うつす（あと ${n} さつ）`, `Transcribe ${MEM_BOOKS.mem4} books (${n} left)`),
        advice: tr(
          `「しずむ図書館」の場所、あと ${n} さつ うつせば 思いだせそう。${howTo}各地にいる コレクター団に 気をつけてね。`,
          `Transcribe ${n} more book(s) and I think I'll remember where the Sunken Library is. ${howTo} Watch out for Collectors wandering the dungeons!`,
        ),
      };
    }
    if (!seen('truth')) {
      const lib = dungeonById(LIBRARY_ID)!;
      return {
        goal: tr(`『${lib.name}』の おくへ 行く`, `Reach the depths of ${lib.name}`),
        advice: tr(
          `ギルドから『${lib.name}』へ 行こう。おくで 何かが まってる。……こわいけど、たしかめなきゃ。`,
          `Head to ${lib.name} from the Guild. Something awaits in its depths... It's scary, but we have to find out.`,
        ),
        target: lib,
      };
    }
    if (!seen('despair')) return { goal: tr('町へ もどる', 'Return to town'), advice: '' };
    if (!seen('rally')) {
      const rest = HEARTS.filter((h) => !seen(h.scene)).map((h) => h.place);
      return {
        goal: rest.length ? tr(`町の人に 会う（${rest.join('・')}）`, `Visit townsfolk (${rest.join(', ')})`) : tr('グリモアの光を 見まもる', 'Watch the grimoire glow'),
        advice: '',
      };
    }
    if (!seen('popeFall')) {
      const tower = dungeonById(TOWER_ID)!;
      return {
        goal: tr(`『${tower.name}』で オルドを 止める`, `Stop Ordo in ${tower.name}`),
        advice: tr(
          `ギルドから『${tower.name}』へ 行こう。さいごの 戦いだ。うつした本が 多いほど 強くなるよ（今は ${d.codex.length} さつ）。`,
          `Head to ${tower.name} from the Guild. This is the final battle—the more books you've transcribed, the stronger you'll be (currently ${d.codex.length}).`,
        ),
        target: tower,
      };
    }
    if (!seen('epilogue')) return { goal: tr('家に 帰る', 'Go home'), advice: tr('家に 帰ろう。みんなが 待ってる。', "Let's go home. Everyone is waiting.") };
    const left = lack(BOOKS.length);
    return left > 0
      ? {
          goal: tr(`のこりの本を 集める（あと ${left} さつ）`, `Collect remaining books (${left} left)`),
          advice: tr(`まだ うつしていない本が あと ${left} さつ あるよ。のんびり 集めていこう。`, `There are still ${left} more books to transcribe. Let's take our time and find them all!`),
        }
      : {
          goal: tr('「消えたスキルブック」の うわさを待つ', 'Enjoy endless adventures'),
          advice: tr('すごい！ 今ある本は ぜんぶ うつしたね！ のんびり ぼうけんを 楽しもう。', "Amazing! We've transcribed every single book! Let's enjoy adventuring at our own pace."),
        };
  }
  if (d.rank >= RANK_B) {
    if (!seen('mem3')) {
      const n = lack(MEM_BOOKS.mem3);
      return {
        goal: tr(`本を ${MEM_BOOKS.mem3} さつ うつす（あと ${Math.max(0, n)} さつ）`, `Transcribe ${MEM_BOOKS.mem3} books (${Math.max(0, n)} left)`),
        advice: tr(
          `いせきの底には ふういんがあるみたい。あと ${n} さつ うつせば 開け方を 思いだせそう。${howTo}`,
          `There's a seal deep in the ruins. Transcribe ${n} more book(s) and I should remember how to open it. ${howTo}`,
        ),
      };
    }
    return {
      goal: tr(`${RUINS.name}の さいしんぶ（地下${RUINS.depths.length}かい）へ行く`, `Reach ${RUINS.name} B${RUINS.depths.length}F`),
      advice: tr(
        `町の 入口から ${RUINS.name}へ 行こう。地下 ${RUINS.depths.length} かいに グリーフがいるはず。じゅんびしてね。`,
        `Enter ${RUINS.name} from the town entrance. Grief should be on B${RUINS.depths.length}F. Make sure you're prepared!`,
      ),
      target: RUINS,
    };
  }
  const field = FIELD_DUNGEONS.find((x) => x.rank === d.rank && !d.conquered.includes(x.id));
  const toField = (x: DungeonDef): Step => ({
    goal: tr(`『${x.name}』を クリアする`, `Clear ${x.name}`),
    advice: tr(
      `ギルドから『${x.name}』へ 行こう。地下 ${x.depths.length} かいの クリアの宝箱を 開けると テストが うけられるよ。`,
      `Head to ${x.name} from the Guild. Open the Clear Chest on B${x.depths.length}F to unlock the promotion trial!`,
    ),
    target: x,
  });
  if (d.rank === 2) {
    const hideout = dungeonById(HIDEOUT_ID)!;
    if (seen('mem2') && !seen('officerWin')) {
      return {
        goal: tr(`『${hideout.name}』へ のりこむ`, `Raid ${hideout.name}`),
        advice: tr(
          `ギルドから『${hideout.name}』へ 行こう。コレクター団が たくさんいるはず。かいふく薬は 足りてる？`,
          `Head to ${hideout.name} from the Guild. Expect plenty of Collectors—stock up on Potions first!`,
        ),
        target: hideout,
      };
    }
    if (field) return toField(field);
    if (!seen('cult1win')) {
      const mine = dungeonById('mine')!;
      return {
        goal: tr(`『${mine.name}』の 奥を もう一ど調べる`, `Revisit the depths of ${mine.name}`),
        advice: tr(
          `『${mine.name}』の おくから いやな けはいがする。もう一ど クリアの宝箱の ところへ 行ってみよう。`,
          `I sense something ominous deep in ${mine.name}. Let's check the Clear Chest chamber again.`,
        ),
        target: mine,
      };
    }
    if (!seen('mem2')) {
      const n = Math.max(0, lack(MEM_BOOKS.mem2));
      return {
        goal: tr(`本を ${MEM_BOOKS.mem2} さつ うつす（あと ${n} さつ）`, `Transcribe ${MEM_BOOKS.mem2} books (${n} left)`),
        advice: tr(
          `あと ${n} さつ うつせば、コレクター団の 手がかりを 思いだせそう。${howTo}`,
          `Transcribe ${n} more book(s) and I might recall a clue about the Collectors. ${howTo}`,
        ),
      };
    }
  }
  if (field) return toField(field);
  const trial = trialFor(d.rank);
  return {
    goal: tr(`テストに ごうかくして ランク ${rankDef(d.rank + 1).name} になる`, `Pass trial for Rank ${rankDef(d.rank + 1).name}`),
    advice: tr(
      `ギルドで ランクアップテストを うけられるよ。${trial?.trial ? `ボスは ${trial.trial.name}。` : ''}ごうかくすれば 新しい場所へ 行けるよ。`,
      `Take the promotion trial at the Guild! ${trial?.trial ? `The boss is ${trial.trial.name}. ` : ''}Pass to unlock new dungeons!`,
    ),
    target: trial,
  };
}

/** シオリに「次は何をする？」と聞いたときの会話。where: いまいるダンジョンと階（町・わが家では null） */
export function shioriTalk(d: SaveData, where: { id: string; floor: number } | null, can: { levelUp: boolean; pray: boolean; request: boolean; fighting: boolean }): SceneDef {
  const step = nextStep(d);
  const lines: SceneDef['lines'] = [];
  if (shioriSilent(d)) {
    return {
      lines: [
        ['text', tr('しおりは、うすく光るだけで 返事をしない。', 'The bookmark only glimmers faintly, giving no reply.')],
        ['hero', tr(`……${step.goal}。今は それしかない。`, `...${step.goal}. That's all I can do right now.`)],
      ],
    };
  }
  const here = where ? dungeonById(where.id) : undefined;
  if (can.fighting) {
    lines.push(['shiori', tr('話はあと！ まずは この人たちを たおさなきゃ！', "Talk later! Let's defeat these foes first!")]);
  } else if (here && where && here.id === step.target?.id) {
    const left = here.depths.length - where.floor;
    const boss = here.trial ?? here.arena;
    lines.push([
      'shiori',
      left > 0
        ? tr(
            `ここが『${here.name}』だよ。いま 地下 ${where.floor} かい、奥まで あと ${left} かい。かいだんを さがそう！`,
            `We're in ${here.name}, B${where.floor}F—${left} floor(s) left to the bottom. Find the stairs!`,
          )
        : boss
          ? tr(`${boss.name}を たおそう！`, `Let's defeat ${boss.name}!`)
          : here.final
            ? d.seen.includes('griefWin')
              ? tr('グリーフは もういない。奥の 箱を 開けてみよう。', 'Grief is gone. Let’s open the chest ahead!')
              : tr('ここが いちばん奥だよ。グリーフを 止めよう！', "This is the deepest floor. Let's stop Grief!")
            : tr('ここが いちばんおく。クリアの宝箱を さがそう！', "This is the bottom floor. Let's find the Clear Chest!"),
    ]);
  } else {
    lines.push(['shiori', step.advice]);
  }
  if (can.fighting) return { lines };
  if (d.cursed.length) {
    lines.push([
      'shiori',
      tr(
        `なぞの本を ${d.cursed.length} さつ 持っているね。道具屋で しらべてもらえば 使えるようになるよ。`,
        `You're holding ${d.cursed.length} Mystery Book(s). Have them appraised at the Item Shop so you can use them!`,
      ),
    ]);
  }
  if (can.request) lines.push(['shiori', tr('町の人の おねがいを かなえてあげられそうだよ。お店に よってみよう！', 'Looks like you can fulfill a townsperson’s request! Drop by the shops!')]);
  if (can.levelUp) lines.push(['shiori', tr('SPが あまっているみたい。かばんの本の レベルを 上げられるよ。', 'You have spare SP! You can level up a book in your bag [K].')]);
  else if (can.pray) lines.push(['shiori', tr('EXPが たまっているね。町の しんでんで SPに かえてもらえるよ。', 'You have enough EXP to convert into SP at the Temple in town!')]);
  return { lines };
}

/** 封印された階段を調べたとき */
export function sealTalk(d: SaveData): SceneDef {
  const n = MEM_BOOKS.mem3 - d.codex.length;
  return {
    lines: [
      ['text', tr('下りかいだんは、光る文字の カベに ふさがれている。', 'The stairs down are blocked by a barrier of glowing runes.')],
      [
        'shiori',
        n > 0
          ? tr(
              `もっと わざが ひびきあわないと 開かないみたい。うつした本が ${MEM_BOOKS.mem3} さつあれば……あと ${n} さつだよ。`,
              `More skills need to resonate before it opens. We need ${MEM_BOOKS.mem3} transcribed books—only ${n} more to go!`,
            )
          : tr('もう少しで 思いだせそうなの。一ど 町に もどってみよう。', 'I feel like I almost remember! Let’s head back to town once.'),
      ],
    ],
  };
}

/** 物語の進み具合で変わる、町の人のひとこと（なければ空） */
export function townLine(d: SaveData, npc: 'shop' | 'smith' | 'priest' | 'clerk' | 'banker'): string {
  const seen = (id: SceneId) => d.seen.includes(id);
  if (inPrologue(d)) return '';
  if (seen('epilogue')) {
    return {
      shop: tr('てんしゅ「ねだんの ふだを見るたび うれしくなるぜ。お金？ もう もらったさ！」', 'Shopkeeper: "Every price tag makes me smile now. The tab? Consider it settled!"'),
      smith: tr('おやかた「わすれてみて 分かった。わざってのは、ありがたいもんだな。」', 'Blacksmith: "Losing it taught me—having a craft to pass on is a real blessing."'),
      priest: tr('しんかん「ししょうさまは、今朝も にわを 歩いておられましたよ。」', 'Priest: "Your Master was strolling through the courtyard again this morning."'),
      clerk: tr('うけつけ「オルドという方が、初級の本をかかえて 来られました。読みかたを おしえてほしいって。」', 'Receptionist: "Someone named Ordo came by holding a Novice book, asking how to read it."'),
      banker: tr('ぎんこう員「世界一の しんようを お持ちのあなたに、言うことは なにもございません。」', 'Banker: "To the person with the highest credit in the world, there is little else to say!"'),
    }[npc];
  }
  if (seen('rally')) {
    return {
      shop: tr('てんしゅ「お金は 帰ってきてからでいい。だから ぶじに 帰ってこいよ。」', 'Shopkeeper: "Pay me when you get back—so make sure you come home safe!"'),
      smith: tr('おやかた「思いだせたぶんで、うてるだけ うってやる。行ってこい！」', 'Blacksmith: "I’ll forge with every ounce of skill I remembered. Go get ’em!"'),
      priest: tr('しんかん「ことばは なくとも、いのっております。」', 'Priest: "Though words fail me, my prayers go with you."'),
      clerk: tr('うけつけ「書のとうへは、ここから 出発できます。……いってらっしゃい。」', 'Receptionist: "You can depart for the Tower of Tomes right from here. ...Stay safe."'),
      banker: tr('ぎんこう員「お礼は 帰ってきてから。どうか お気をつけて。」', 'Banker: "We’ll settle accounts upon your return. Please be careful!"'),
    }[npc];
  }
  if (seen('drain')) {
    return {
      shop: tr('てんしゅ「売り物の本の 字が、朝より うすくなってる 気がするんだ……。」', 'Shopkeeper: "I swear the ink in my books is fainter than it was this morning..."'),
      smith: tr('おやかた「体が おぼえてるぶんだけは まだうてる。だが、いつまでもつか……。」', 'Blacksmith: "My muscles still remember how to forge, barely. No telling how long that’ll last..."'),
      priest: tr('しんかん「同じ ねむりにつく人が、一人、また一人と……どうか ししょうさまを。」', 'Priest: "One after another, people are falling into that same sleep... Please save your Master."'),
      clerk: tr('うけつけ「わざを 失ったハンターが ふえています。たよれるのは あなただけかも。」', 'Receptionist: "More hunters are losing their skills every hour. You may be our only hope."'),
      banker: tr('ぎんこう員「お金の けいさんまで わすれてしまっては、しごとに なりません……。」', 'Banker: "If I forget how to tally numbers, I cannot do my job..."'),
    }[npc];
  }
  if (seen('officerWin')) {
    return {
      shop: tr('てんしゅ「いせきのほうへ、黒マントの 連中が 向かったって話だ。気をつけろよ。」', 'Shopkeeper: "Word is black-cloaked folks headed toward the ruins. Watch your back."'),
      smith: tr('おやかた「いせきの底へ 行くなら、しっかり そうびを きたえていけよ。」', 'Blacksmith: "If you’re heading deep into the ruins, forge your gear properly first!"'),
      priest: tr('しんかん「ししょうさまが ねごとで『それは うつしだ』と……。なんのことでしょう。」', 'Priest: "Your Master murmured in his sleep, \'That is a copy...\' What could he mean?"'),
      clerk: tr('うけつけ「きりの谷のやかたの けん、お見事でした！ うばわれた本は 持ち主に 返しています。」', 'Receptionist: "Splendid work at Misty Valley Manor! We’re returning the stolen books to their owners."'),
      banker: tr('ぎんこう員「大コレクター グリーフ。むかしは うちの 一ばんのお客さまでした。」', 'Banker: "Grand Collector Grief... Long ago, he used to be our top client."'),
    }[npc];
  }
  if (seen('cult1win')) {
    return {
      shop: tr('てんしゅ「黒マントの連中が、本をぜんぶ売れって しつこいんだ。ことわったがな。」', 'Shopkeeper: "Those black-cloaked creeps kept pestering me to sell all my books. Told ’em to beat it."'),
      smith: tr('おやかた「コレクター団だと？ 人のわざを よこどりするやつに、うってやる けんはねえ。」', 'Blacksmith: "The Collectors? I won’t forge a single blade for thieves who steal others’ skills."'),
      priest: tr('しんかん「わざを うばわれた本は、しずまりかえっています。なんと ひどいことを……。」', 'Priest: "Books stripped of their skills lie completely silent. How cruel..."'),
      clerk: tr('うけつけ「コレクター団に 本を うばわれたという そうだんが ふえているんです。」', 'Receptionist: "More and more hunters are reporting books stolen by the Collectors."'),
      banker: tr('ぎんこう員「本を あずかってほしいという 人が きゅうに ふえました。へんな話です。」', 'Banker: "Folks keep asking to store books in our vault lately. Strange times."'),
    }[npc];
  }
  return '';
}

/** 索引に写した本の数と、本の総数 */
export function codexCount(d: SaveData): { n: number; all: number } {
  return { n: d.codex.length, all: BOOKS.length };
}
