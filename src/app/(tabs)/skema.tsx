import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import SessionRow from '../../../components/SessionRow';
import { Chip, P, Screen, tap, Wrap } from '../../../components/ui';
import { DAYS, hold, occurrencesOn, RULES, schedIndex } from '../../../lib/data';
import { C, F, R } from '../../../lib/theme';

export default function Skema() {
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return d; }), []);
  const [sel, setSel] = useState(0);
  const [filter, setFilter] = useState<string | null>(null);
  const list = occurrencesOn(days[sel]).filter((o) => !filter || o.session.hold === filter || o.session.also?.includes(filter));

  return (
    <Screen eyebrow="Book træning" title="Skema">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {days.map((d, i) => (
          <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: sel === i }}
            accessibilityLabel={`${DAYS[schedIndex(d)]} ${d.getDate()}`}
            onPress={() => { tap(); setSel(i); }} style={[st.day, sel === i && st.daySel]}>
            <Text style={[st.dayName, sel === i && { color: '#fff' }]}>{i === 0 ? 'I dag' : DAYS[schedIndex(d)].slice(0, 3)}</Text>
            <Text style={st.dayNum}>{d.getDate()}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 }}>
        <Chip label="Alle hold" active={!filter} onPress={() => setFilter(null)} />
        {hold.map((h) => <Chip key={h.id} label={h.name} active={filter === h.id} onPress={() => setFilter(filter === h.id ? null : h.id)} />)}
      </ScrollView>

      <Wrap style={{ marginTop: 10 }}>
        {list.length ? list.map((o) => <SessionRow key={o.key} o={o} />) : <P muted style={{ marginTop: 12 }}>Ingen hold denne dag med det filter.</P>}
        <P muted style={{ fontSize: 13, marginTop: 14, lineHeight: 19 }}>
          Booking åbner {RULES.opensHoursBefore} timer før holdet starter. Du kan melde fra indtil {RULES.cancelHoursBefore} timer før, så pladsen kan gå videre til ventelisten. Hold markeret "Efter aftale" bookes ikke i appen.
        </P>
      </Wrap>
    </Screen>
  );
}

const st = StyleSheet.create({
  day: { width: 62, paddingVertical: 10, alignItems: 'center', backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: R.card },
  daySel: { backgroundColor: C.red, borderColor: C.red },
  dayName: { fontFamily: F.cond, color: C.muted, fontSize: 13 },
  dayNum: { fontFamily: F.display, color: C.text, fontSize: 24, lineHeight: 30 },
});
