import { isEn } from './i18n';

/**
 * 文章を文の終わり（。！？）で改行する（「、」では改行しない）。
 * 全体はできるだけ 3 行以内に収める。
 */
export const MAX_LINES = 3;

/** 文字列の幅（全角 1、半角 0.5） */
export function emWidth(s: string): number {
  let w = 0;
  for (const c of s) w += c.charCodeAt(0) < 0x100 ? 0.5 : 1;
  return w;
}

/** 文の終わりのうしろだけで区切る（閉じかっこと空白は前につける。「、」では区切らない） */
function phrases(text: string): string[] {
  if (isEn()) {
    const out: string[] = [];
    let start = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '.' || ch === '!' || ch === '?') {
        if (ch === '.' && (text[i + 1] === '.' || text[i - 1] === '.')) continue;
        let end = i + 1;
        while (end < text.length && /["”’')\]」』）】]/.test(text[end])) end++;
        if (end < text.length && /\s/.test(text[end])) {
          while (end < text.length && /\s/.test(text[end])) end++;
          out.push(text.slice(start, end));
          start = end;
          i = end - 1;
        }
      }
    }
    if (start < text.length) out.push(text.slice(start));
    return out.length ? out : [text];
  }
  return text.match(/[^。！？]*[。！？]+[」』）】]*\s*|[^。！？]+$/g) ?? [text];
}

/** em：1行に入る全角の文字数 */
export function breakLines(text: string, em: number): string[] {
  const ph = phrases(text);
  const n = ph.length;
  // best[i]：i 番目の文から後ろの、行数ごとのいちばん良い分け方
  type Plan = { cost: number; lines: string[] };
  const best: Plan[][] = Array.from({ length: n + 1 }, () => []);
  best[n][0] = { cost: 0, lines: [] };
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i + 1; j <= n; j++) {
      const part = ph.slice(i, j);
      const line = part.join('').trimEnd();
      const w = emWidth(line);
      // 文の終わりごとに改行する（ただし 3 行以内を優先するため、短い文はまとめられる）
      const cost = Math.max(0, w - em) * 1000 + Math.max(0, part.length - 1) * 10;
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

/** ブラウザ任せで折り返す文章の前処理（通常の禁則処理に任せる） */
export function glue(s: string): string {
  return s;
}

/** 画面に出す文章の改行を <br> にする（町の人のひとことなど。em は 1行に入る全角の文字数） */
export function brLines(text: string, em = 36): string {
  return breakLines(text, em).join('<br>');
}
