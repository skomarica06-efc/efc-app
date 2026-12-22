import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Alert, Platform, StyleSheet, Switch, Text, View } from 'react-native';
import SessionRow from '../../../components/SessionRow';
import { Button, Card, H2, P, Screen, Wrap } from '../../../components/ui';
import { useBooking } from '../../../lib/booking';
import { coachName, holdById, occurrenceByKey } from '../../../lib/data';
import { C, F } from '../../../lib/theme';

const ROLE: Record<string, string> = { medlem: 'Medlem', proeve: 'Prøvetræner', traener: 'Træner' };

function confirm(title: string, msg: string, ok: () => void) {
  if (Platform.OS === 'web') { if (globalThis.confirm?.(`${title}\n\n${msg}`)) ok(); return; }
  Alert.alert(title, msg, [{ text: 'Annuller', style: 'cancel' }, { text: 'Slet', style: 'destructive', onPress: ok }]);
}

export default function Profil() {
  const { user, bookings, favorites, prefs, setPref, logout, deleteAccount, toggleFavorite } = useBooking();
  const now = new Date();
  const mine = useMemo(() => Object.keys(bookings).map(occurrenceByKey).filter((o): o is NonNullable<typeof o> => !!o && o.end > now).sort((a, b) => +a.start - +b.start), [bookings]);

  if (!user) {
    return (
      <Screen eyebrow="Din profil" title="Mig">
        <Wrap>
          <Card>
            <H2 style={{ fontSize: 22 }}>Log ind for at booke</H2>
            <P muted style={{ marginTop: 6 }}>Med en konto kan du booke plads på holdene, komme på venteliste og få besked, når der sker ændringer.</P>
            <Button label="Log ind eller opret konto" onPress={() => router.push('/login')} style={{ marginTop: 16 }} />
          </Card>
        </Wrap>
      </Screen>
    );
  }

  return (
    <Screen eyebrow={ROLE[user.role]} title={user.name.split(' ')[0]}>
      <Wrap>
        <P muted style={{ marginTop: -10 }}>{user.email}{user.role === 'traener' && user.trainerId ? ` · ${coachName(user.trainerId)}` : ''}</P>

        <H2 style={{ marginTop: 24, marginBottom: 12 }}>Mine bookinger</H2>
        {mine.length ? mine.map((o) => <SessionRow key={o.key} o={o} showDay />) : <P muted>Ingen kommende bookinger.</P>}

        <H2 style={{ marginTop: 24, marginBottom: 6 }}>Mine hold</H2>
        <P muted style={{ fontSize: 14, marginBottom: 10 }}>Stjernemarkér hold under "Hold", så vises de på forsiden.</P>
        {favorites.length ? favorites.map((id) => (
          <Card key={id} style={{ marginBottom: 8, flexDirection: 'row', alignItems: 'center' }} onPress={() => router.push(`/hold/${id}`)} label={holdById(id)?.name}>
            <Ionicons name="star" size={18} color={C.amber} />
            <Text style={st.rowT}>{holdById(id)?.name}</Text>
            <Text style={st.remove} onPress={() => toggleFavorite(id)} accessibilityRole="button">Fjern</Text>
          </Card>
        )) : <P muted>Ingen hold valgt endnu.</P>}

        <H2 style={{ marginTop: 24, marginBottom: 12 }}>Beskeder</H2>
        <Card style={{ paddingVertical: 4 }}>
          {([
            ['reminder', 'Påmindelse 1 time før træning'],
            ['cancellations', 'Aflysninger og ændringer'],
            ['news', 'Nyheder og events'],
          ] as const).map(([k, label], i) => (
            <View key={k} style={[st.pref, i > 0 && { borderTopWidth: 1, borderTopColor: C.line }]}>
              <Text style={st.prefT}>{label}</Text>
              <Switch value={prefs[k]} onValueChange={(v) => setPref(k, v)} trackColor={{ true: C.red, false: '#333' }} thumbColor="#fff" {...({ activeThumbColor: "#fff" } as any)} accessibilityLabel={label} />
            </View>
          ))}
        </Card>

        <View style={{ gap: 10, marginTop: 28 }}>
          <Button label="Log ud" kind="dark" onPress={logout} />
          <Text style={st.danger} accessibilityRole="button" onPress={() => confirm('Slet konto', 'Din konto, dine bookinger og pladser på venteliste slettes permanent.', deleteAccount)}>Slet min konto</Text>
        </View>
        <P muted style={{ fontSize: 12, marginTop: 24, textAlign: 'center' }}>Prototype – bookinger gemmes kun på denne telefon, indtil serveren er sat op.</P>
      </Wrap>
    </Screen>
  );
}

const st = StyleSheet.create({
  rowT: { fontFamily: F.bodySemi, color: C.text, fontSize: 16, marginLeft: 10, flex: 1 },
  remove: { fontFamily: F.cond, color: C.muted, fontSize: 14, padding: 4 },
  pref: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  prefT: { fontFamily: F.body, color: C.text, fontSize: 15, flex: 1, paddingRight: 12 },
  danger: { fontFamily: F.cond, color: C.redText, fontSize: 15, textAlign: 'center', padding: 10 },
});
