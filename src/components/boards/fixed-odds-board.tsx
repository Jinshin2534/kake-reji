import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { SettlementView } from '@/components/settlement-view';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, Field, IconButton, SectionTitle, TextField } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { makeOutcome } from '@/lib/defaults';
import { computeFixedOdds } from '@/lib/fixed-odds';
import { formatMoney, formatSigned, parseAmount } from '@/lib/money';
import type { Session } from '@/lib/types';

export function FixedOddsBoard({
  session,
  update,
}: {
  session: Session;
  update: (updater: (s: Session) => Session) => void;
}) {
  const theme = useTheme();
  const result = computeFixedOdds(session.outcomes, session.bets, session.winningOutcomeId);

  const outcomeName = (id: string) => {
    const idx = session.outcomes.findIndex((o) => o.id === id);
    return session.outcomes[idx]?.name || `選択肢${idx + 1}`;
  };

  const setWinner = (id: string | null) =>
    update((s) => ({ ...s, winningOutcomeId: id, status: id ? 'settled' : 'open' }));

  return (
    <View style={{ gap: Spacing.lg }}>
      {/* 選択肢 + 倍率 */}
      <Card accent="fixed">
        <SectionTitle hint="胴元が各選択肢の倍率（オッズ）を決めます">選択肢とオッズ</SectionTitle>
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
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <TextField
                  value={o.odds != null ? String(o.odds) : ''}
                  placeholder="2.0"
                  keyboardType="decimal-pad"
                  onChangeText={(t) => {
                    const v = parseAmount(t, 0);
                    update((s) => ({
                      ...s,
                      outcomes: s.outcomes.map((x) => (x.id === o.id ? { ...x, odds: v } : x)),
                    }));
                  }}
                  style={{ width: 70, textAlign: 'center' }}
                />
                <ThemedText type="small" color="textMuted">倍</ThemedText>
              </View>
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
          onPress={() => update((s) => ({ ...s, outcomes: [...s.outcomes, makeOutcome('', 2)] }))}
        />
      </Card>

      {/* 賭けの入力 */}
      <Card accent="fixed">
        <SectionTitle hint={`預かり合計 ${formatMoney(result.pool, session.unit)}`}>賭けを記録</SectionTitle>
        <AddBetForm session={session} update={update} />
        {session.bets.length > 0 ? (
          <View style={{ gap: Spacing.xs, marginTop: Spacing.xs }}>
            {session.bets.map((b) => {
              const odds = session.outcomes.find((o) => o.id === b.outcomeId)?.odds ?? 1;
              return (
                <View
                  key={b.id}
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 }}>
                  <View style={{ flexShrink: 1 }}>
                    <ThemedText type="default" numberOfLines={1}>
                      {b.bettor || '（名無し）'}
                    </ThemedText>
                    <ThemedText type="small" color="textMuted">
                      {outcomeName(b.outcomeId)} ・ {odds}倍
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
              );
            })}
          </View>
        ) : null}
      </Card>

      {/* 結果 + 胴元収支 */}
      <Card accent="fixed">
        <SectionTitle hint="行をタップして当たり目を確定">結果</SectionTitle>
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
                  borderColor: isWinner ? theme.fixed : theme.border,
                  backgroundColor: isWinner ? theme.cardAlt : 'transparent',
                  padding: Spacing.md,
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexShrink: 1 }}>
                  <Ionicons
                    name={isWinner ? 'checkmark-circle' : 'ellipse-outline'}
                    size={20}
                    color={isWinner ? theme.fixed : theme.textMuted}
                  />
                  <View style={{ flexShrink: 1 }}>
                    <ThemedText type="smallBold" numberOfLines={1}>
                      {o.name || `選択肢${i + 1}`} ・ {stat?.odds ?? 1}倍
                    </ThemedText>
                    <ThemedText type="small" color="textMuted">
                      賭け {formatMoney(stat?.total ?? 0, session.unit)}
                    </ThemedText>
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <ThemedText type="label" color="textMuted">
                    この目なら胴元
                  </ThemedText>
                  <ThemedText
                    type="mono"
                    color={(stat?.houseIfWin ?? 0) >= 0 ? 'positive' : 'negative'}>
                    {formatSigned(stat?.houseIfWin ?? 0, session.unit)}
                  </ThemedText>
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {result.settled ? (
        <>
          <Card accent={result.houseNet >= 0 ? undefined : 'fixed'}>
            <SectionTitle>確定結果</SectionTitle>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <ThemedText type="heading">胴元の収支</ThemedText>
              <ThemedText type="mono" style={{ fontSize: 20 }} color={result.houseNet >= 0 ? 'positive' : 'negative'}>
                {formatSigned(result.houseNet, session.unit)}
              </ThemedText>
            </View>
            {result.rows.map((r) => (
              <View
                key={r.bettor}
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <ThemedText type="default" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {r.bettor || '（名無し）'}
                </ThemedText>
                <ThemedText type="mono" color={r.net > 0 ? 'positive' : r.net < 0 ? 'negative' : 'textMuted'}>
                  {formatSigned(r.net, session.unit)}
                </ThemedText>
              </View>
            ))}
          </Card>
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
            <Chip key={name} label={name} accent="fixed" selected={bettor === name} onPress={() => setBettor(name)} />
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
              label={`${o.name || `選択肢${i + 1}`} (${o.odds ?? 1}倍)`}
              accent="fixed"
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
          <Button title="追加" icon="add" accent="fixed" onPress={add} disabled={!canAdd} />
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
