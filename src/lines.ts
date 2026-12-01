/**
 * 文章を句読点（。、！？）のところだけで改行する。
 * 文の終わりではなるべく改行し、長い文は読点でも改行する。全体はできるだけ 3 行以内に収める。
 */
export const MAX_LINES = 3;
/** これより長い行は、読点で分けたほうが読みやすい（全角の文字数） */
const EASY_EM = 26;

/** 文字列の幅（全角 1、半角 0.5） */
export function emWidth(s: string): number {
  let w = 0;
  for (const c of s) w += c.charCodeAt(0) < 0x100 ? 0.5 : 1;
  return w;
}

/** 句読点のうしろで区切る（閉じかっこと空白は前につける） */
function phrases(text: string): string[] {
  return text.match(/[^。、！？]*[。、！？]+[」』）】]*\s*|[^。、！？]+$/g) ?? [text];
}

/** em：1行に入る全角の文字数 */
export function breakLines(text: string, em: number): string[] {
  const ph = phrases(text);
  const n = ph.length;
  // best[i]：i 番目の句から後ろの、行数ごとのいちばん良い分け方
  type Plan = { cost: number; lines: string[] };
  const best: Plan[][] = Array.from({ length: n + 1 }, () => []);
  best[n][0] = { cost: 0, lines: [] };
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i + 1; j <= n; j++) {
      const part = ph.slice(i, j);
      const line = part.join('').trimEnd();
      const w = emWidth(line);
      let cost = Math.max(0, w - em) * 1000 + Math.max(0, w - EASY_EM);
      // 行の途中に文の終わりがある
      for (const p of part.slice(0, -1)) if (!p.includes('、')) cost += 10;
      // 読点での改行。短い行だけが浮くのは避ける
      if (j < n && part[part.length - 1].includes('、')) cost += 4 + (w < 6 ? 6 : 0);
      best[j].forEach((rest, k) => {
        const c = cost + rest.cost;
        if (!best[i][k + 1] || c < best[i][k + 1].cost) best[i][k + 1] = { cost: c, lines: [line, ...rest.lines] };
      });
    }
  }
  let pick: Plan | null = null;
  best[0].forEach((p, k) => {
    const c = p.cost + Math.max(0, k - MAX_LINES) * 200;
    if (!pick || c < pick.cost) pick = { cost: c, lines: p.lines };
  });
  return (pick as Plan | null)?.lines ?? [text];
}

/** 句読点のうしろでない空白と、かぎかっこの前では折れないようにする（ブラウザ任せで折り返す文章に使う） */
export function glue(s: string): string {
  return s.replace(/(^|[^。、！？\s]) (?=\S|$)/g, '$1\u00a0').replace(/([^。、！？\s])(?=[「『])/g, '$1\u2060');
}

/** 画面に出す文章の改行を <br> にする（町の人のひとことなど。em は 1行に入る全角の文字数） */
export function brLines(text: string, em = 36): string {
  return breakLines(text, em).join('<br>');
}
