import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, Field, Screen, TextField } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MODE_META } from '@/lib/defaults';
import type { Mode } from '@/lib/types';
import { useSessions } from '@/store/sessions';

const MODES: Mode[] = ['parimutuel', 'fixed', 'score'];
const UNITS = ['円', 'pt', 'チップ'];

export default function NewSessionScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { createSession, updateSession } = useSessions();

  const [mode, setMode] = useState<Mode>('parimutuel');
  const [title, setTitle] = useState('');
  const [unit, setUnit] = useState('円');

  const create = () => {
    const s = createSession(mode, title);
    if (unit !== '円') updateSession(s.id, (x) => ({ ...x, unit }));
    router.replace(`/session/${s.id}`);
  };

  return (
    <Screen
      footer={<Button title="この方式で作成" icon="checkmark" onPress={create} />}>
      <Field label="方式を選ぶ">
        <View style={{ gap: Spacing.sm }}>
          {MODES.map((m) => {
            const meta = MODE_META[m];
            const active = mode === m;
            return (
              <Pressable key={m} onPress={() => setMode(m)}>
                <Card
                  accent={meta.color}
                  style={{
                    borderColor: active ? theme[meta.color] : theme.border,
                    borderWidth: active ? 2 : 1,
                    gap: Spacing.xs,
                  }}>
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
                    <View style={{ flex: 1 }}>
                      <ThemedText type="heading">
                        {meta.label}
                        <ThemedText type="small" color="textMuted">
                          {'  '}
                          {meta.sub}
                        </ThemedText>
                      </ThemedText>
                    </View>
                    <Ionicons
                      name={active ? 'radio-button-on' : 'radio-button-off'}
                      size={22}
                      color={active ? theme[meta.color] : theme.textMuted}
                    />
                  </View>
                  <ThemedText type="small" color="textSecondary">
                    {meta.desc}
                  </ThemedText>
                </Card>
              </Pressable>
            );
          })}
        </View>
      </Field>

      <Field label="タイトル（任意）">
        <TextField value={title} placeholder="例: 第3回ダーツ大会" onChangeText={setTitle} />
      </Field>

      <Field label="金額の単位">
        <View style={{ flexDirection: 'row', gap: Spacing.xs }}>
          {UNITS.map((u) => (
            <Chip key={u} label={u} selected={unit === u} onPress={() => setUnit(u)} />
          ))}
        </View>
      </Field>
    </Screen>
  );
}
