import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { RankingBars } from '@/components/charts/ranking-bars';
import { ThemedText } from '@/components/themed-text';
import { Card, EmptyState, Screen, SectionTitle, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatMoney } from '@/lib/money';
import { aggregatePeople, filterByPeriod, overallStat, PERIOD_OPTIONS, type Period } from '@/lib/stats';
import { useSessions } from '@/store/sessions';

export default function StatsScreen() {
  const router = useRouter();
  const { sessions, ready } = useSessions();
  const [period, setPeriod] = useState<Period>('all');

  const filtered = filterByPeriod(sessions, period, Date.now());
  const overall = overallStat(filtered);
  const people = aggregatePeople(filtered);

  return (
    <Screen>
      {/* 期間フィルタ */}
      <Segmented<Period> value={period} onChange={setPeriod} options={PERIOD_OPTIONS} />

      {ready && overall.resolvedCount === 0 ? (
        <EmptyState
          icon="stats-chart-outline"
          title={period === 'all' ? 'まだ成績がありません' : 'この期間の成績はありません'}
          body={
            period === 'all'
              ? '結果が確定した賭け（当たり目を選ぶ、または点数を入力）が貯まると、ここに収支ランキングと推移グラフが表示されます。'
              : '別の期間を選ぶか、賭けの結果を確定すると表示されます。'
          }
        />
      ) : null}

      {/* サマリー */}
      {overall.resolvedCount > 0 ? (
      <>
      <Card>
        <SectionTitle>サマリー</SectionTitle>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xl }}>
          <Metric label="確定したゲーム" value={`${overall.resolvedCount}`} suffix="回" />
          <Metric label="動いた金額" value={formatMoney(overall.totalMoved, '')} suffix="円" />
          <Metric label="参加した人" value={`${overall.peopleCount}`} suffix="人" />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>
          <Tag color="parimutuel" label={`山分け ${overall.byMode.parimutuel}`} />
          <Tag color="fixed" label={`固定オッズ ${overall.byMode.fixed}`} />
          <Tag color="score" label={`点数 ${overall.byMode.score}`} />
        </View>
      </Card>

      {/* 収支ランキング */}
      <Card>
        <SectionTitle hint="名前をタップで個人の成績・推移グラフへ">収支ランキング</SectionTitle>
        <RankingBars
          items={people.map((p) => ({ name: p.name, value: p.net }))}
          unit="円"
          onPressItem={(name) => router.push({ pathname: '/person', params: { name, period } })}
        />
      </Card>

      {/* 麻雀の平均順位（あれば） */}
      {people.some((p) => p.mahjongGames > 0) ? (
        <Card accent="score">
          <SectionTitle hint="麻雀の平均順位が良い順">麻雀ランキング</SectionTitle>
          <View style={{ gap: Spacing.sm }}>
            {people
              .filter((p) => p.mahjongGames > 0)
              .sort((a, b) => a.rankSum / a.mahjongGames - b.rankSum / b.mahjongGames)
              .map((p) => (
                <View
                  key={p.name}
                  style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <ThemedText type="default" numberOfLines={1} style={{ flexShrink: 1 }}>
                    {p.name}
                  </ThemedText>
                  <View style={{ flexDirection: 'row', gap: Spacing.md, alignItems: 'baseline' }}>
                    <ThemedText type="small" color="textMuted">
                      トップ率 {Math.round((p.topCount / p.mahjongGames) * 100)}%
                    </ThemedText>
                    <ThemedText type="mono" color="score">
                      平均 {(p.rankSum / p.mahjongGames).toFixed(2)}位
                    </ThemedText>
                  </View>
                </View>
              ))}
          </View>
        </Card>
      ) : null}
      </>
      ) : null}
    </Screen>
  );
}

function Metric({ label, value, suffix }: { label: string; value: string; suffix?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <ThemedText type="label" color="textMuted">
        {label}
      </ThemedText>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 2 }}>
        <ThemedText type="mono" style={{ fontSize: 22 }}>
          {value}
        </ThemedText>
        {suffix ? (
          <ThemedText type="small" color="textMuted">
            {suffix}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

function Tag({ color, label }: { color: 'parimutuel' | 'fixed' | 'score'; label: string }) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: Spacing.sm,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: theme.chipBg,
      }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme[color] }} />
      <ThemedText type="small" color="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}
