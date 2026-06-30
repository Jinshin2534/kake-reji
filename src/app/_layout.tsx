import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { SessionsProvider } from '@/store/sessions';

export default function RootLayout() {
  const scheme = useColorScheme();
  const dark = scheme === 'dark';
  const c = Colors[dark ? 'dark' : 'light'];

  const navTheme = {
    ...(dark ? DarkTheme : DefaultTheme),
    colors: {
      ...(dark ? DarkTheme : DefaultTheme).colors,
      primary: c.primary,
      background: c.background,
      card: c.card,
      text: c.text,
      border: c.border,
    },
  };

  return (
    <SafeAreaProvider>
      <SessionsProvider>
        <ThemeProvider value={navTheme}>
          <StatusBar style={dark ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: c.card },
              headerTitleStyle: { color: c.text, fontWeight: '700' },
              headerTintColor: c.primary,
              contentStyle: { backgroundColor: c.background },
            }}>
            <Stack.Screen name="index" options={{ title: '賭けレジ' }} />
            <Stack.Screen name="new" options={{ title: '新規作成' }} />
            <Stack.Screen name="session/[id]" options={{ title: '' }} />
            <Stack.Screen name="stats" options={{ title: '成績' }} />
            <Stack.Screen name="person" options={{ title: '' }} />
            <Stack.Screen name="join" options={{ title: 'ルームに参加' }} />
            <Stack.Screen name="settings" options={{ title: 'ルーム共有の設定' }} />
            <Stack.Screen name="guide" options={{ title: '使い方' }} />
          </Stack>
        </ThemeProvider>
      </SessionsProvider>
    </SafeAreaProvider>
  );
}
