import { computeFixedOdds } from '@/lib/fixed-odds';
import { computeParimutuel } from '@/lib/parimutuel';
import { computeScore } from '@/lib/score';
import type { Session } from '@/lib/types';

const HOUSE_ID = '__house__';

/** 成績の集計期間。 */
export type Period = 'all' | '7d' | '30d' | '365d';

export const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: 'all', label: '全期間' },
  { value: '7d', label: '1週間' },
  { value: '30d', label: '1ヶ月' },
  { value: '365d', label: '1年' },
];

/** 期間でセッションを絞り込む（createdAt 基準、now は呼び出し側から渡す）。 */
export function filterByPeriod(sessions: Session[], period: Period, now: number): Session[] {
  if (period === 'all') return sessions;
  const days = period === '7d' ? 7 : period === '30d' ? 30 : 365;
  const cutoff = now - days * 86400000;
  return sessions.filter((s) => s.createdAt >= cutoff);
}

/** 1セッション・1人の結果。 */
export type ResultRow = {
  name: string;
  net: number;
  /** 麻雀のみ：順位（1〜）。 */
  rank?: number;
  /** 麻雀のみ：その対局の人数。 */
  playerCount?: number;
};

/** セッションが「結果確定済み（集計対象）」かどうか。 */
export function isResolved(s: Session): boolean {
  if (s.mode === 'parimutuel' || s.mode === 'fixed') return s.winningOutcomeId != null;
  // 点数精算：誰かに収支がついていれば対象。
  return computeScore(s.scoreKind, s.players, s.mahjong, s.points).parties.some((p) => p.net !== 0);
}

/** セッションの確定結果を、人ベースの行に変換（胴元・名無しは除外）。 */
export function sessionRows(s: Session): ResultRow[] {
  if (!isResolved(s)) return [];

  if (s.mode === 'parimutuel') {
    return computeParimutuel(s.outcomes, s.bets, s.rakePercent, s.winningOutcomeId).parties
      .filter((p) => p.id !== HOUSE_ID && p.name.trim() !== '')
      .map((p) => ({ name: p.name, net: p.net }));
  }
  if (s.mode === 'fixed') {
    return computeFixedOdds(s.outcomes, s.bets, s.winningOutcomeId).parties
      .filter((p) => p.id !== HOUSE_ID && p.name.trim() !== '')
      .map((p) => ({ name: p.name, net: p.net }));
  }
  // score
  const r = computeScore(s.scoreKind, s.players, s.mahjong, s.points);
  const playerCount = s.players.length;
  return r.rows
    .filter((row) => row.name.trim() !== '')
    .map((row) => ({ name: row.name, net: row.money, rank: row.rank, playerCount }));
}

/** 1人ぶんの累積成績。 */
export type PersonStat = {
  name: string;
  net: number;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  best: number;
  worst: number;
  // 麻雀
  mahjongGames: number;
  rankCounts: number[]; // [1着, 2着, 3着, 4着]
  rankSum: number;
  topCount: number;
  lastCount: number;
};

function emptyPerson(name: string): PersonStat {
  return {
    name,
    net: 0,
    games: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    best: -Infinity,
    worst: Infinity,
    mahjongGames: 0,
    rankCounts: [0, 0, 0, 0],
    rankSum: 0,
    topCount: 0,
    lastCount: 0,
  };
}

/** 全セッションを横断して、人ごとの成績を集計（収支の多い順）。 */
export function aggregatePeople(sessions: Session[]): PersonStat[] {
  const map = new Map<string, PersonStat>();
  for (const s of sessions) {
    for (const row of sessionRows(s)) {
      const p = map.get(row.name) ?? emptyPerson(row.name);
      p.net += row.net;
      p.games += 1;
      if (row.net > 0) p.wins += 1;
      else if (row.net < 0) p.losses += 1;
      else p.draws += 1;
      p.best = Math.max(p.best, row.net);
      p.worst = Math.min(p.worst, row.net);
      if (row.rank != null) {
        p.mahjongGames += 1;
        p.rankSum += row.rank;
        if (row.rank >= 1 && row.rank <= 4) p.rankCounts[row.rank - 1] += 1;
        if (row.rank === 1) p.topCount += 1;
        if (row.playerCount != null && row.rank === row.playerCount) p.lastCount += 1;
      }
      map.set(row.name, p);
    }
  }
  return [...map.values()]
    .map((p) => ({
      ...p,
      best: p.best === -Infinity ? 0 : p.best,
      worst: p.worst === Infinity ? 0 : p.worst,
    }))
    .sort((a, b) => b.net - a.net);
}

/** 1人の時系列（収支の推移）。古い順。 */
export type TimelinePoint = {
  date: number;
  title: string;
  mode: Session['mode'];
  net: number;
  cum: number;
};

export function personTimeline(sessions: Session[], name: string): TimelinePoint[] {
  const items: Omit<TimelinePoint, 'cum'>[] = [];
  for (const s of sessions) {
    const row = sessionRows(s).find((r) => r.name === name);
    if (row) items.push({ date: s.createdAt, title: s.title, mode: s.mode, net: row.net });
  }
  items.sort((a, b) => a.date - b.date);
  let cum = 0;
  return items.map((it) => {
    cum += it.net;
    return { ...it, cum };
  });
}

/** 全体サマリー。 */
export type OverallStat = {
  resolvedCount: number;
  totalMoved: number;
  peopleCount: number;
  byMode: Record<Session['mode'], number>;
};

export function overallStat(sessions: Session[]): OverallStat {
  const byMode = { parimutuel: 0, fixed: 0, score: 0 } as Record<Session['mode'], number>;
  let resolvedCount = 0;
  let totalMoved = 0;
  const names = new Set<string>();
  for (const s of sessions) {
    const rows = sessionRows(s);
    if (rows.length === 0 && !isResolved(s)) continue;
    if (!isResolved(s)) continue;
    resolvedCount += 1;
    byMode[s.mode] += 1;
    for (const r of rows) {
      names.add(r.name);
      if (r.net > 0) totalMoved += r.net;
    }
  }
  return { resolvedCount, totalMoved, peopleCount: names.size, byMode };
}
