import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { coachesLine, fmtDay, fmtTime, holdById, LEVELS, Occurrence } from '../lib/data';
import { Status, useBooking } from '../lib/booking';
import { C, F, R } from '../lib/theme';
import { Bar, tap } from './ui';

export function statusLabel(st: Status): { text: string; color: string } {
  switch (st.kind) {
    case 'aftale': return { text: 'Efter aftale', color: C.muted };
    case 'cancelled': return { text: 'Aflyst', color: C.redText };
    case 'done': return { text: 'Afsluttet', color: C.muted };
    case 'notOpen': return { text: `Åbner ${fmtDay(st.opensAt).toLowerCase()} kl. ${fmtTime(st.opensAt)}`, color: C.muted };
    case 'open': return { text: `${st.spotsLeft} ledige pladser`, color: st.spotsLeft <= 5 ? C.amber : C.green };
    case 'full': return { text: st.waiting ? `Fuldt · ${st.waiting} på venteliste` : 'Fuldt · venteliste', color: C.redText };
    case 'mine': return { text: 'Du er booket', color: C.green };
    case 'mineWait': return { text: `Venteliste · nr. ${st.position}`, color: C.amber };
  }
}

export default function SessionRow({ o, showDay }: { o: Occurrence; showDay?: boolean }) {
  const { status, myBookings } = useBooking();
  // På børnehold vises forælderens status for det første barn, der er booket
  const childBooking = o.session.hold === 'boern' ? myBookings.find((b) => b.o.key === o.key && b.childId) : undefined;
  const st = status(o, childBooking?.childId ?? null);
  const lab = statusLabel(st);
  const h = holdById(o.session.hold);
  const mine = st.kind === 'mine' || st.kind === 'mineWait';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${o.session.title}, ${fmtDay(o.start)} ${fmtTime(o.start)}, ${lab.text}`}
      onPress={() => { tap(); router.push(`/traening/${o.key}`); }}
      style={({ pressed }) => [r.row, mine && r.rowMine, (st.kind === 'done' || st.kind === 'cancelled') && { opacity: 0.45 }, pressed && { backgroundColor: C.surface2 }]}
    >
      <View style={r.time}>
        {showDay ? <Text style={r.day}>{fmtDay(o.start)}</Text> : null}
        <Text style={r.t}>{fmtTime(o.start)}</Text>
        <Text style={r.te}>–{fmtTime(o.end)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={r.title} numberOfLines={1}>{o.session.title}</Text>
        <Text style={r.meta} numberOfLines={1}>{coachesLine(o.session)}{h && h.name !== o.session.title ? ` · ${h.name}` : ''}</Text>
        <View style={r.statusRow}>
          {o.session.level === 'alle' ? <Text style={r.beginner}>{LEVELS.alle}</Text> : o.session.level === 'oevede' ? <Text style={r.adv}>{LEVELS.oevede}</Text> : null}
          <Text style={[r.status, { color: lab.color }]}>{lab.text}</Text>
        </View>
        {(st.kind === 'open' || st.kind === 'mine') ? <View style={{ marginTop: 8 }}><Bar value={st.booked} max={st.cap} /></View> : null}
      </View>
      <Ionicons name={mine ? 'checkmark-circle' : 'chevron-forward'} size={mine ? 22 : 18} color={mine ? C.green : C.muted} />
    </Pressable>
  );
}

const r = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 14, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: R.card, marginBottom: 8 },
  rowMine: { borderColor: '#1f5b34', borderLeftWidth: 3, borderLeftColor: C.green },
  time: { width: 58 },
  day: { fontFamily: F.cond, color: C.redText, fontSize: 13 },
  t: { fontFamily: F.display, color: C.text, fontSize: 22, lineHeight: 26 },
  te: { fontFamily: F.body, color: C.muted, fontSize: 13 },
  title: { fontFamily: F.bodySemi, color: C.text, fontSize: 16 },
  meta: { fontFamily: F.body, color: C.muted, fontSize: 14, marginTop: 1 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' },
  status: { fontFamily: F.cond, fontSize: 14 },
  beginner: { fontFamily: F.cond, fontSize: 12, color: C.green, borderWidth: 1, borderColor: '#1f5b34', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 2 },
  adv: { fontFamily: F.cond, fontSize: 12, color: C.muted, borderWidth: 1, borderColor: C.line, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 2 },
});
