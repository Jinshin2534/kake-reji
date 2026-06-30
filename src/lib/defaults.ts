import { nid } from '@/lib/id';
import type {
  MahjongConfig,
  Mode,
  Outcome,
  Player,
  PointsConfig,
  ScoreKind,
  Session,
} from '@/lib/types';

/** 各モードの表示メタ情報。color は theme のキー、icon は Ionicons 名。 */
export const MODE_META: Record<
  Mode,
  { label: string; sub: string; desc: string; color: 'parimutuel' | 'fixed' | 'score'; icon: string }
> = {
  parimutuel: {
    label: '山分け',
    sub: 'パリミュチュエル',
    desc: '賭け金を全部集めて、当たった人で山分け。オッズは自動計算され、胴元は損しません。',
    color: 'parimutuel',
    icon: 'pie-chart',
  },
  fixed: {
    label: '固定オッズ',
    sub: 'ブックメーカー',
    desc: '胴元が倍率を決めて、当たったら賭け金×倍率を支払い。胴元の収支も自動で出ます。',
    color: 'fixed',
    icon: 'trending-up',
  },
  score: {
    label: '点数精算',
    sub: '麻雀・ポーカー',
    desc: '点数やチップを金額に換算し、誰が誰にいくら払うかを最小回数で精算します。',
    color: 'score',
    icon: 'grid',
  },
};

export const DEFAULT_MAHJONG: MahjongConfig = {
  startPoints: 25000,
  returnPoints: 30000,
  uma: [20, 10, -10, -20],
  yenPer1000: 50,
};

/** 三人麻雀の既定設定（配給原点35000・返し点40000）。 */
export const DEFAULT_MAHJONG_SANMA: MahjongConfig = {
  startPoints: 35000,
  returnPoints: 40000,
  uma: [20, 0, -20],
  yenPer1000: 50,
};

export type MahjongVariant = 'yonma' | 'sanma';

/** 麻雀の人数バリアントを切り替えて参加者と設定を整える。 */
export function applyMahjongVariant(players: Player[], variant: MahjongVariant) {
  const def = variant === 'sanma' ? DEFAULT_MAHJONG_SANMA : DEFAULT_MAHJONG;
  const count = variant === 'sanma' ? 3 : 4;
  const next = players.slice(0, count).map((p) => ({ ...p, value: def.startPoints }));
  while (next.length < count) next.push(makePlayer('', def.startPoints));
  return { players: next, mahjong: { ...def } };
}

export const DEFAULT_POINTS: PointsConfig = {
  yenPerPoint: 1,
};

export function makeOutcome(name = '', odds?: number): Outcome {
  return odds == null ? { id: nid(), name } : { id: nid(), name, odds };
}

export function makePlayer(name = '', value = 0): Player {
  return { id: nid(), name, value };
}

/** 新規セッションを生成する。 */
export function newSession(mode: Mode, title: string): Session {
  const now = Date.now();
  const base: Session = {
    id: nid(),
    mode,
    title: title.trim() || defaultTitle(mode),
    unit: '円',
    createdAt: now,
    updatedAt: now,
    status: 'open',
    outcomes: [],
    bets: [],
    rakePercent: 0,
    winningOutcomeId: null,
    scoreKind: 'mahjong',
    players: [],
    mahjong: { ...DEFAULT_MAHJONG },
    points: { ...DEFAULT_POINTS },
  };

  if (mode === 'parimutuel') {
    base.outcomes = [makeOutcome(''), makeOutcome('')];
  } else if (mode === 'fixed') {
    base.outcomes = [makeOutcome('', 2), makeOutcome('', 2)];
  } else {
    base.scoreKind = 'mahjong';
    base.players = [
      makePlayer('', DEFAULT_MAHJONG.startPoints),
      makePlayer('', DEFAULT_MAHJONG.startPoints),
      makePlayer('', DEFAULT_MAHJONG.startPoints),
      makePlayer('', DEFAULT_MAHJONG.startPoints),
    ];
  }
  return base;
}

/** 点数精算のサブ方式を切り替えたときに参加者の初期値を整える。 */
export function resetPlayersForKind(players: Player[], kind: ScoreKind, mahjong: MahjongConfig): Player[] {
  const value = kind === 'mahjong' ? mahjong.startPoints : 0;
  return players.map((p) => ({ ...p, value }));
}

function defaultTitle(mode: Mode): string {
  const d = new Date();
  const stamp = `${d.getMonth() + 1}/${d.getDate()}`;
  return `${MODE_META[mode].label} ${stamp}`;
}
