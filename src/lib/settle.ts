import type { SettleParty, Transfer } from '@/lib/types';

/**
 * 各人の収支（net）から、精算に必要な送金を最小回数に近づけて求める。
 * 貪欲法：最も多く受け取る人と最も多く払う人を順にマッチングする。
 */
export function minimalTransfers(parties: SettleParty[]): Transfer[] {
  const creditors = parties
    .filter((p) => Math.round(p.net) > 0)
    .map((p) => ({ ...p, net: Math.round(p.net) }))
    .sort((a, b) => b.net - a.net);
  const debtors = parties
    .filter((p) => Math.round(p.net) < 0)
    .map((p) => ({ ...p, net: -Math.round(p.net) })) // 払う額を正で持つ
    .sort((a, b) => b.net - a.net);

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].net, creditors[j].net);
    if (pay > 0) {
      transfers.push({
        fromId: debtors[i].id,
        from: debtors[i].name,
        toId: creditors[j].id,
        to: creditors[j].name,
        amount: pay,
      });
    }
    debtors[i].net -= pay;
    creditors[j].net -= pay;
    if (debtors[i].net <= 0) i++;
    if (creditors[j].net <= 0) j++;
  }
  return transfers;
}

/** 収支の合計（0 でなければ収支が合っていない＝端数 or 設定ミス）。 */
export function netSum(parties: SettleParty[]): number {
  return parties.reduce((a, p) => a + Math.round(p.net), 0);
}
