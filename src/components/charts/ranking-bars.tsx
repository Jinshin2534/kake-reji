import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatSigned } from '@/lib/money';

export type RankingItem = { name: string; value: number };

/** 収支ランキング。中央を 0 とした左右発散バーで「勝ち / 負け」を一目で。 */
export function RankingBars({
  items,
  unit,
  onPressItem,
}: {
  items: RankingItem[];
  unit: string;
  onPressItem?: (name: string) => void;
}) {
  const theme = useTheme();
  const maxAbs = Math.max(1, ...items.map((i) => Math.abs(i.value)));

  return (
    <View style={{ gap: Spacing.md }}>
      {items.map((it) => {
        const ratio = Math.abs(it.value) / maxAbs;
        const pct = `${(ratio * 50).toFixed(1)}%`;
        const positive = it.value >= 0;
        const Row = (
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <ThemedText type="smallBold" numberOfLines={1} style={{ flexShrink: 1 }}>
                {it.name}
              </ThemedText>
              <ThemedText type="mono" color={it.value > 0 ? 'positive' : it.value < 0 ? 'negative' : 'textMuted'}>
                {formatSigned(it.value, unit)}
              </ThemedText>
            </View>
            {/* バーのトラック */}
            <View
              style={{
                height: 12,
                borderRadius: Radius.pill,
                backgroundColor: theme.chipBg,
                position: 'relative',
                overflow: 'hidden',
              }}>
              {/* 中央線 */}
              <View
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 0,
                  bottom: 0,
                  width: 1,
                  backgroundColor: theme.border,
                }}
              />
              {/* 発散バー */}
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  borderRadius: Radius.pill,
                  backgroundColor: positive ? theme.positive : theme.negative,
                  width: pct as unknown as number,
                  ...(positive ? { left: '50%' } : { right: '50%' }),
                }}
              />
            </View>
          </View>
        );
        return onPressItem ? (
          <Pressable key={it.name} onPress={() => onPressItem(it.name)} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
            {Row}
          </Pressable>
        ) : (
          <View key={it.name}>{Row}</View>
        );
      })}
    </View>
  );
}
