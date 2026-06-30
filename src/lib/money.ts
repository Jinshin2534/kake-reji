/** 3桁区切りを付けて整数表示にする（Hermes の Intl 制限に依存しない）。 */
function group(n: number): string {
  return Math.abs(Math.round(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 金額表示。例: 1200 → "1,200円" / -800 → "-800円" */
export function formatMoney(n: number, unit = '円'): string {
  const sign = Math.round(n) < 0 ? '-' : '';
  return `${sign}${group(n)}${unit}`;
}

/** 符号付きの金額表示。プラスには + を付ける。例: 1200 → "+1,200円" */
export function formatSigned(n: number, unit = '円'): string {
  const r = Math.round(n);
  if (r === 0) return `±0${unit}`;
  return `${r > 0 ? '+' : '-'}${group(r)}${unit}`;
}

/** 倍率表示。例: 2.5 → "2.50倍" / null → "—" */
export function formatOdds(odds: number | null): string {
  if (odds == null || !isFinite(odds)) return '—';
  return `${odds.toFixed(2)}倍`;
}

/**
 * 整数 total を weights の比率で按分し、合計がぴったり total になるよう配分する
 * （最大剰余法）。賭けの払い戻しで端数を出さないために使う。
 */
export function allocate(total: number, weights: number[]): number[] {
  const t = Math.round(total);
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0 || weights.length === 0) return weights.map(() => 0);

  const raw = weights.map((w) => (t * w) / sum);
  const out = raw.map((r) => Math.floor(r));
  let remainder = t - out.reduce((a, b) => a + b, 0);

  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac);

  for (let k = 0; remainder > 0 && k < order.length; k++, remainder--) {
    out[order[k].i] += 1;
  }
  return out;
}

/** 数値パース。空や不正は fallback を返す。負数は許可しない（賭け金用）。 */
export function parseAmount(text: string, fallback = 0): number {
  const cleaned = text.replace(/[^\d.]/g, '');
  if (cleaned === '') return fallback;
  const n = Number(cleaned);
  if (!isFinite(n) || n < 0) return fallback;
  return n;
}

/** 数値パース。負数も許可（点数用）。全角マイナスにも対応。 */
export function parseSignedInt(text: string, fallback = 0): number {
  const cleaned = text.replace(/[ー―−]/g, '-').replace(/[^\d-]/g, '');
  if (cleaned === '' || cleaned === '-') return fallback;
  const n = parseInt(cleaned, 10);
  if (!isFinite(n)) return fallback;
  return n;
}
