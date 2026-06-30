import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Share, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, SectionTitle } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useSessions } from '@/store/sessions';

/** セッション詳細に置く「ルーム共有」カード。 */
export function RoomCard({ sessionId, roomCode }: { sessionId: string; roomCode: string | null }) {
  const theme = useTheme();
  const router = useRouter();
  const { roomsReady, roomsEnabled, createRoom, leaveRoom } = useSessions();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!roomsReady) return null;

  // Firebase 未設定
  if (!roomsEnabled) {
    return (
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
          <Ionicons name="people-outline" size={20} color={theme.textSecondary} />
          <ThemedText type="heading">ルーム共有</ThemedText>
        </View>
        <ThemedText type="small" color="textSecondary">
          複数のスマホでリアルタイムに共有するには Firebase の設定が必要です。
        </ThemedText>
        <Button title="ルーム共有を設定する" icon="settings-outline" variant="secondary" onPress={() => router.push('/settings')} />
      </Card>
    );
  }

  const share = async () => {
    if (!roomCode) return;
    const message = `賭けレジのルームに参加: コード ${roomCode}`;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(roomCode).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } else {
      await Share.share({ message }).catch(() => {});
    }
  };

  const create = async () => {
    setBusy(true);
    await createRoom(sessionId);
    setBusy(false);
  };

  if (!roomCode) {
    return (
      <Card accent="primary">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
          <Ionicons name="people" size={20} color={theme.primary} />
          <ThemedText type="heading">ルームで共有</ThemedText>
        </View>
        <ThemedText type="small" color="textSecondary">
          ルームを作成すると合言葉（コード）が発行されます。みんながコードで参加すると、賭けや精算がリアルタイムに同期します。
        </ThemedText>
        <Button title="ルームを作成して共有" icon="add" loading={busy} onPress={create} />
      </Card>
    );
  }

  return (
    <Card accent="primary">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
          <Ionicons name="sync" size={18} color={theme.positive} />
          <ThemedText type="heading">共有中</ThemedText>
        </View>
        <ThemedText type="small" color="positive">
          リアルタイム同期
        </ThemedText>
      </View>

      <View style={{ alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.sm }}>
        <View style={{ backgroundColor: '#fff', padding: Spacing.md, borderRadius: Radius.md }}>
          <QRCode value={roomCode} size={132} backgroundColor="#fff" color="#000" />
        </View>
        <View style={{ alignItems: 'center' }}>
          <ThemedText type="label" color="textMuted">
            合言葉（コード）
          </ThemedText>
          <ThemedText type="mono" style={{ fontSize: 30, letterSpacing: 4 }}>
            {roomCode}
          </ThemedText>
        </View>
      </View>

      <Button
        title={copied ? 'コピーしました' : Platform.OS === 'web' ? 'コードをコピー' : 'コードを共有'}
        icon={copied ? 'checkmark' : 'share-outline'}
        variant="secondary"
        onPress={share}
      />
      <Button title="ルームを抜ける" icon="exit-outline" variant="ghost" onPress={() => leaveRoom(sessionId)} />
    </Card>
  );
}
