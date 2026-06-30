import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** 順位ごとの色（1着→4着）。ライト/ダーク共通で視認しやすい配色。 */
export const RANK_COLORS = ['#1E9E57', '#2F6BFF', '#EF8A12', '#DE474C'];
const RANK_LABEL = ['1着', '2着', '3着', '4着'];

/** 麻雀の順位分布を積み上げバー + 凡例で表示。 */
export function RankBar({ rankCounts }: { rankCounts: number[] }) {
  const theme = useTheme();
  const total = rankCounts.reduce((a, b) => a + b, 0) || 1;
  const used = rankCounts.map((c, i) => ({ i, c })).filter((x) => x.c > 0 || x.i < rankCounts.length);

  return (
    <View style={{ gap: Spacing.sm }}>
      <View
        style={{
          flexDirection: 'row',
          height: 18,
          borderRadius: Radius.sm,
          overflow: 'hidden',
          backgroundColor: theme.chipBg,
        }}>
        {rankCounts.map((c, i) =>
          c > 0 ? (
            <View
              key={i}
              style={{ width: `${(c / total) * 100}%`, backgroundColor: RANK_COLORS[i] ?? theme.textMuted }}
            />
          ) : null,
        )}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md }}>
        {used.map(({ i, c }) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: RANK_COLORS[i] ?? theme.textMuted }} />
            <ThemedText type="small" color="textSecondary">
              {RANK_LABEL[i] ?? `${i + 1}着`} {c}回
            </ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}
