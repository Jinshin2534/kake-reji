import type {
  MahjongConfig,
  Player,
  PointsConfig,
  ScoreKind,
  SettleParty,
} from '@/lib/types';

export type ScoreRow = {
  id: string;
  name: string;
  /** 入力値（points=点数 / mahjong=最終持ち点）。 */
  value: number;
  /** 麻雀のみ：順位（1〜）。 */
  rank?: number;
  /** 麻雀のみ：ウマ・オカ込みの点棒スコア（千点単位）。 */
  score?: number;
  money: number;
};

export type ScoreResult = {
  rows: ScoreRow[];
  parties: SettleParty[];
  warnings: string[];
  /** 入力値の合計。 */
  sumValue: number;
};

/** 既定のウマプリセット（4人麻雀、千点単位）。 */
export const UMA_PRESETS: { label: string; uma: number[] }[] = [
  { label: 'ウマなし', uma: [0, 0, 0, 0] },
  { label: '5-10', uma: [10, 5, -5, -10] },
  { label: '10-20', uma: [20, 10, -10, -20] },
  { label: '10-30 (ワンスリー)', uma: [30, 10, -10, -30] },
];

/** 三人麻雀のウマプリセット（2着は±0、千点単位）。 */
export const UMA_PRESETS_SANMA: { label: string; uma: number[] }[] = [
  { label: 'ウマなし', uma: [0, 0, 0] },
  { label: '±20', uma: [20, 0, -20] },
  { label: '±30', uma: [30, 0, -30] },
  { label: '±40', uma: [40, 0, -40] },
];

/** 配列を指定長に合わせる（足りなければ 0 埋め、余れば切り詰め）。 */
function fitUma(uma: number[], n: number): number[] {
  const out = uma.slice(0, n);
  while (out.length < n) out.push(0);
  return out;
}

/** 合計が target になるよう端数を先頭行へ寄せる（ゼロサム時の丸め吸収）。 */
function balance(money: number[], target: number): number[] {
  if (money.length === 0) return money;
  const sum = money.reduce((a, b) => a + b, 0);
  const out = money.slice();
  out[0] += target - sum;
  return out;
}

/** 汎用ポイント精算。 */
function computePoints(players: Player[], cfg: PointsConfig): ScoreResult {
  const sumValue = players.reduce((a, p) => a + p.value, 0);
  let money = players.map((p) => Math.round(p.value * cfg.yenPerPoint));

  const warnings: string[] = [];
  if (sumValue === 0) {
    // 端数の丸めズレだけ先頭で吸収して送金をきれいにする。
    money = balance(money, 0);
  } else {
    warnings.push(
      `点数の合計が ${sumValue}（0 ではありません）。プラスとマイナスが釣り合っているか確認してください。`,
    );
  }

  const rows: ScoreRow[] = players.map((p, i) => ({
    id: p.id,
    name: p.name,
    value: p.value,
    money: money[i],
  }));
  const parties: SettleParty[] = rows.map((r) => ({ id: r.id, name: r.name, net: r.money }));
  return { rows, parties, warnings, sumValue };
}

/** 麻雀精算（順位ウマ + オカ）。 */
function computeMahjong(players: Player[], cfg: MahjongConfig): ScoreResult {
  const n = players.length;
  const sumValue = players.reduce((a, p) => a + p.value, 0);
  const warnings: string[] = [];

  // 順位付け（持ち点降順、同点は入力順＝起家に近い順を上位とする）。
  const order = players
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (b.p.value !== a.p.value ? b.p.value - a.p.value : a.i - b.i));
  const rankByIndex = new Map<number, number>();
  order.forEach((o, rank) => rankByIndex.set(o.i, rank));

  const uma = fitUma(cfg.uma, n);
  // オカ：(返し点 − 配給原点) × 人数 を 1 位へ（千点単位）。
  const oka = ((cfg.returnPoints - cfg.startPoints) * n) / 1000;

  const score = players.map((p, i) => {
    const rank = rankByIndex.get(i)!;
    const raw = (p.value - cfg.returnPoints) / 1000;
    return raw + uma[rank] + (rank === 0 ? oka : 0);
  });

  const scoreSum = score.reduce((a, b) => a + b, 0);
  let money = score.map((s) => Math.round(s * cfg.yenPer1000));
  // 点棒スコアがゼロサムなら丸めズレを吸収。
  if (Math.abs(scoreSum) < 1e-6) {
    money = balance(money, 0);
  } else {
    warnings.push('ウマの合計が 0 ではないため、収支が釣り合いません。ウマ設定を確認してください。');
  }

  if (sumValue !== cfg.startPoints * n) {
    warnings.push(
      `持ち点の合計 ${sumValue} が配給原点合計 ${cfg.startPoints * n} と一致しません（入力ミスの可能性）。`,
    );
  }

  const rows: ScoreRow[] = players.map((p, i) => ({
    id: p.id,
    name: p.name,
    value: p.value,
    rank: rankByIndex.get(i)! + 1,
    score: score[i],
    money: money[i],
  }));
  const parties: SettleParty[] = rows.map((r) => ({ id: r.id, name: r.name, net: r.money }));
  return { rows, parties, warnings, sumValue };
}

/** 点数精算のエントリポイント。 */
export function computeScore(
  kind: ScoreKind,
  players: Player[],
  mahjong: MahjongConfig,
  points: PointsConfig,
): ScoreResult {
  return kind === 'mahjong' ? computeMahjong(players, mahjong) : computePoints(players, points);
}
