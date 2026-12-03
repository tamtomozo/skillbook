import { tr } from './i18n';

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
    get title() { return tr('あるく・まわりを見る', 'Move & Look Around'); },
    get lead() { return tr('『わすれられた書庫』へ ついた！ まずは 動きかたを おぼえよう。', 'You arrived at the Forgotten Archive! First, learn how to move.'); },
    get rows() {
      return [
        { keys: tr('WASD / 矢印', 'WASD / Arrows'), desc: tr('あるく', 'Move') },
        { keys: tr('Shift ＋ あるく', 'Shift + Move'), desc: tr('向きを変えずに あるく', 'Strafe without turning') },
        { keys: 'Esc', desc: tr('いつでも「あそび方」を開く', 'Open How to Play anytime') },
      ];
    },
    get note() {
      return tr(
        '右上の「地図」に 歩いた所が うつるよ（黄色い点は 宝箱）。左上の 📖 が つぎの もくてき。',
        'The minimap in the top-right shows explored areas (yellow dots are chests). 📖 in the top-left shows your next goal.',
      );
    },
  },
  enemy: {
    id: 'enemy',
    icon: '⚔️',
    get title() { return tr('まものとの たたかい方', 'Fighting Monsters'); },
    get lead() { return tr('まものが 近くにいる！ こうげきと かいふくの やりかただ。', 'A monster is nearby! Here is how to attack and heal.'); },
    get rows() {
      return [
        { keys: 'Space / J', desc: tr('こうげき（おしっぱなしで れんぞく）', 'Attack (hold for combo)') },
        { keys: tr('Shift ＋ あるく', 'Shift + Move'), desc: tr('まもののほうを 向いたまま 下がる', 'Back away while facing the monster') },
        { keys: tr('Q / 下の 🧪', 'Q / 🧪 Icon'), desc: tr('かいふく薬で HPを 50 かいふく', 'Use a Potion to restore 50 HP') },
        { keys: 'X', desc: tr('すわって 少しずつ かいふく（動くと立つ）', 'Sit to slowly heal HP (move to stand)') },
      ];
    },
    get note() {
      return tr(
        'まものが「赤く点めつ」したら こうげきの あいず。横へ 動いて よけよう！',
        'When a monster flashes red, it is about to strike. Sidestep to dodge!',
      );
    },
  },
  chest: {
    id: 'chest',
    icon: '🧰',
    get title() { return tr('たから箱を 開ける', 'Opening Treasure Chests'); },
    get lead() { return tr('たから箱が 見つかった！ そばに 近づいて 調べよう。', 'You found a treasure chest! Walk up and inspect it.'); },
    get rows() {
      return [
        { keys: 'E / Enter', desc: tr('たから箱を 開ける（カギ付きも 開く）', 'Open chest (even locked ones)') },
      ];
    },
    get note() {
      return tr(
        'おくに しまわれた「古い宝箱」を 開けると、白紙の本が 目ざめるよ！',
        'Open the Old Chest deep inside to awaken the Blank Grimoire!',
      );
    },
  },
  vein: {
    id: 'vein',
    icon: '⛏️',
    get title() { return tr('こうせき（光る岩）を ほる', 'Mining Ore Veins'); },
    get lead() { return tr('かべぎわに 光る岩（こうみゃく）が ある！ こうせきを ほりだせるよ。', 'There is a glowing ore vein by the wall! You can mine ore from it.'); },
    get rows() {
      return [
        { keys: 'E / Enter', desc: tr('3回 たたいて こうせきを ほる', 'Strike 3 times to mine ore') },
      ];
    },
    get note() {
      return tr(
        'ほった こうせきは、町の ぶき・ぼうぐ屋で そうびを きたえるのに つかうよ。',
        'Use mined ore at the Smithy in town to forge and upgrade your gear.',
      );
    },
  },
  skill: {
    id: 'skill',
    icon: '✨',
    get title() { return tr('おぼえた わざを つかう', 'Using Learned Skills'); },
    get lead() { return tr('『けんの書・初級』を うつし、わざ「つよい一げき」を おぼえた！', 'You transcribed Tome of the Sword: Novice and learned Power Slash!'); },
    get rows() {
      return [
        { keys: tr('1 / 下のアイコン', '1 / Hotbar Icon'), desc: tr('「つよい一げき」を つかう（MPを つかう）', 'Use Power Slash (costs MP)') },
        { keys: 'Space / J', desc: tr('ふつうの こうげき（MPは つかわない）', 'Normal attack (costs no MP)') },
        { keys: tr('R / 下の 💧', 'R / 💧 Icon'), desc: tr('エーテルで MPを 50 かいふく', 'Use an Ether to restore 50 MP') },
      ];
    },
    get note() {
      return tr(
        'MPは 少しずつ じどうでも かいふくするよ。まものが 赤く点めつしたら よけて わざを 当てよう！',
        'MP also regenerates slowly on its own. Dodge when monsters flash red, then hit them with your skill!',
      );
    },
  },
};
