import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { LineChart } from '@/components/charts/line-chart';
import { RankBar } from '@/components/charts/rank-bar';
import { ThemedText } from '@/components/themed-text';
import { Card, Divider, EmptyState, Screen, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MODE_META } from '@/lib/defaults';
import { formatMoney, formatSigned } from '@/lib/money';
import { aggregatePeople, filterByPeriod, PERIOD_OPTIONS, personTimeline, type Period } from '@/lib/stats';
import { useSessions } from '@/store/sessions';

function fmtDate(t: number): string {
  const d = new Date(t);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export default function PersonScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ name: string; period?: string }>();
  const name = String(params.name ?? '');
  const period = (params.period as Period) ?? 'all';
  const periodLabel = PERIOD_OPTIONS.find((o) => o.value === period)?.label ?? '全期間';
  const { sessions } = useSessions();
  const scoped = filterByPeriod(sessions, period, Date.now());

  const stat = aggregatePeople(scoped).find((p) => p.name === name);
  const timeline = personTimeline(scoped, name);

  if (!stat) {
    return (
      <Screen>
        <Stack.Screen options={{ title: name }} />
        <EmptyState icon="person-outline" title="データがありません" />
      </Screen>
    );
  }

  const winRate = stat.games > 0 ? Math.round((stat.wins / stat.games) * 100) : 0;

  return (
    <Screen>
      <Stack.Screen options={{ title: name }} />

      {/* 総収支 */}
      <Card accent={stat.net >= 0 ? undefined : 'fixed'}>
        <ThemedText type="label" color="textMuted">
          {period === 'all' ? '通算収支' : `${periodLabel}の収支`}
        </ThemedText>
        <ThemedText type="title" color={stat.net > 0 ? 'positive' : stat.net < 0 ? 'negative' : 'text'}>
          {formatSigned(stat.net, '円')}
        </ThemedText>
        <Divider />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xl }}>
          <Mini label="参加" value={`${stat.games}回`} />
          <Mini label="勝率" value={`${winRate}%`} />
          <Mini label="勝 / 負" value={`${stat.wins} / ${stat.losses}`} />
          <Mini label="最高" value={formatMoney(stat.best, '円')} tone="positive" />
          <Mini label="最低" value={formatMoney(stat.worst, '円')} tone="negative" />
        </View>
      </Card>

      {/* 収支推移 */}
      {timeline.length > 0 ? (
        <Card>
          <SectionTitle hint="ゲームごとの累積収支">収支の推移</SectionTitle>
          <LineChart
            values={timeline.map((t) => t.cum)}
            unit="円"
            labelStart={fmtDate(timeline[0].date)}
            labelEnd={fmtDate(timeline[timeline.length - 1].date)}
          />
        </Card>
      ) : null}

      {/* 麻雀成績 */}
      {stat.mahjongGames > 0 ? (
        <Card accent="score">
          <SectionTitle hint={`麻雀 ${stat.mahjongGames}戦`}>順位分布</SectionTitle>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xl }}>
            <Mini label="平均順位" value={`${(stat.rankSum / stat.mahjongGames).toFixed(2)}位`} />
            <Mini label="トップ率" value={`${Math.round((stat.topCount / stat.mahjongGames) * 100)}%`} />
            <Mini label="ラス率" value={`${Math.round((stat.lastCount / stat.mahjongGames) * 100)}%`} />
          </View>
          <RankBar rankCounts={stat.rankCounts} />
        </Card>
      ) : null}

      {/* 履歴 */}
      <Card>
        <SectionTitle>履歴</SectionTitle>
        {[...timeline].reverse().map((t, i) => {
          const meta = MODE_META[t.mode];
          return (
            <View
              key={i}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexShrink: 1 }}>
                <ThemedText type="small" color="textMuted" style={{ width: 40 }}>
                  {fmtDate(t.date)}
                </ThemedText>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme[meta.color] }} />
                <ThemedText type="default" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {t.title}
                </ThemedText>
              </View>
              <ThemedText type="mono" color={t.net > 0 ? 'positive' : t.net < 0 ? 'negative' : 'textMuted'}>
                {formatSigned(t.net, '円')}
              </ThemedText>
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}

function Mini({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'positive' | 'negative';
}) {
  return (
    <View style={{ gap: 2 }}>
      <ThemedText type="label" color="textMuted">
        {label}
      </ThemedText>
      <ThemedText type="mono" style={{ fontSize: 16 }} color={tone === 'positive' ? 'positive' : tone === 'negative' ? 'negative' : 'text'}>
        {value}
      </ThemedText>
    </View>
  );
}
