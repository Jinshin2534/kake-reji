import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { SettlementView } from '@/components/settlement-view';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, Field, IconButton, SectionTitle, Segmented, Stat, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { applyMahjongVariant, makePlayer, resetPlayersForKind, type MahjongVariant } from '@/lib/defaults';
import { formatMoney, formatSigned, parseAmount, parseSignedInt } from '@/lib/money';
import { computeScore, UMA_PRESETS, UMA_PRESETS_SANMA } from '@/lib/score';
import type { ScoreKind, Session } from '@/lib/types';

const RANK_LABEL = ['1位', '2位', '3位', '4位', '5位', '6位'];

export function ScoreBoard({
  session,
  update,
}: {
  session: Session;
  update: (updater: (s: Session) => Session) => void;
}) {
  const theme = useTheme();
  const result = computeScore(session.scoreKind, session.players, session.mahjong, session.points);
  const isMahjong = session.scoreKind === 'mahjong';
  const variant: MahjongVariant = session.players.length === 3 ? 'sanma' : 'yonma';
  const umaPresets = variant === 'sanma' ? UMA_PRESETS_SANMA : UMA_PRESETS;

  const switchKind = (kind: ScoreKind) =>
    update((s) => ({ ...s, scoreKind: kind, players: resetPlayersForKind(s.players, kind, s.mahjong) }));

  const setVariant = (v: MahjongVariant) =>
    update((s) => ({ ...s, ...applyMahjongVariant(s.players, v) }));

  return (
    <View style={{ gap: Spacing.lg }}>
      <Segmented<ScoreKind>
        accent="score"
        value={session.scoreKind}
        onChange={switchKind}
        options={[
          { value: 'mahjong', label: '麻雀' },
          { value: 'points', label: 'ポイント / チップ' },
        ]}
      />

      {/* 設定 */}
      <Card accent="score">
        <SectionTitle hint={isMahjong ? 'ウマ・オカと点数→金額のレート' : '点数（チップ）→金額のレート'}>
          設定
        </SectionTitle>
        {isMahjong ? (
          <>
            <Field label="人数">
              <Segmented<MahjongVariant>
                accent="score"
                value={variant}
                onChange={setVariant}
                options={[
                  { value: 'yonma', label: '四人麻雀' },
                  { value: 'sanma', label: '三人麻雀' },
                ]}
              />
            </Field>
            <View style={{ flexDirection: 'row', gap: Spacing.md, flexWrap: 'wrap' }}>
              <Field label="配給原点" style={{ flex: 1, minWidth: 120 }}>
                <TextField
                  value={String(session.mahjong.startPoints)}
                  keyboardType="numeric"
                  onChangeText={(t) =>
                    update((s) => ({ ...s, mahjong: { ...s.mahjong, startPoints: parseAmount(t, 0) } }))
                  }
                />
              </Field>
              <Field label="返し点" style={{ flex: 1, minWidth: 120 }}>
                <TextField
                  value={String(session.mahjong.returnPoints)}
                  keyboardType="numeric"
                  onChangeText={(t) =>
                    update((s) => ({ ...s, mahjong: { ...s.mahjong, returnPoints: parseAmount(t, 0) } }))
                  }
                />
              </Field>
            </View>
            <Field label="ウマ（千点）" hint={`現在: ${session.mahjong.uma.join(' / ')}`}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs }}>
                {umaPresets.map((p) => (
                  <Chip
                    key={p.label}
                    label={p.label}
                    accent="score"
                    selected={p.uma.join(',') === session.mahjong.uma.join(',')}
                    onPress={() => update((s) => ({ ...s, mahjong: { ...s.mahjong, uma: [...p.uma] } }))}
                  />
                ))}
              </View>
            </Field>
            <Field label="レート（1000点 = ◯円）">
              <TextField
                value={String(session.mahjong.yenPer1000)}
                keyboardType="numeric"
                onChangeText={(t) =>
                  update((s) => ({ ...s, mahjong: { ...s.mahjong, yenPer1000: parseAmount(t, 0) } }))
                }
                style={{ width: 140 }}
              />
            </Field>
          </>
        ) : (
          <Field label="レート（1点 = ◯円）">
            <TextField
              value={String(session.points.yenPerPoint)}
              keyboardType="decimal-pad"
              onChangeText={(t) => update((s) => ({ ...s, points: { yenPerPoint: parseAmount(t, 0) } }))}
              style={{ width: 140 }}
            />
          </Field>
        )}
      </Card>

      {/* 参加者と点数 */}
      <Card accent="score">
        <SectionTitle hint={isMahjong ? '名前と最終持ち点を入力' : '名前と点数（プラス/マイナス）を入力'}>
          参加者
        </SectionTitle>
        <View style={{ gap: Spacing.sm }}>
          {session.players.map((p, i) => (
            <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
              <TextField
                value={p.name}
                placeholder={`プレイヤー${i + 1}`}
                onChangeText={(name) =>
                  update((s) => ({ ...s, players: s.players.map((x) => (x.id === p.id ? { ...x, name } : x)) }))
                }
                style={{ flex: 1 }}
              />
              <TextField
                value={String(p.value)}
                keyboardType="numbers-and-punctuation"
                onChangeText={(t) =>
                  update((s) => ({
                    ...s,
                    players: s.players.map((x) => (x.id === p.id ? { ...x, value: parseSignedInt(t, 0) } : x)),
                  }))
                }
                style={{ width: 96, textAlign: 'right' }}
              />
              {session.players.length > 2 ? (
                <IconButton
                  icon="trash-outline"
                  color="negative"
                  onPress={() => update((s) => ({ ...s, players: s.players.filter((x) => x.id !== p.id) }))}
                />
              ) : null}
            </View>
          ))}
        </View>
        <Button
          title="参加者を追加"
          icon="person-add"
          variant="secondary"
          onPress={() =>
            update((s) => ({
              ...s,
              players: [...s.players, makePlayer('', isMahjong ? s.mahjong.startPoints : 0)],
            }))
          }
        />
        <View style={{ flexDirection: 'row', gap: Spacing.xl, marginTop: Spacing.xs }}>
          <Stat
            label={isMahjong ? '持ち点合計' : '点数合計'}
            value={String(result.sumValue)}
            tone={
              isMahjong
                ? result.sumValue === session.mahjong.startPoints * session.players.length
                  ? 'positive'
                  : 'negative'
                : result.sumValue === 0
                  ? 'positive'
                  : 'negative'
            }
          />
        </View>
      </Card>

      {/* 警告 */}
      {result.warnings.map((w, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start', paddingHorizontal: 4 }}>
          <Ionicons name="warning-outline" size={16} color={theme.negative} style={{ marginTop: 2 }} />
          <ThemedText type="small" color="negative" style={{ flexShrink: 1 }}>
            {w}
          </ThemedText>
        </View>
      ))}

      {/* 結果 */}
      <Card accent="score">
        <SectionTitle>結果</SectionTitle>
        {result.rows
          .slice()
          .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
          .map((r) => (
            <View
              key={r.id}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexShrink: 1 }}>
                {isMahjong && r.rank ? (
                  <ThemedText type="smallBold" color="score" style={{ width: 34 }}>
                    {RANK_LABEL[r.rank - 1] ?? `${r.rank}位`}
                  </ThemedText>
                ) : null}
                <View style={{ flexShrink: 1 }}>
                  <ThemedText type="default" numberOfLines={1}>
                    {r.name || '（名無し）'}
                  </ThemedText>
                  <ThemedText type="small" color="textMuted">
                    {isMahjong ? `${r.value} 点 ・ ${r.score! > 0 ? '+' : ''}${r.score}` : `${r.value} 点`}
                  </ThemedText>
                </View>
              </View>
              <ThemedText type="mono" color={r.money > 0 ? 'positive' : r.money < 0 ? 'negative' : 'textMuted'}>
                {formatSigned(r.money, session.unit)}
              </ThemedText>
            </View>
          ))}
      </Card>

      {result.parties.some((p) => p.net !== 0) ? (
        <SettlementView parties={result.parties} unit={session.unit} />
      ) : null}

      <View style={{ alignItems: 'center', paddingBottom: Spacing.sm }}>
        <ThemedText type="small" color="textMuted">
          総やりとり額の目安: {formatMoney(result.rows.reduce((a, r) => a + Math.max(0, r.money), 0), session.unit)}
        </ThemedText>
      </View>
    </View>
  );
}
