import { allocate } from '@/lib/money';
import type { Bet, Outcome, SettleParty } from '@/lib/types';

/** 選択肢ごとの集計（ライブオッズ含む）。 */
export type PariOutcomeStat = {
  outcomeId: string;
  name: string;
  total: number;
  count: number;
  /** この目が当たった場合の払戻倍率（賭け金1あたり、自分の元金込み）。賭けが無ければ null。 */
  odds: number | null;
  isWinner: boolean;
};

/** 賭けた人ごとの結果。 */
export type PariRow = {
  bettor: string;
  bet: number;
  payout: number;
  net: number;
};

export type PariResult = {
  pool: number;
  rake: number;
  distributable: number;
  outcomes: PariOutcomeStat[];
  rows: PariRow[];
  settled: boolean;
  /** 当たり該当者ゼロで全額返還になったか。 */
  refunded: boolean;
  parties: SettleParty[];
};

/**
 * 山分け（パリミュチュエル）方式の計算。
 * 賭け金を全部集め、テラ銭を引いた残りを当たった人で賭け金比に応じて山分けする。
 */
export function computeParimutuel(
  outcomes: Outcome[],
  bets: Bet[],
  rakePercent: number,
  winningOutcomeId: string | null,
): PariResult {
  const pool = bets.reduce((a, b) => a + b.amount, 0);
  const rakeRate = Math.max(0, Math.min(100, rakePercent)) / 100;

  // 選択肢ごとの集計とライブオッズ（テラ銭控除後の配当原資で計算）。
  const distributableLive = Math.round(pool * (1 - rakeRate));
  const outcomeStats: PariOutcomeStat[] = outcomes.map((o) => {
    const onThis = bets.filter((b) => b.outcomeId === o.id);
    const total = onThis.reduce((a, b) => a + b.amount, 0);
    return {
      outcomeId: o.id,
      name: o.name,
      total,
      count: onThis.length,
      odds: total > 0 ? distributableLive / total : null,
      isWinner: o.id === winningOutcomeId,
    };
  });

  // 賭けた人ごとの元金。
  const bettors = uniqueBettors(bets);
  const betByBettor = new Map<string, number>();
  for (const b of bets) betByBettor.set(b.bettor, (betByBettor.get(b.bettor) ?? 0) + b.amount);

  if (!winningOutcomeId) {
    // 未確定：元金のみ表示。
    const rows: PariRow[] = bettors.map((name) => ({
      bettor: name,
      bet: betByBettor.get(name) ?? 0,
      payout: 0,
      net: 0,
    }));
    return {
      pool,
      rake: Math.round(pool * rakeRate),
      distributable: distributableLive,
      outcomes: outcomeStats,
      rows,
      settled: false,
      refunded: false,
      parties: [],
    };
  }

  const winningBets = bets.filter((b) => b.outcomeId === winningOutcomeId);
  const winTotal = winningBets.reduce((a, b) => a + b.amount, 0);

  // 当たり該当者ゼロ → 全額返還（テラ銭も取らない）。
  if (winTotal === 0) {
    const rows: PariRow[] = bettors.map((name) => {
      const bet = betByBettor.get(name) ?? 0;
      return { bettor: name, bet, payout: bet, net: 0 };
    });
    return {
      pool,
      rake: 0,
      distributable: pool,
      outcomes: outcomeStats,
      rows,
      settled: true,
      refunded: true,
      parties: [], // 収支ゼロなので送金なし
    };
  }

  const rake = Math.round(pool * rakeRate);
  const distributable = pool - rake;

  // 配当原資を当たり賭け（件単位）に按分して端数を出さない。
  const alloc = allocate(distributable, winningBets.map((b) => b.amount));
  const payoutByBettor = new Map<string, number>();
  winningBets.forEach((b, idx) => {
    payoutByBettor.set(b.bettor, (payoutByBettor.get(b.bettor) ?? 0) + alloc[idx]);
  });

  const rows: PariRow[] = bettors.map((name) => {
    const bet = betByBettor.get(name) ?? 0;
    const payout = payoutByBettor.get(name) ?? 0;
    return { bettor: name, bet, payout, net: payout - bet };
  });

  const parties: SettleParty[] = rows.map((r) => ({ id: r.bettor, name: r.bettor, net: r.net }));
  if (rake > 0) parties.push({ id: '__house__', name: 'テラ銭（胴元）', net: rake });

  return {
    pool,
    rake,
    distributable,
    outcomes: outcomeStats,
    rows,
    settled: true,
    refunded: false,
    parties,
  };
}

function uniqueBettors(bets: Bet[]): string[] {
  const seen: string[] = [];
  for (const b of bets) if (!seen.includes(b.bettor)) seen.push(b.bettor);
  return seen;
}
