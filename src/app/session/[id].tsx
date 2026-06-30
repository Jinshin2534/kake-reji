import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, View } from 'react-native';

import { FixedOddsBoard } from '@/components/boards/fixed-odds-board';
import { ParimutuelBoard } from '@/components/boards/parimutuel-board';
import { ScoreBoard } from '@/components/boards/score-board';
import { RoomCard } from '@/components/room-card';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, EmptyState, Screen, TextField } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MODE_META } from '@/lib/defaults';
import type { Session } from '@/lib/types';
import { useSessions } from '@/store/sessions';

export default function SessionScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = String(params.id);
  const { getSession, updateSession, deleteSession, duplicateSession, ready } = useSessions();
  const session = getSession(id);

  const update = (updater: (s: Session) => Session) => updateSession(id, updater);

  if (!session) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        {ready ? (
          <EmptyState icon="alert-circle-outline" title="見つかりませんでした" body="この賭けは削除された可能性があります。" />
        ) : null}
      </Screen>
    );
  }

  const meta = MODE_META[session.mode];

  const confirmDelete = () => {
    Alert.alert('削除しますか？', `「${session.title}」を削除します。元に戻せません。`, [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除',
        style: 'destructive',
        onPress: () => {
          deleteSession(id);
          router.back();
        },
      },
    ]);
  };

  const isBetting = session.mode === 'parimutuel' || session.mode === 'fixed';

  return (
    <Screen>
      <Stack.Screen options={{ title: session.title || meta.label }} />

      {/* ヘッダー */}
      <View style={{ gap: Spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: Spacing.sm,
              paddingVertical: 4,
              borderRadius: Radius.pill,
              backgroundColor: theme.chipBg,
            }}>
            <Ionicons name={meta.icon as never} size={14} color={theme[meta.color]} />
            <ThemedText type="label" color={meta.color}>
              {meta.label}
            </ThemedText>
          </View>
          <View
            style={{
              paddingHorizontal: Spacing.sm,
              paddingVertical: 4,
              borderRadius: Radius.pill,
              backgroundColor: session.status === 'settled' ? theme.positiveBg : theme.chipBg,
            }}>
            <ThemedText type="label" color={session.status === 'settled' ? 'positive' : 'textSecondary'}>
              {session.status === 'settled' ? '精算済み' : '進行中'}
            </ThemedText>
          </View>
        </View>
        <TextField
          value={session.title}
          placeholder="タイトル"
          onChangeText={(t) => update((s) => ({ ...s, title: t }))}
          style={{ fontSize: 20, fontWeight: '700' }}
        />
      </View>

      {/* モード別ボード */}
      {session.mode === 'parimutuel' ? (
        <ParimutuelBoard session={session} update={update} />
      ) : session.mode === 'fixed' ? (
        <FixedOddsBoard session={session} update={update} />
      ) : (
        <ScoreBoard session={session} update={update} />
      )}

      {/* ルーム共有 */}
      <RoomCard sessionId={session.id} roomCode={session.roomCode ?? null} />

      {/* アクション */}
      <Card>
        {isBetting && session.winningOutcomeId ? (
          <Button
            title="結果をクリアして進行中に戻す"
            icon="refresh"
            variant="secondary"
            onPress={() => update((s) => ({ ...s, winningOutcomeId: null, status: 'open' }))}
          />
        ) : null}
        {session.mode === 'score' ? (
          <Button
            title={session.status === 'settled' ? '進行中に戻す' : '精算済みにする'}
            icon={session.status === 'settled' ? 'refresh' : 'checkmark-done'}
            variant="secondary"
            onPress={() =>
              update((s) => ({ ...s, status: s.status === 'settled' ? 'open' : 'settled' }))
            }
          />
        ) : null}
        <Button
          title="この賭けを複製"
          icon="copy-outline"
          variant="secondary"
          onPress={() => {
            const copy = duplicateSession(id);
            if (copy) router.replace(`/session/${copy.id}`);
          }}
        />
        <Button title="削除" icon="trash-outline" variant="danger" onPress={confirmDelete} />
      </Card>
    </Screen>
  );
}
