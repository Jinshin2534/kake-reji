import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card, Divider, Screen } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MODE_META } from '@/lib/defaults';
import type { Mode } from '@/lib/types';

const DETAILS: Record<Mode, { points: string[]; example: string }> = {
  parimutuel: {
    points: [
      '参加者の賭け金を全部プールにまとめます。',
      'テラ銭（控除率）を引いた残りを、当たった人へ賭け金の比率で山分け。',
      'オッズは賭けの集まり具合で自動的に決まります（胴元はノーリスク）。',
      '当たり該当者がゼロなら、全額返還します。',
    ],
    example: '例: 4人がレースの結果に1,000円ずつ賭け、当たったのは2人 → プール4,000円を2人で山分け。',
  },
  fixed: {
    points: [
      '胴元が各選択肢の倍率（オッズ）を先に決めます。',
      '当たり → 賭け金 × 倍率を胴元が支払い。',
      '外れ → 賭け金は胴元の総取り。',
      'どの目が当たると胴元がいくらになるか、その場で確認できます。',
    ],
    example: '例: 「勝ち2.0倍／負け1.8倍」を提示。1,000円が勝ちに当たれば2,000円払い戻し。',
  },
  score: {
    points: [
      '麻雀モード: 最終持ち点 + ウマ・オカ + レートから自動計算。',
      'ポイント/チップモード: 点数 × レートで金額に換算。',
      '順位や点棒スコアも表示します。',
      '最後に「誰が誰にいくら払うか」を最小回数で精算。',
    ],
    example: '例: 麻雀のトップが+25,000点、ラスが-18,000点 → レートを掛けて金額に変換し精算。',
  },
};

export default function GuideScreen() {
  const theme = useTheme();
  const modes: Mode[] = ['parimutuel', 'fixed', 'score'];

  return (
    <Screen>
      <ThemedText type="subtitle">3つの方式</ThemedText>
      <ThemedText type="default" color="textSecondary">
        どの方式でも、最後は「誰が誰にいくら払えばいいか」を自動でまとめます。運営はタップだけ。
      </ThemedText>

      {modes.map((m) => {
        const meta = MODE_META[m];
        const detail = DETAILS[m];
        return (
          <Card key={m} accent={meta.color}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: Radius.sm,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: theme.chipBg,
                }}>
                <Ionicons name={meta.icon as never} size={22} color={theme[meta.color]} />
              </View>
              <View>
                <ThemedText type="heading">{meta.label}</ThemedText>
                <ThemedText type="small" color="textMuted">
                  {meta.sub}
                </ThemedText>
              </View>
            </View>
            <Divider />
            <View style={{ gap: Spacing.sm }}>
              {detail.points.map((p, i) => (
                <View key={i} style={{ flexDirection: 'row', gap: Spacing.sm }}>
                  <Ionicons name="checkmark-circle" size={18} color={theme[meta.color]} style={{ marginTop: 1 }} />
                  <ThemedText type="small" color="textSecondary" style={{ flex: 1 }}>
                    {p}
                  </ThemedText>
                </View>
              ))}
            </View>
            <View style={{ backgroundColor: theme.cardAlt, borderRadius: Radius.md, padding: Spacing.md }}>
              <ThemedText type="small" color="textMuted">
                {detail.example}
              </ThemedText>
            </View>
          </Card>
        );
      })}

      <Card>
        <ThemedText type="heading">精算のしくみ</ThemedText>
        <ThemedText type="small" color="textSecondary">
          各人のプラス・マイナスを集計し、受け取る人と支払う人をできるだけ少ない送金回数でマッチングします。「AさんがBさんに1,200円」のように、その場で渡す金額が一目で分かります。
        </ThemedText>
      </Card>

      <View style={{ flexDirection: 'row', gap: Spacing.sm, alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.sm }}>
        <Ionicons name="lock-closed-outline" size={14} color={theme.textMuted} />
        <ThemedText type="small" color="textMuted">
          データはこの端末内だけに保存されます。
        </ThemedText>
      </View>
    </Screen>
  );
}
