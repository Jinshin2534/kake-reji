import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop, Line as SvgLine } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatMoney } from '@/lib/money';

/** 累積収支の推移を描く折れ線グラフ（0 ライン・エリアグラデーション付き）。 */
export function LineChart({
  values,
  unit,
  labelStart,
  labelEnd,
  height = 200,
}: {
  values: number[];
  unit: string;
  labelStart?: string;
  labelEnd?: string;
  height?: number;
}) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const last = values[values.length - 1] ?? 0;
  const positive = last >= 0;
  const stroke = positive ? theme.positive : theme.negative;

  const padL = 6;
  const padR = 6;
  const padT = 14;
  const padB = 22;

  let body: React.ReactNode = null;
  if (width > 0 && values.length > 0) {
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;
    const yMax = Math.max(0, ...values);
    const yMin = Math.min(0, ...values);
    const span = yMax - yMin || 1;

    const x = (i: number) => (values.length === 1 ? padL + innerW / 2 : padL + (i * innerW) / (values.length - 1));
    const y = (v: number) => padT + ((yMax - v) / span) * innerH;

    const linePts = values.map((v, i) => `${x(i)},${y(v)}`);
    const linePath = 'M' + linePts.join(' L');
    const areaPath = `M${x(0)},${y(0)} L` + linePts.join(' L') + ` L${x(values.length - 1)},${y(0)} Z`;
    const zeroY = y(0);

    body = (
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={stroke} stopOpacity={0.28} />
            <Stop offset="1" stopColor={stroke} stopOpacity={0.02} />
          </LinearGradient>
        </Defs>
        {/* 0 ライン */}
        <SvgLine x1={padL} y1={zeroY} x2={width - padR} y2={zeroY} stroke={theme.border} strokeWidth={1} strokeDasharray="4 4" />
        <Path d={areaPath} fill="url(#area)" />
        <Path d={linePath} fill="none" stroke={stroke} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {values.map((v, i) => (
          <Circle
            key={i}
            cx={x(i)}
            cy={y(v)}
            r={i === values.length - 1 ? 4.5 : 2.5}
            fill={i === values.length - 1 ? stroke : theme.card}
            stroke={stroke}
            strokeWidth={1.5}
          />
        ))}
      </Svg>
    );
  }

  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <ThemedText type="label" color="textMuted">
          最高 {formatMoney(Math.max(0, ...values), unit)}
        </ThemedText>
        <ThemedText type="label" color="textMuted">
          最低 {formatMoney(Math.min(0, ...values), unit)}
        </ThemedText>
      </View>
      <View onLayout={onLayout} style={{ height }}>
        {body}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: Spacing.xs }}>
        <ThemedText type="label" color="textMuted">
          {labelStart ?? ''}
        </ThemedText>
        <ThemedText type="label" color="textMuted">
          {labelEnd ?? ''}
        </ThemedText>
      </View>
    </View>
  );
}
