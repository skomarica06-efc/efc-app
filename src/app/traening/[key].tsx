import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { statusLabel } from '../../../components/SessionRow';
import { Bar, Button, Card, Eyebrow, H2, P, Screen, Wrap } from '../../../components/ui';
import { othersBooked, useBooking } from '../../../lib/booking';
import { AGES, coachName, fmtDay, fmtTime, holdById, LEVELS, occurrenceByKey, RULES, trainer } from '../../../lib/data';
import { trainerImg } from '../../../lib/images';
import { C, F } from '../../../lib/theme';

export default function Traening() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const o = occurrenceByKey(String(key));
  const { status, book, cancel, user, canBook } = useBooking();
  const [msg, setMsg] = useState<string | null>(null);
  if (!o) return <Screen back title="Ikke fundet"><Wrap><P muted>Træningen findes ikke.</P></Wrap></Screen>;

  const st = status(o);
  const lab = statusLabel(st);
  const h = holdById(o.session.hold);
  const cb = canBook();
  const isCoach = user?.role === 'traener' && !!user.trainerId && o.session.coaches.includes(user.trainerId);

  let action: React.ReactNode = null;
  if (st.kind === 'open') action = <Button label="Book plads" icon="checkmark" disabled={!cb.ok && !!user} onPress={() => { if (!user) return router.push('/login'); const r = book(o); setMsg(r === 'booked' ? 'Du er booket. Vi minder dig om det 1 time før.' : cb.reason ?? null); }} />;
  else if (st.kind === 'full') action = <Button label="Skriv mig på venteliste" icon="time" kind="dark" disabled={!cb.ok && !!user} onPress={() => { if (!user) return router.push('/login'); const r = book(o); setMsg(r === 'waitlist' ? 'Du er på ventelisten. Får du en plads, får du en besked med det samme.' : cb.reason ?? null); }} />;
  else if (st.kind === 'mine' || st.kind === 'mineWait') action = st.canCancel
    ? <Button label={st.kind === 'mine' ? 'Meld fra' : 'Forlad venteliste'} kind="ghost" onPress={() => { cancel(o); setMsg(st.kind === 'mine' ? 'Du er meldt fra. Pladsen går videre til ventelisten.' : 'Du er fjernet fra ventelisten.'); }} />
    : <P muted>Det er for sent at melde fra ({RULES.cancelHoursBefore} timer før start). Kan du ikke komme, så giv træneren besked.</P>;
  else if (st.kind === 'aftale') action = <P muted>Dette hold er efter aftale med træneren og bookes ikke i appen.</P>;

  const others = othersBooked(o);

  return (
    <Screen back eyebrow={`${fmtDay(o.start)} · ${fmtTime(o.start)}–${fmtTime(o.end)}`} title={o.session.title}>
      <Wrap>
        <View style={s.tags}>
          <Text style={s.tag}>{LEVELS[o.session.level]}</Text>
          <Text style={s.tag}>{AGES[o.session.age]}</Text>
          {h ? <Text style={s.tag}>{h.name}</Text> : null}
        </View>

        <Card style={{ marginTop: 16 }}>
          <Text style={[s.status, { color: lab.color }]}>{lab.text}</Text>
          {(st.kind === 'open' || st.kind === 'mine') ? (
            <View style={{ marginTop: 10 }}>
              <Bar value={st.booked} max={st.cap} />
              <Text style={s.small}>{st.booked} af {st.cap} pladser booket</Text>
            </View>
          ) : null}
          {o.session.note ? <P muted style={{ marginTop: 10, fontSize: 14 }}>{o.session.note}</P> : null}
          {(st.kind === 'open' || st.kind === 'full') && Date.now() > o.start.getTime() - RULES.cancelHoursBefore * 36e5 ? (
            <P muted style={{ fontSize: 13, marginTop: 10 }}>Bemærk: Holdet starter om under {RULES.cancelHoursBefore} timer, så du kan ikke melde fra, når du har booket.</P>
          ) : null}
          <View style={{ marginTop: 16 }}>{action}</View>
          {msg ? <View style={s.msg}><Ionicons name="information-circle" size={18} color={C.text} /><Text style={s.msgT}>{msg}</Text></View> : null}
          {!user && (st.kind === 'open' || st.kind === 'full') ? <P muted style={{ fontSize: 13, marginTop: 10 }}>Du skal være logget ind for at booke.</P> : null}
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

        {isCoach ? (
          <>
            <Eyebrow style={{ marginTop: 26 }}>Kun for træneren</Eyebrow>
            <H2 style={{ marginBottom: 12 }}>Deltagere</H2>
            <Card>
              <Text style={s.name}>{Math.min(RULES.defaultCapacity, others.booked)} booket · {others.waiting} på venteliste</Text>
              <P muted style={{ fontSize: 14, marginTop: 6 }}>Her ser du navnene på dem, der har booket, når serveren er sat op.</P>
              <Button label="Send besked til holdet" icon="megaphone" kind="dark" style={{ marginTop: 14 }} onPress={() => setMsg('Prototype: beskeden sendes som push til alle, der har booket.')} />
              <Button label="Aflys træningen" icon="close-circle" kind="ghost" style={{ marginTop: 10 }} onPress={() => setMsg('Prototype: alle bookede og ventelisten får besked om aflysningen.')} />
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
  msg: { flexDirection: 'row', gap: 8, marginTop: 14, padding: 12, backgroundColor: C.surface2, borderLeftWidth: 3, borderLeftColor: C.red },
  msgT: { fontFamily: F.body, color: C.text, fontSize: 14, flex: 1, lineHeight: 20 },
});
