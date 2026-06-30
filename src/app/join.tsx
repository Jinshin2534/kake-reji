import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { QrScanner } from '@/components/qr-scanner';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Field, Screen, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useSessions } from '@/store/sessions';

export default function JoinScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { roomsReady, roomsEnabled, joinRoom } = useSessions();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);

  if (roomsReady && !roomsEnabled) {
    return (
      <Screen>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
            <Ionicons name="information-circle" size={20} color={theme.textSecondary} />
            <ThemedText type="heading">設定が必要です</ThemedText>
          </View>
          <ThemedText type="small" color="textSecondary">
            ルームに参加するには、まず Firebase の設定が必要です。
          </ThemedText>
          <Button title="ルーム共有を設定する" icon="settings-outline" onPress={() => router.push('/settings')} />
        </Card>
      </Screen>
    );
  }

  const attemptJoin = async (raw: string) => {
    setBusy(true);
    setError('');
    const res = await joinRoom(raw);
    setBusy(false);
    if ('error' in res) {
      setError(res.error);
    } else {
      router.replace(`/session/${res.id}`);
    }
  };

  const onScanned = (data: string) => {
    setScanning(false);
    const c = data.trim().toUpperCase().slice(0, 6);
    setCode(c);
    attemptJoin(c);
  };

  return (
    <Screen>
      <Card accent="primary">
        <ThemedText type="heading">ルームに参加</ThemedText>
        <ThemedText type="small" color="textSecondary">
          主催者から共有された合言葉（6文字のコード）を入力するか、QR を読み取ってください。
        </ThemedText>

        {Platform.OS !== 'web' ? (
          <Button title="QR を読み取る" icon="qr-code-outline" onPress={() => setScanning(true)} />
        ) : null}

        <Field label="コード">
          <TextField
            value={code}
            onChangeText={(t) => setCode(t.toUpperCase())}
            placeholder="例: A1B2C3"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
            style={{ fontSize: 24, letterSpacing: 6, textAlign: 'center' }}
            onSubmitEditing={() => attemptJoin(code)}
          />
        </Field>
        {error ? (
          <ThemedText type="small" color="negative">
            {error}
          </ThemedText>
        ) : null}
        <Button
          title="参加する"
          icon="enter-outline"
          variant={Platform.OS !== 'web' ? 'secondary' : 'primary'}
          loading={busy}
          disabled={code.length < 4}
          onPress={() => attemptJoin(code)}
        />
      </Card>

      <QrScanner visible={scanning} onClose={() => setScanning(false)} onScanned={onScanned} />
    </Screen>
  );
}
