import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { statusLabel } from '../../../components/SessionRow';
import { Bar, Button, Card, Eyebrow, H2, P, Screen, Wrap } from '../../../components/ui';
import { Participant, Status, useBooking } from '../../../lib/booking';
import { AGES, coachName, fmtDay, fmtTime, holdById, LEVELS, occurrenceByKey, RULES, trainer } from '../../../lib/data';
import { trainerImg } from '../../../lib/images';
import { C, F, R } from '../../../lib/theme';

function ask(title: string, msg: string, okLabel: string, ok: () => void) {
  if (Platform.OS === 'web') { if (globalThis.confirm?.(`${title}\n\n${msg}`)) ok(); return; }
  Alert.alert(title, msg, [{ text: 'Fortryd', style: 'cancel' }, { text: okLabel, style: 'destructive', onPress: ok }]);
}

export default function Traening() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const o = occurrenceByKey(String(key));
  const { status, book, cancel, user, canBook, children, canManage, participants, cancelClass } = useBooking();
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [list, setList] = useState<Participant[] | null>(null);
  const [listErr, setListErr] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const manage = !!o && canManage(o);
  const loadList = useCallback(() => {
    if (!o || !manage) return;
    setListErr(null);
    participants(o).then(setList).catch((e) => setListErr(e.message));
  }, [o?.key, manage, participants]);
  useEffect(() => { loadList(); }, [loadList]);

  if (!o) return <Screen back title="Ikke fundet"><Wrap><P muted>Træningen findes ikke.</P></Wrap></Screen>;

  const isKids = o.session.hold === 'boern';
  const h = holdById(o.session.hold);
  const cb = canBook();
  const base = status(o, null);
  const lateWarn = Date.now() > o.start.getTime() - RULES.cancelHoursBefore * 36e5;

  const run = async (id: string, fn: () => Promise<{ ok: boolean; message: string }>) => {
    setBusy(id); setMsg(null);
    const r = await fn();
    setBusy(null); setMsg({ text: r.message, error: !r.ok });
    loadList();
  };

  // Knap for én person (dig selv eller et barn)
  const actionFor = (st: Status, childId: string | null, who?: string): React.ReactNode => {
    const id = childId ?? 'me';
    const label = (t: string) => (who ? `${t} – ${who}` : t);
    if (!user && (st.kind === 'open' || st.kind === 'full')) return <Button label="Log ind for at booke" icon="log-in" onPress={() => router.push('/login')} />;
    if (st.kind === 'open') return <Button label={busy === id ? 'Booker…' : label('Book plads')} icon="checkmark" disabled={!cb.ok || !!busy} onPress={() => run(id, () => book(o, childId))} />;
    if (st.kind === 'full') return <Button label={busy === id ? 'Skriver op…' : label('Skriv på venteliste')} icon="time" kind="dark" disabled={!cb.ok || !!busy} onPress={() => run(id, () => book(o, childId))} />;
    if (st.kind === 'mine' || st.kind === 'mineWait') {
      const doCancel = () => run(id, () => cancel(o, childId));
      const t = st.kind === 'mine' ? label('Meld fra') : label('Forlad venteliste');
      return <Button label={busy === id ? 'Melder fra…' : t} kind="ghost" disabled={!!busy}
        onPress={() => st.kind === 'mine' && st.late
          ? ask('Sen afmelding', `Træningen starter om under ${RULES.cancelHoursBefore} timer. Du kan godt melde fra, men træneren kan se, at det var sent.`, 'Meld fra', doCancel)
          : doCancel()} />;
    }
    return null;
  };

  const lab = statusLabel(base);
  let body: React.ReactNode;
  if (base.kind === 'aftale') body = <P muted>Dette hold er efter aftale med træneren og bookes ikke i appen.</P>;
  else if (base.kind === 'cancelled') body = <P muted>Træningen er aflyst. Se skemaet for andre træninger.</P>;
  else if (base.kind === 'done') body = <P muted>Træningen er afsluttet.</P>;
  else if (base.kind === 'notOpen') body = <P muted>Du kan booke fra {fmtDay(base.opensAt).toLowerCase()} kl. {fmtTime(base.opensAt)} ({RULES.opensHoursBefore} timer før start).</P>;
  else if (isKids) {
    body = !user ? actionFor(base, null) : children.length === 0 ? (
      <>
        <P muted>Børn bookes af en forælder. Tilføj dit barn under "Mig", så kan du booke herfra.</P>
        <Button label="Tilføj barn" icon="person-add" kind="dark" style={{ marginTop: 12 }} onPress={() => router.push('/(tabs)/profil')} />
      </>
    ) : (
      <View style={{ gap: 12 }}>
        {children.map((c) => {
          const cs = status(o, c.id);
          const cl = statusLabel(cs);
          return (
            <View key={c.id} style={s.childRow}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text style={s.name}>{c.name}</Text>
                <Text style={[s.small, { marginTop: 0, color: cl.color }]}>{cl.text}</Text>
              </View>
              {actionFor(cs, c.id, c.name.split(' ')[0])}
            </View>
          );
        })}
      </View>
    );
  } else body = actionFor(base, null);

  const cap = base.kind === 'open' || base.kind === 'mine' ? base : null;

  return (
    <Screen back eyebrow={`${fmtDay(o.start)} · ${fmtTime(o.start)}–${fmtTime(o.end)}`} title={o.session.title}>
      <Wrap>
        <View style={s.tags}>
          <Text style={s.tag}>{LEVELS[o.session.level]}</Text>
          <Text style={s.tag}>{AGES[o.session.age]}</Text>
          {h ? <Text style={s.tag}>{h.name}</Text> : null}
        </View>

        <Card style={{ marginTop: 16 }}>
          {!isKids || !user ? <Text style={[s.status, { color: lab.color }]}>{lab.text}</Text> : null}
          {cap ? (
            <View style={{ marginTop: 10, marginBottom: 4 }}>
              <Bar value={cap.booked} max={cap.cap} />
              <Text style={s.small}>{cap.booked} af {cap.cap} pladser booket</Text>
            </View>
          ) : null}
          {o.session.note ? <P muted style={{ marginTop: 10, fontSize: 14 }}>{o.session.note}</P> : null}
          {user && !cb.ok && (base.kind === 'open' || base.kind === 'full') ? <P style={{ marginTop: 10, fontSize: 14, color: C.amber }}>{cb.reason}</P> : null}
          <View style={{ marginTop: 16 }}>{body}</View>
          {(base.kind === 'open' || base.kind === 'full') && lateWarn ? (
            <P muted style={{ fontSize: 13, marginTop: 10 }}>Træningen starter om under {RULES.cancelHoursBefore} timer. Melder du fra efter booking, vises det som sen afmelding.</P>
          ) : null}
          {msg ? <View style={[s.msg, msg.error && { borderLeftColor: C.amber }]}><Ionicons name={msg.error ? 'alert-circle' : 'information-circle'} size={18} color={msg.error ? C.amber : C.text} /><Text style={s.msgT}>{msg.text}</Text></View> : null}
        </Card>

        <H2 style={{ marginTop: 26, marginBottom: 12 }}>{o.session.coaches.length > 1 ? 'Trænere' : 'Træner'}</H2>
        {o.session.coaches.map((id) => {
          const t = trainer(id);
          return (
            <Card key={id} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }} onPress={t ? () => router.push(`/traener/${id}`) : undefined} label={coachName(id)}>
              {trainerImg[id] ? <Image source={trainerImg[id]} style={s.avatar} contentFit="cover" /> : <View style={[s.avatar, { alignItems: 'center', justifyContent: 'center' }]}><Ionicons name="person" size={22} color={C.muted} /></View>}
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={s.name}>{coachName(id)}</Text>
                {t ? <Text style={s.small}>{t.role}</Text> : null}
              </View>
              {t ? <Ionicons name="chevron-forward" size={18} color={C.muted} /> : null}
            </Card>
          );
        })}

        {manage ? (
          <>
            <Eyebrow style={{ marginTop: 26 }}>{user?.role === 'admin' ? 'Kun for admin og træner' : 'Kun for træneren'}</Eyebrow>
            <H2 style={{ marginBottom: 12 }}>Deltagere</H2>
            <Card>
              {listErr ? <P muted>{listErr}</P> : !list ? <ActivityIndicator color={C.text} /> : (
                <>
                  <Text style={s.name}>
                    {list.filter((p) => p.status === 'booked').length} booket · {list.filter((p) => p.status === 'waitlist').length} på venteliste
                  </Text>
                  {list.length === 0 ? <P muted style={{ fontSize: 14, marginTop: 6 }}>Ingen har booket endnu.</P> : null}
                  {(['booked', 'waitlist', 'late_cancel'] as const).map((group) => {
                    const g = list.filter((p) => p.status === group);
                    if (!g.length) return null;
                    const title = group === 'booked' ? 'Kommer' : group === 'waitlist' ? 'Venteliste' : 'Sen afmelding';
                    return (
                      <View key={group} style={{ marginTop: 14 }}>
                        <Text style={[s.groupT, group === 'late_cancel' && { color: C.amber }]}>{title}</Text>
                        {g.map((p, i) => (
                          <View key={`${group}${i}`} style={s.pRow}>
                            <Text style={s.pNum}>{i + 1}</Text>
                            <Text style={s.pName}>{p.name}</Text>
                            {p.isChild ? <Text style={s.kid}>Barn</Text> : null}
                          </View>
                        ))}
                      </View>
                    );
                  })}
                </>
              )}
              {base.kind !== 'cancelled' && base.kind !== 'done' && base.kind !== 'aftale' ? (
                <View style={{ marginTop: 18 }}>
                  <Text style={s.groupT}>Aflys træningen</Text>
                  <TextInput style={s.input} value={reason} onChangeText={setReason} placeholder="Årsag (valgfri), fx sygdom" placeholderTextColor="#6b6b6b" accessibilityLabel="Årsag til aflysning" />
                  <Button label={busy === 'cancelClass' ? 'Aflyser…' : 'Aflys træningen'} icon="close-circle" kind="ghost" disabled={!!busy} style={{ marginTop: 10 }}
                    onPress={() => ask('Aflys træning', `${o.session.title} ${fmtDay(o.start).toLowerCase()} kl. ${fmtTime(o.start)} aflyses for alle.`, 'Aflys', () => run('cancelClass', () => cancelClass(o, reason)))} />
                </View>
              ) : null}
            </Card>
          </>
        ) : null}
      </Wrap>
    </Screen>
  );
}

const s = StyleSheet.create({
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { fontFamily: F.cond, color: C.text, fontSize: 13, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface2, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 2 },
  status: { fontFamily: F.condBold, fontSize: 20, letterSpacing: 0.3 },
  small: { fontFamily: F.body, color: C.muted, fontSize: 13, marginTop: 6 },
  name: { fontFamily: F.bodySemi, color: C.text, fontSize: 16 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.surface2 },
  childRow: { padding: 12, borderWidth: 1, borderColor: C.line, borderRadius: R.card, backgroundColor: C.surface2 },
  msg: { flexDirection: 'row', gap: 8, marginTop: 14, padding: 12, backgroundColor: C.surface2, borderLeftWidth: 3, borderLeftColor: C.red },
  msgT: { fontFamily: F.body, color: C.text, fontSize: 14, flex: 1, lineHeight: 20 },
  groupT: { fontFamily: F.cond, color: C.muted, fontSize: 14, marginBottom: 6 },
  pRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line },
  pNum: { fontFamily: F.cond, color: C.muted, fontSize: 14, width: 26 },
  pName: { fontFamily: F.body, color: C.text, fontSize: 15, flex: 1 },
  kid: { fontFamily: F.cond, color: C.amber, fontSize: 12, borderWidth: 1, borderColor: '#5e4a12', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 2 },
  input: { minHeight: 48, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface2, color: C.text, fontFamily: F.body, fontSize: 15, paddingHorizontal: 12, borderRadius: R.btn },
});
