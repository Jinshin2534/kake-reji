import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { SettlementView } from '@/components/settlement-view';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, Divider, Field, IconButton, SectionTitle, Stat, TextField } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { makeOutcome } from '@/lib/defaults';
import { formatMoney, formatOdds, parseAmount } from '@/lib/money';
import { computeParimutuel } from '@/lib/parimutuel';
import type { Session } from '@/lib/types';

export function ParimutuelBoard({
  session,
  update,
}: {
  session: Session;
  update: (updater: (s: Session) => Session) => void;
}) {
  const theme = useTheme();
  const result = computeParimutuel(session.outcomes, session.bets, session.rakePercent, session.winningOutcomeId);

  const outcomeName = (id: string) => {
    const idx = session.outcomes.findIndex((o) => o.id === id);
    return session.outcomes[idx]?.name || `選択肢${idx + 1}`;
  };

  const setWinner = (id: string | null) => {
    update((s) => ({ ...s, winningOutcomeId: id, status: id ? 'settled' : 'open' }));
  };

  return (
    <View style={{ gap: Spacing.lg }}>
      {/* 選択肢 */}
      <Card accent="parimutuel">
        <SectionTitle hint="賭けの対象（例: 1番・2番、勝ち・負け）">選択肢</SectionTitle>
        <View style={{ gap: Spacing.sm }}>
          {session.outcomes.map((o, i) => (
            <View key={o.id} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
              <TextField
                value={o.name}
                placeholder={`選択肢${i + 1}`}
                onChangeText={(name) =>
                  update((s) => ({ ...s, outcomes: s.outcomes.map((x) => (x.id === o.id ? { ...x, name } : x)) }))
                }
                style={{ flex: 1 }}
              />
              <IconButton
                icon="trash-outline"
                color="negative"
                onPress={() =>
                  update((s) => ({
                    ...s,
                    outcomes: s.outcomes.filter((x) => x.id !== o.id),
                    bets: s.bets.filter((b) => b.outcomeId !== o.id),
                    winningOutcomeId: s.winningOutcomeId === o.id ? null : s.winningOutcomeId,
                  }))
                }
              />
            </View>
          ))}
        </View>
        <Button
          title="選択肢を追加"
          icon="add"
          variant="secondary"
          onPress={() => update((s) => ({ ...s, outcomes: [...s.outcomes, makeOutcome('')] }))}
        />
        <Divider />
        <Field label="テラ銭（控除率 %）" hint="胴元の取り分。0 なら賭け金は全額みんなに還元されます。">
          <TextField
            value={String(session.rakePercent)}
            keyboardType="numeric"
            placeholder="0"
            onChangeText={(t) => update((s) => ({ ...s, rakePercent: parseAmount(t, 0) }))}
            style={{ width: 120 }}
          />
        </Field>
      </Card>

      {/* 賭けの入力 */}
      <Card accent="parimutuel">
        <SectionTitle hint={`合計プール ${formatMoney(result.pool, session.unit)}`}>賭けを記録</SectionTitle>
        <AddBetForm session={session} update={update} />
        {session.bets.length > 0 ? (
          <View style={{ gap: Spacing.xs, marginTop: Spacing.xs }}>
            {session.bets.map((b) => (
              <View
                key={b.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 6,
                }}>
                <View style={{ flexShrink: 1 }}>
                  <ThemedText type="default" numberOfLines={1}>
                    {b.bettor || '（名無し）'}
                  </ThemedText>
                  <ThemedText type="small" color="textMuted">
                    {outcomeName(b.outcomeId)}
                  </ThemedText>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                  <ThemedText type="mono">{formatMoney(b.amount, session.unit)}</ThemedText>
                  <IconButton
                    icon="close-circle"
                    color="textMuted"
                    onPress={() => update((s) => ({ ...s, bets: s.bets.filter((x) => x.id !== b.id) }))}
                  />
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </Card>

      {/* オッズ / 結果 */}
      <Card accent="parimutuel">
        <SectionTitle hint="行をタップして当たり目を確定 → 自動で配当・精算">オッズと結果</SectionTitle>
        <View style={{ flexDirection: 'row', gap: Spacing.xl, flexWrap: 'wrap' }}>
          <Stat label="プール" value={formatMoney(result.pool, session.unit)} />
          {session.rakePercent > 0 ? (
            <Stat label="テラ銭" value={formatMoney(result.rake, session.unit)} tone="muted" />
          ) : null}
          <Stat label="配当原資" value={formatMoney(result.distributable, session.unit)} />
        </View>

        <View style={{ gap: Spacing.sm }}>
          {session.outcomes.map((o, i) => {
            const stat = result.outcomes.find((x) => x.outcomeId === o.id);
            const isWinner = session.winningOutcomeId === o.id;
            return (
              <Pressable
                key={o.id}
                onPress={() => setWinner(isWinner ? null : o.id)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderRadius: Radius.md,
                  borderWidth: 1,
                  borderColor: isWinner ? theme.parimutuel : theme.border,
                  backgroundColor: isWinner ? theme.cardAlt : 'transparent',
                  padding: Spacing.md,
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexShrink: 1 }}>
                  <Ionicons
                    name={isWinner ? 'checkmark-circle' : 'ellipse-outline'}
                    size={20}
                    color={isWinner ? theme.parimutuel : theme.textMuted}
                  />
                  <View style={{ flexShrink: 1 }}>
                    <ThemedText type="smallBold" numberOfLines={1}>
                      {o.name || `選択肢${i + 1}`}
                    </ThemedText>
                    <ThemedText type="small" color="textMuted">
                      {formatMoney(stat?.total ?? 0, session.unit)} / {stat?.count ?? 0}口
                    </ThemedText>
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <ThemedText type="label" color="textMuted">
                    オッズ
                  </ThemedText>
                  <ThemedText type="mono" style={{ fontSize: 16 }} color={isWinner ? 'parimutuel' : 'text'}>
                    {formatOdds(stat?.odds ?? null)}
                  </ThemedText>
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* 確定後の配当・精算 */}
      {result.settled ? (
        <>
          {result.refunded ? (
            <Card>
              <View style={{ flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' }}>
                <Ionicons name="information-circle" size={20} color={theme.textSecondary} />
                <ThemedText type="small" color="textSecondary" style={{ flexShrink: 1 }}>
                  当たり該当者がいないため、全員に賭け金を全額返還します（テラ銭なし）。
                </ThemedText>
              </View>
            </Card>
          ) : (
            <Card>
              <SectionTitle>配当</SectionTitle>
              {result.rows.map((r) => (
                <View
                  key={r.bettor}
                  style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <ThemedText type="default" numberOfLines={1} style={{ flexShrink: 1 }}>
                    {r.bettor || '（名無し）'}
                  </ThemedText>
                  <View style={{ flexDirection: 'row', gap: Spacing.md, alignItems: 'baseline' }}>
                    <ThemedText type="small" color="textMuted">
                      払戻 {formatMoney(r.payout, session.unit)}
                    </ThemedText>
                    <ThemedText type="mono" color={r.net > 0 ? 'positive' : r.net < 0 ? 'negative' : 'textMuted'}>
                      {r.net > 0 ? '+' : ''}
                      {formatMoney(r.net, session.unit)}
                    </ThemedText>
                  </View>
                </View>
              ))}
            </Card>
          )}
          {result.parties.length > 0 ? <SettlementView parties={result.parties} unit={session.unit} /> : null}
        </>
      ) : null}
    </View>
  );
}

function AddBetForm({
  session,
  update,
}: {
  session: Session;
  update: (updater: (s: Session) => Session) => void;
}) {
  const [bettor, setBettor] = useState('');
  const [outcomeId, setOutcomeId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');

  const knownBettors = uniqueBettors(session.bets);
  const amt = parseAmount(amount, 0);
  const canAdd = bettor.trim() !== '' && outcomeId != null && amt > 0;

  const add = () => {
    if (!canAdd || outcomeId == null) return;
    update((s) => ({
      ...s,
      bets: [
        ...s.bets,
        { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, bettor: bettor.trim(), outcomeId, amount: amt },
      ],
    }));
    setAmount('');
  };

  return (
    <View style={{ gap: Spacing.sm }}>
      {knownBettors.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs }}>
          {knownBettors.map((name) => (
            <Chip key={name} label={name} accent="parimutuel" selected={bettor === name} onPress={() => setBettor(name)} />
          ))}
        </View>
      ) : null}
      <Field label="だれが">
        <TextField value={bettor} placeholder="名前" onChangeText={setBettor} />
      </Field>
      <Field label="どれに">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs }}>
          {session.outcomes.map((o, i) => (
            <Chip
              key={o.id}
              label={o.name || `選択肢${i + 1}`}
              accent="parimutuel"
              selected={outcomeId === o.id}
              onPress={() => setOutcomeId(o.id)}
            />
          ))}
        </View>
      </Field>
      <Field label={`いくら（${session.unit}）`}>
        <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
          <TextField
            value={amount}
            placeholder="0"
            keyboardType="numeric"
            onChangeText={setAmount}
            style={{ flex: 1 }}
            onSubmitEditing={add}
          />
          <Button title="追加" icon="add" accent="parimutuel" onPress={add} disabled={!canAdd} />
        </View>
      </Field>
    </View>
  );
}

function uniqueBettors(bets: Session['bets']): string[] {
  const seen: string[] = [];
  for (const b of bets) if (b.bettor && !seen.includes(b.bettor)) seen.push(b.bettor);
  return seen;
}
