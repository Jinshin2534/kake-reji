import { Ionicons } from '@expo/vector-icons';
import { type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** スクロール + キーボード回避 + 最大幅センタリングの共通画面コンテナ。 */
export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: Spacing.lg,
          paddingBottom: insets.bottom + Spacing.xxl + (footer ? 72 : 0),
          gap: Spacing.lg,
          width: '100%',
          maxWidth: MaxContentWidth,
          alignSelf: 'center',
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">
        {children}
      </ScrollView>
      {footer ? (
        <View
          style={[
            styles.footer,
            { backgroundColor: theme.card, borderTopColor: theme.border, paddingBottom: insets.bottom + Spacing.md },
          ]}>
          <View style={{ width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' }}>{footer}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

export function Card({
  children,
  style,
  accent,
}: {
  children: ReactNode;
  style?: ViewStyle;
  accent?: ThemeColor;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.card, borderColor: theme.border },
        accent ? { borderLeftWidth: 4, borderLeftColor: theme[accent] } : null,
        style,
      ]}>
      {children}
    </View>
  );
}

export function SectionTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <ThemedText type="heading">{children}</ThemedText>
      {hint ? (
        <ThemedText type="small" color="textMuted">
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}

export function Field({
  label,
  hint,
  children,
  style,
}: {
  label?: string;
  hint?: string;
  children: ReactNode;
  style?: ViewStyle;
}) {
  return (
    <View style={[{ gap: Spacing.xs }, style]}>
      {label ? <ThemedText type="label" color="textSecondary">{label}</ThemedText> : null}
      {children}
      {hint ? (
        <ThemedText type="small" color="textMuted">
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}

export function TextField({ style, ...rest }: TextInputProps) {
  const theme = useTheme();
  return (
    <TextInput
      placeholderTextColor={theme.textMuted}
      style={[
        styles.input,
        { backgroundColor: theme.cardAlt, borderColor: theme.border, color: theme.text },
        style,
      ]}
      {...rest}
    />
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  accent,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  accent?: ThemeColor;
  style?: ViewStyle;
}) {
  const theme = useTheme();
  const bg =
    variant === 'primary'
      ? theme[accent ?? 'primary']
      : variant === 'danger'
        ? theme.negative
        : variant === 'secondary'
          ? theme.cardAlt
          : 'transparent';
  const fg =
    variant === 'primary' || variant === 'danger'
      ? '#fff'
      : variant === 'secondary'
        ? theme.text
        : theme[accent ?? 'primary'];
  const border = variant === 'secondary' ? theme.border : 'transparent';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        variant === 'secondary' ? { borderWidth: 1 } : null,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
          <ThemedText style={{ color: fg, fontWeight: '700', fontSize: 15 }}>{title}</ThemedText>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  color,
  size = 20,
  accessibilityLabel,
}: {
  icon: IconName;
  onPress: () => void;
  color?: ThemeColor;
  size?: number;
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, padding: Spacing.xs })}>
      <Ionicons name={icon} size={size} color={theme[color ?? 'textSecondary']} />
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  accent,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  accent?: ThemeColor;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[
              styles.segment,
              active ? { backgroundColor: theme[accent ?? 'primary'] } : null,
            ]}>
            <ThemedText
              type="smallBold"
              style={{ color: active ? '#fff' : theme.textSecondary }}>
              {opt.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  accent,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  accent?: ThemeColor;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? theme[accent ?? 'primary'] : theme.chipBg,
          borderColor: selected ? theme[accent ?? 'primary'] : theme.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}>
      <ThemedText type="smallBold" style={{ color: selected ? '#fff' : theme.textSecondary }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export function Divider() {
  const theme = useTheme();
  return <View style={{ height: 1, backgroundColor: theme.border }} />;
}

export function Stat({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'positive' | 'negative' | 'muted';
}) {
  const color: ThemeColor =
    tone === 'positive' ? 'positive' : tone === 'negative' ? 'negative' : tone === 'muted' ? 'textMuted' : 'text';
  return (
    <View style={{ gap: 2 }}>
      <ThemedText type="label" color="textMuted">
        {label}
      </ThemedText>
      <ThemedText type="mono" style={{ fontSize: 18 }} color={color}>
        {value}
      </ThemedText>
    </View>
  );
}

export function EmptyState({ icon, title, body }: { icon: IconName; title: string; body?: string }) {
  const theme = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.xxl }}>
      <Ionicons name={icon} size={40} color={theme.textMuted} />
      <ThemedText type="heading" style={{ textAlign: 'center' }}>
        {title}
      </ThemedText>
      {body ? (
        <ThemedText type="small" color="textMuted" style={{ textAlign: 'center' }}>
          {body}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  input: {
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Platform.OS === 'ios' ? 12 : 9,
    fontSize: 16,
    fontWeight: '600',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    paddingVertical: 13,
    paddingHorizontal: Spacing.lg,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: Radius.sm,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  footer: {
    borderTopWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
});
