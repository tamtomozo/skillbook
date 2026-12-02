/**
 * 最初の洞窟（わすれられた書庫）での、場面ごとの操作チュートリアル定義。
 * 各場面でゲームを一時停止して表示する。
 */
export type TutorialId = 'move' | 'enemy' | 'chest' | 'vein' | 'skill';

export interface TutorialKeyRow {
  keys: string;
  desc: string;
}

export interface TutorialDef {
  id: TutorialId;
  icon: string;
  title: string;
  lead: string;
  rows: TutorialKeyRow[];
  note?: string;
}

export const TUTORIAL_IDS: TutorialId[] = ['move', 'enemy', 'chest', 'vein', 'skill'];

export const TUTORIALS: Record<TutorialId, TutorialDef> = {
  move: {
    id: 'move',
    icon: '🧭',
    title: 'あるく・まわりを見る',
    lead: '『わすれられた書庫』へ ついた！ まずは 動きかたを おぼえよう。',
    rows: [
      { keys: 'WASD / 矢印', desc: 'あるく' },
      { keys: 'Shift ＋ あるく', desc: '向きを変えずに あるく' },
      { keys: 'Esc', desc: 'いつでも「あそび方」を開く' },
    ],
    note: '右上の「地図」に 歩いた所が うつるよ（黄色い点は 宝箱）。左上の 📖 が つぎの もくてき。',
  },
  enemy: {
    id: 'enemy',
    icon: '⚔️',
    title: 'まものとの たたかい方',
    lead: 'まものが 近くにいる！ こうげきと かいふくの やりかただ。',
    rows: [
      { keys: 'Space / J', desc: 'こうげき（おしっぱなしで れんぞく）' },
      { keys: 'Shift ＋ あるく', desc: 'まもののほうを 向いたまま 下がる' },
      { keys: 'Q / 下の 🧪', desc: 'かいふく薬で HPを 50 かいふく' },
      { keys: 'X', desc: 'すわって 少しずつ かいふく（動くと立つ）' },
    ],
    note: 'まものが「赤く点めつ」したら こうげきの あいず。横へ 動いて よけよう！',
  },
  chest: {
    id: 'chest',
    icon: '🧰',
    title: 'たから箱を 開ける',
    lead: 'たから箱が 見つかった！ そばに 近づいて 調べよう。',
    rows: [
      { keys: 'E / Enter', desc: 'たから箱を 開ける（カギ付きも 開く）' },
    ],
    note: 'おくに しまわれた「古い宝箱」を 開けると、白紙の本が 目ざめるよ！',
  },
  vein: {
    id: 'vein',
    icon: '⛏️',
    title: 'こうせき（光る岩）を ほる',
    lead: 'かべぎわに 光る岩（こうみゃく）が ある！ こうせきを ほりだせるよ。',
    rows: [
      { keys: 'E / Enter', desc: '3回 たたいて こうせきを ほる' },
    ],
    note: 'ほった こうせきは、町の ぶき・ぼうぐ屋で そうびを きたえるのに つかうよ。',
  },
  skill: {
    id: 'skill',
    icon: '✨',
    title: 'おぼえた わざを つかう',
    lead: '『けんの書・初級』を うつし、わざ「つよい一げき」を おぼえた！',
    rows: [
      { keys: '1 / 下のアイコン', desc: '「つよい一げき」を つかう（MPを つかう）' },
      { keys: 'Space / J', desc: 'ふつうの こうげき（MPは つかわない）' },
      { keys: 'R / 下の 💧', desc: 'エーテルで MPを 50 かいふく' },
    ],
    note: 'MPは 少しずつ じどうでも かいふくするよ。まものが 赤く点めつしたら よけて わざを 当てよう！',
  },
};
