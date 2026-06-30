import type { Bet, Outcome, SettleParty } from '@/lib/types';

export const HOUSE_ID = '__house__';
export const HOUSE_NAME = '胴元（ハウス）';

/** 選択肢ごとの集計と「その目が当たったときの胴元収支」。 */
export type FixedOutcomeStat = {
  outcomeId: string;
  name: string;
  odds: number;
  total: number;
  count: number;
  /** この目が当たった場合に胴元が支払う総額。 */
  payoutIfWin: number;
  /** この目が当たった場合の胴元収支（プール − 支払い）。 */
  houseIfWin: number;
  isWinner: boolean;
};

export type FixedRow = {
  bettor: string;
  bet: number;
  payout: number;
  net: number;
};

export type FixedResult = {
  pool: number;
  outcomes: FixedOutcomeStat[];
  rows: FixedRow[];
  settled: boolean;
  /** 確定後の胴元の最終収支。 */
  houseNet: number;
  parties: SettleParty[];
};

/**
 * 固定オッズ（ブックメーカー）方式の計算。
 * 胴元が決めた倍率で、当たり→賭け金×倍率を胴元が支払い、外れ→賭け金は胴元の総取り。
 */
export function computeFixedOdds(
  outcomes: Outcome[],
  bets: Bet[],
  winningOutcomeId: string | null,
): FixedResult {
  const pool = bets.reduce((a, b) => a + b.amount, 0);
  const oddsById = new Map(outcomes.map((o) => [o.id, o.odds ?? 1]));

  const outcomeStats: FixedOutcomeStat[] = outcomes.map((o) => {
    const onThis = bets.filter((b) => b.outcomeId === o.id);
    const total = onThis.reduce((a, b) => a + b.amount, 0);
    const payoutIfWin = onThis.reduce((a, b) => a + Math.round(b.amount * (o.odds ?? 1)), 0);
    return {
      outcomeId: o.id,
      name: o.name,
      odds: o.odds ?? 1,
      total,
      count: onThis.length,
      payoutIfWin,
      houseIfWin: pool - payoutIfWin,
      isWinner: o.id === winningOutcomeId,
    };
  });

  // 賭けた人ごとに集計。
  const bettors = uniqueBettors(bets);
  const betByBettor = new Map<string, number>();
  const payoutByBettor = new Map<string, number>();
  for (const b of bets) {
    betByBettor.set(b.bettor, (betByBettor.get(b.bettor) ?? 0) + b.amount);
    if (winningOutcomeId && b.outcomeId === winningOutcomeId) {
      const ret = Math.round(b.amount * (oddsById.get(b.outcomeId) ?? 1));
      payoutByBettor.set(b.bettor, (payoutByBettor.get(b.bettor) ?? 0) + ret);
    }
  }

  const rows: FixedRow[] = bettors.map((name) => {
    const bet = betByBettor.get(name) ?? 0;
    const payout = winningOutcomeId ? payoutByBettor.get(name) ?? 0 : 0;
    return { bettor: name, bet, payout, net: winningOutcomeId ? payout - bet : 0 };
  });

  if (!winningOutcomeId) {
    return { pool, outcomes: outcomeStats, rows, settled: false, houseNet: 0, parties: [] };
  }

  const houseNet = -rows.reduce((a, r) => a + r.net, 0);
  const parties: SettleParty[] = rows.map((r) => ({ id: r.bettor, name: r.bettor, net: r.net }));
  parties.push({ id: HOUSE_ID, name: HOUSE_NAME, net: houseNet });

  return { pool, outcomes: outcomeStats, rows, settled: true, houseNet, parties };
}

function uniqueBettors(bets: Bet[]): string[] {
  const seen: string[] = [];
  for (const b of bets) if (!seen.includes(b.bettor)) seen.push(b.bettor);
  return seen;
}
