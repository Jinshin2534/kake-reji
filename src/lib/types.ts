/** 賭けの方式。 */
export type Mode = 'parimutuel' | 'fixed' | 'score';

/** 賭けの対象（選択肢）。固定オッズのときのみ odds を持つ。 */
export type Outcome = {
  id: string;
  name: string;
  /** 固定オッズ方式での倍率（例: 2.5）。 */
  odds?: number;
};

/** 1件の賭け。山分け / 固定オッズで使う。 */
export type Bet = {
  id: string;
  /** 賭けた人の名前。 */
  bettor: string;
  outcomeId: string;
  amount: number;
};

/** 点数精算のサブ方式。 */
export type ScoreKind = 'points' | 'mahjong';

/** 点数精算の参加者。points では value=点数 / mahjong では value=最終持ち点。 */
export type Player = {
  id: string;
  name: string;
  value: number;
};

/** 麻雀精算の設定。 */
export type MahjongConfig = {
  /** 配給原点（開始時の持ち点）。例: 25000 */
  startPoints: number;
  /** 返し点（精算の基準点）。例: 30000 */
  returnPoints: number;
  /** 順位ウマ（千点単位、1位→最下位の順）。 */
  uma: number[];
  /** レート（1000点あたりの金額）。 */
  yenPer1000: number;
};

/** 汎用ポイント精算の設定。 */
export type PointsConfig = {
  /** 1点あたりの金額。 */
  yenPerPoint: number;
};

/** 1つの賭け / ゲームのまとまり。 */
export type Session = {
  id: string;
  mode: Mode;
  title: string;
  /** 金額の単位ラベル（既定: 円）。 */
  unit: string;
  createdAt: number;
  updatedAt: number;
  status: 'open' | 'settled';

  // --- 山分け / 固定オッズ ---
  outcomes: Outcome[];
  bets: Bet[];
  /** 山分けのテラ銭（控除率 %、0〜）。 */
  rakePercent: number;
  /** 結果が確定した選択肢。null は未確定。 */
  winningOutcomeId: string | null;

  // --- 点数精算 ---
  scoreKind: ScoreKind;
  players: Player[];
  mahjong: MahjongConfig;
  points: PointsConfig;

  /** ルーム共有中ならその合言葉（コード）。null/未設定はローカルのみ。 */
  roomCode?: string | null;

  note?: string;
};

/** 精算の当事者（最終収支）。net>0 は受け取り、net<0 は支払い。 */
export type SettleParty = {
  id: string;
  name: string;
  net: number;
};

/** 精算の送金（from → to に amount）。 */
export type Transfer = {
  fromId: string;
  from: string;
  toId: string;
  to: string;
  amount: number;
};
