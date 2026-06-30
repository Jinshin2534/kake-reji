import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, EmptyState, Screen } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MODE_META } from '@/lib/defaults';
import { formatMoney, formatSigned } from '@/lib/money';
import { aggregatePeople, overallStat } from '@/lib/stats';
import type { Session } from '@/lib/types';
import { useSessions } from '@/store/sessions';

export default function HomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { sessions, ready } = useSessions();
  const overall = overallStat(sessions);
  const leader = aggregatePeople(sessions)[0];

  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={() => router.push('/stats')} hitSlop={10} style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}>
              <Ionicons name="stats-chart" size={22} color={theme.primary} />
            </Pressable>
          ),
        }}
      />
      <View style={{ gap: Spacing.xs }}>
        <ThemedText type="title">賭けレジ</ThemedText>
        <ThemedText type="default" color="textSecondary">
          賭けの計算と「誰が誰にいくら払うか」を、これひとつで。
        </ThemedText>
      </View>

      <Button title="新しい賭けをはじめる" icon="add-circle" onPress={() => router.push('/new')} />
      <Button title="ルームに参加" icon="enter-outline" variant="secondary" onPress={() => router.push('/join')} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: Spacing.lg }}>
        <Pressable onPress={() => router.push('/stats')} style={{ padding: Spacing.sm }}>
          <ThemedText type="smallBold" color="primary">
            成績・グラフ
          </ThemedText>
        </Pressable>
        <Pressable onPress={() => router.push('/guide')} style={{ padding: Spacing.sm }}>
          <ThemedText type="smallBold" color="primary">
            使い方
          </ThemedText>
        </Pressable>
      </View>

      {overall.resolvedCount > 0 && leader ? (
        <Pressable onPress={() => router.push('/stats')} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
          <Card accent="primary" style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
            <Ionicons name="trophy" size={22} color={theme.primary} />
            <View style={{ flex: 1 }}>
              <ThemedText type="label" color="textMuted">
                通算トップ
              </ThemedText>
              <ThemedText type="heading" numberOfLines={1}>
                {leader.name}{'  '}
                <ThemedText type="smallBold" color={leader.net >= 0 ? 'positive' : 'negative'}>
                  {formatSigned(leader.net, '円')}
                </ThemedText>
              </ThemedText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </Card>
        </Pressable>
      ) : null}

      {!ready ? null : sessions.length === 0 ? (
        <EmptyState
          icon="dice-outline"
          title="まだ賭けがありません"
          body="「新しい賭けをはじめる」から、山分け・固定オッズ・点数精算のいずれかを作成できます。"
        />
      ) : (
        <View style={{ gap: Spacing.sm }}>
          <ThemedText type="label" color="textMuted">
            これまでの賭け（{sessions.length}）
          </ThemedText>
          {sessions.map((s) => (
            <SessionRow key={s.id} session={s} onPress={() => router.push(`/session/${s.id}`)} />
          ))}
        </View>
      )}
    </Screen>
  );
}

function SessionRow({ session, onPress }: { session: Session; onPress: () => void }) {
  const theme = useTheme();
  const meta = MODE_META[session.mode];

  return (
    <Pressable onPress={onPress}>
      {({ pressed }) => (
        <Card accent={meta.color} style={{ opacity: pressed ? 0.85 : 1, gap: Spacing.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: Radius.sm,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: theme.chipBg,
              }}>
              <Ionicons name={meta.icon as never} size={20} color={theme[meta.color]} />
            </View>
            <View style={{ flex: 1 }}>
              <ThemedText type="heading" numberOfLines={1}>
                {session.title}
              </ThemedText>
              <ThemedText type="small" color="textMuted">
                {meta.label} ・ {summarize(session)}
              </ThemedText>
            </View>
            <View
              style={{
                paddingHorizontal: Spacing.sm,
                paddingVertical: 3,
                borderRadius: Radius.pill,
                backgroundColor: session.status === 'settled' ? theme.positiveBg : theme.chipBg,
              }}>
              <ThemedText
                type="label"
                color={session.status === 'settled' ? 'positive' : 'textSecondary'}>
                {session.status === 'settled' ? '精算済み' : '進行中'}
              </ThemedText>
            </View>
          </View>
        </Card>
      )}
    </Pressable>
  );
}

function summarize(s: Session): string {
  if (s.mode === 'score') {
    const kind = s.scoreKind === 'mahjong' ? '麻雀' : 'ポイント';
    return `${kind} ・ ${s.players.length}人`;
  }
  const pool = s.bets.reduce((a, b) => a + b.amount, 0);
  return `${s.bets.length}件 ・ プール ${formatMoney(pool, s.unit)}`;
}
