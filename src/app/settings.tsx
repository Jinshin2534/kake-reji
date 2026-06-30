import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Field, Screen, SectionTitle, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { parseFirebaseConfig, saveFirebaseConfig } from '@/config/firebase';
import { useSessions } from '@/store/sessions';

export default function SettingsScreen() {
  const theme = useTheme();
  const { roomsEnabled, reloadRooms } = useSessions();
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const config = parseFirebaseConfig(text);
    if (!config) {
      setMsg({ tone: 'error', text: '設定を読み取れませんでした。firebaseConfig を貼り付けてください。' });
      return;
    }
    setBusy(true);
    await saveFirebaseConfig(config);
    await reloadRooms();
    setBusy(false);
    setMsg({ tone: 'ok', text: 'ルーム共有を有効にしました。' });
    setText('');
  };

  const clear = async () => {
    setBusy(true);
    await saveFirebaseConfig(null);
    await reloadRooms();
    setBusy(false);
    setMsg({ tone: 'ok', text: '設定を削除しました（ローカル専用に戻りました）。' });
  };

  return (
    <Screen>
      {/* 状態 */}
      <Card accent={roomsEnabled ? undefined : 'fixed'}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
          <Ionicons
            name={roomsEnabled ? 'cloud-done' : 'cloud-offline-outline'}
            size={22}
            color={roomsEnabled ? theme.positive : theme.textSecondary}
          />
          <View>
            <ThemedText type="heading">ルーム共有</ThemedText>
            <ThemedText type="small" color={roomsEnabled ? 'positive' : 'textMuted'}>
              {roomsEnabled ? '有効（Firebase接続済み）' : '無効（ローカル専用）'}
            </ThemedText>
          </View>
        </View>
      </Card>

      {/* 設定入力 */}
      <Card>
        <SectionTitle hint="Firebase コンソール → プロジェクト設定 → マイアプリ の firebaseConfig">
          Firebase 設定を貼り付け
        </SectionTitle>
        <Field
          label="firebaseConfig"
          hint="{ apiKey, authDomain, projectId, appId ... } の中身をそのまま貼り付けでOK">
          <TextField
            value={text}
            onChangeText={setText}
            placeholder={'{\n  "apiKey": "...",\n  "projectId": "...",\n  "appId": "..."\n}'}
            multiline
            numberOfLines={8}
            style={{ minHeight: 160, textAlignVertical: 'top', fontFamily: undefined }}
          />
        </Field>
        {msg ? (
          <ThemedText type="small" color={msg.tone === 'ok' ? 'positive' : 'negative'}>
            {msg.text}
          </ThemedText>
        ) : null}
        <Button title="保存して有効化" icon="checkmark" loading={busy} onPress={save} />
        {roomsEnabled ? (
          <Button title="設定を削除（ローカル専用に戻す）" icon="trash-outline" variant="ghost" onPress={clear} />
        ) : null}
      </Card>

      {/* 手順 */}
      <Card>
        <SectionTitle>かんたん手順</SectionTitle>
        {[
          'Firebase コンソールでプロジェクトを作成',
          'Firestore Database を作成（テストモードでOK）',
          'プロジェクト設定 → ウェブアプリを追加し firebaseConfig を取得',
          'その中身を上に貼り付けて「保存して有効化」',
        ].map((s, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: Spacing.sm }}>
            <ThemedText type="smallBold" color="primary" style={{ width: 18 }}>
              {i + 1}.
            </ThemedText>
            <ThemedText type="small" color="textSecondary" style={{ flex: 1 }}>
              {s}
            </ThemedText>
          </View>
        ))}
        <ThemedText type="small" color="textMuted">
          ※ データは入力した自分の Firebase プロジェクトに保存されます。設定はこの端末内に保存されます。
        </ThemedText>
      </Card>
    </Screen>
  );
}
