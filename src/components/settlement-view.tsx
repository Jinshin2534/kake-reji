import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card, Divider } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatSigned } from '@/lib/money';
import { minimalTransfers, netSum } from '@/lib/settle';
import type { SettleParty } from '@/lib/types';

/** 最終収支と「誰が誰にいくら払うか」をまとめて表示する。 */
export function SettlementView({ parties, unit }: { parties: SettleParty[]; unit: string }) {
  const theme = useTheme();
  const transfers = minimalTransfers(parties);
  const imbalance = netSum(parties);

  // 収支の大きい順に並べる。
  const sorted = [...parties].sort((a, b) => b.net - a.net);

  return (
    <Card accent="primary">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
        <Ionicons name="cash-outline" size={20} color={theme.primary} />
        <ThemedText type="heading">精算</ThemedText>
      </View>

      {/* 各人の最終収支 */}
      <View style={{ gap: Spacing.sm }}>
        {sorted.map((p) => (
          <View
            key={p.id}
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <ThemedText type="default" style={{ flexShrink: 1 }} numberOfLines={1}>
              {p.name || '（名無し）'}
            </ThemedText>
            <ThemedText
              type="mono"
              color={p.net > 0 ? 'positive' : p.net < 0 ? 'negative' : 'textMuted'}>
              {formatSigned(p.net, unit)}
            </ThemedText>
          </View>
        ))}
      </View>

      <Divider />

      {/* 送金リスト */}
      <View style={{ gap: 2 }}>
        <ThemedText type="label" color="textMuted">
          支払いの流れ（最小回数）
        </ThemedText>
      </View>
      {transfers.length === 0 ? (
        <ThemedText type="small" color="textMuted">
          精算は不要です（全員の収支が釣り合っています）。
        </ThemedText>
      ) : (
        <View style={{ gap: Spacing.sm }}>
          {transfers.map((t, i) => (
            <View
              key={i}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: theme.cardAlt,
                borderRadius: 12,
                paddingHorizontal: Spacing.md,
                paddingVertical: Spacing.sm,
                gap: Spacing.sm,
              }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexShrink: 1 }}>
                <ThemedText type="smallBold" color="negative" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {t.from || '（名無し）'}
                </ThemedText>
                <Ionicons name="arrow-forward" size={14} color={theme.textMuted} />
                <ThemedText type="smallBold" color="positive" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {t.to || '（名無し）'}
                </ThemedText>
              </View>
              <ThemedText type="mono">{formatSigned(t.amount, unit).replace('+', '')}</ThemedText>
            </View>
          ))}
        </View>
      )}

      {imbalance !== 0 ? (
        <View style={{ flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' }}>
          <Ionicons name="warning-outline" size={16} color={theme.negative} />
          <ThemedText type="small" color="negative" style={{ flexShrink: 1 }}>
            収支の合計が {formatSigned(imbalance, unit)} とズレています。入力を確認してください。
          </ThemedText>
        </View>
      ) : null}
    </Card>
  );
}
