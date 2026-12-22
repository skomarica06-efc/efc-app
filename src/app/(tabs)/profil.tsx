import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Platform, RefreshControl, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SessionRow from '../../../components/SessionRow';
import { Button, Card, Eyebrow, H2, P, Screen, Wrap } from '../../../components/ui';
import { useBooking } from '../../../lib/booking';
import { coachName, holdById } from '../../../lib/data';
import { C, F, R } from '../../../lib/theme';

const ROLE: Record<string, string> = { medlem: 'Medlem', proeve: 'Prøvetræner', traener: 'Træner', admin: 'Admin' };

function confirm(title: string, msg: string, okLabel: string, ok: () => void) {
  if (Platform.OS === 'web') { if (globalThis.confirm?.(`${title}\n\n${msg}`)) ok(); return; }
  Alert.alert(title, msg, [{ text: 'Fortryd', style: 'cancel' }, { text: okLabel, style: 'destructive', onPress: ok }]);
}

export default function Profil() {
  const insets = useSafeAreaInsets();
  const b = useBooking();
  const { user, myBookings, favorites, prefs, setPref, logout, deleteAccount, toggleFavorite, children, addChild, removeChild, refresh, loading, trialDaysLeft } = b;
  const [childName, setChildName] = useState('');
  const [childYear, setChildYear] = useState('');
  const [adding, setAdding] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  if (!user) {
    return (
      <Screen eyebrow="Din profil" title="Mig">
        <Wrap>
          <Card>
            <H2 style={{ fontSize: 22 }}>Log ind for at booke</H2>
            <P muted style={{ marginTop: 6 }}>Med en konto kan du booke plads på holdene, komme på venteliste og booke for dine børn.</P>
            <Button label="Log ind eller opret konto" onPress={() => router.push('/login')} style={{ marginTop: 16 }} />
          </Card>
        </Wrap>
      </Screen>
    );
  }

  const year = new Date().getFullYear();
  const yearNum = childYear ? Number(childYear) : null;
  const childOk = childName.trim().length > 1 && (!childYear || (yearNum! >= year - 18 && yearNum! <= year - 2));
  const trial = trialDaysLeft();

  const childNameById = (id: string | null) => (id ? children.find((c) => c.id === id)?.name : null);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40, paddingTop: insets.top + 16 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => refresh()} tintColor={C.text} />}>
      <Wrap>
        {/* Digitalt medlemskort */}
        <View style={st.card} accessible accessibilityLabel={`Medlemskort. ${user.name}. Medlemsnummer ${user.memberNumber}. ${ROLE[user.role]}`}>
          <View style={st.cardStripe} />
          <View style={st.cardTop}>
            <Image source={require('../../../assets/img/logo.png')} style={{ width: 70, height: 44 }} contentFit="contain" />
            <Text style={[st.badge, user.role === 'proeve' && st.badgeTrial]}>{ROLE[user.role]}</Text>
          </View>
          <Text style={st.cardName} numberOfLines={2}>{user.name}</Text>
          <View style={st.cardBottom}>
            <View>
              <Text style={st.cardLabel}>Medlemsnummer</Text>
              <Text style={st.cardNum}>{user.memberNumber}</Text>
            </View>
            {trial !== null ? (
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={st.cardLabel}>Prøveuge</Text>
                <Text style={[st.cardNum, { fontSize: 22, color: C.amber }]}>{trial > 0 ? `${trial} ${trial === 1 ? 'dag' : 'dage'}` : 'Slut'}</Text>
              </View>
            ) : null}
          </View>
        </View>
        <P muted style={{ fontSize: 13, marginTop: 10 }}>{user.email}{user.role === 'traener' && user.trainerId ? ` · ${coachName(user.trainerId)}` : ''}</P>

        <H2 style={{ marginTop: 28, marginBottom: 12 }}>Mine bookinger</H2>
        {myBookings.length ? myBookings.map((m) => (
          <View key={`${m.o.key}${m.childId ?? ''}`}>
            {m.childId ? <Text style={st.forChild}>For {childNameById(m.childId)}</Text> : null}
            <SessionRow o={m.o} showDay />
          </View>
        )) : <P muted>Ingen kommende bookinger.</P>}

        <H2 style={{ marginTop: 28, marginBottom: 6 }}>Mine børn</H2>
        <P muted style={{ fontSize: 14, marginBottom: 12 }}>Børn bookes af en forælder. Tilføj dit barn her, så kan du booke det på børneholdene.</P>
        {children.map((c) => (
          <Card key={c.id} style={{ marginBottom: 8, flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="happy" size={20} color={C.amber} />
            <Text style={st.rowT}>{c.name}{c.birthYear ? <Text style={{ color: C.muted }}>{`  ·  født ${c.birthYear}`}</Text> : null}</Text>
            <Text style={st.remove} accessibilityRole="button"
              onPress={() => confirm('Fjern barn', `${c.name} og barnets bookinger fjernes.`, 'Fjern', async () => setNote((await removeChild(c.id)).message))}>Fjern</Text>
          </Card>
        ))}
        {adding ? (
          <Card>
            <Text style={st.label}>Barnets navn</Text>
            <TextInput style={st.input} value={childName} onChangeText={setChildName} autoCapitalize="words" accessibilityLabel="Barnets navn" />
            <Text style={st.label}>Fødselsår (valgfrit)</Text>
            <TextInput style={st.input} value={childYear} onChangeText={(t) => setChildYear(t.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder={`fx ${year - 8}`} placeholderTextColor="#6b6b6b" accessibilityLabel="Fødselsår" />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <Button label="Gem" disabled={!childOk} style={{ flex: 1 }} onPress={async () => { const r = await addChild(childName, yearNum); setNote(r.message); if (r.ok) { setChildName(''); setChildYear(''); setAdding(false); } }} />
              <Button label="Fortryd" kind="dark" style={{ flex: 1 }} onPress={() => setAdding(false)} />
            </View>
          </Card>
        ) : <Button label="Tilføj barn" icon="person-add" kind="dark" onPress={() => setAdding(true)} />}
        {note ? <P muted style={{ fontSize: 14, marginTop: 10 }}>{note}</P> : null}

        <H2 style={{ marginTop: 28, marginBottom: 6 }}>Mine hold</H2>
        <P muted style={{ fontSize: 14, marginBottom: 10 }}>Stjernemarkér hold under "Hold", så vises de på forsiden.</P>
        {favorites.length ? favorites.map((id) => (
          <Card key={id} style={{ marginBottom: 8, flexDirection: 'row', alignItems: 'center' }} onPress={() => router.push(`/hold/${id}`)} label={holdById(id)?.name}>
            <Ionicons name="star" size={18} color={C.amber} />
            <Text style={st.rowT}>{holdById(id)?.name}</Text>
            <Text style={st.remove} onPress={() => toggleFavorite(id)} accessibilityRole="button">Fjern</Text>
          </Card>
        )) : <P muted>Ingen hold valgt endnu.</P>}

        <H2 style={{ marginTop: 28, marginBottom: 12 }}>Beskeder</H2>
        <Card style={{ paddingVertical: 4 }}>
          {([
            ['reminder', 'Påmindelse før træning'],
            ['cancellations', 'Aflysninger og ændringer'],
            ['news', 'Nyheder og events'],
          ] as const).map(([k, label], i) => (
            <View key={k} style={[st.pref, i > 0 && { borderTopWidth: 1, borderTopColor: C.line }]}>
              <Text style={st.prefT}>{label}</Text>
              <Switch value={prefs[k]} onValueChange={(v) => setPref(k, v)} trackColor={{ true: C.red, false: '#333' }} thumbColor="#fff" accessibilityLabel={label} />
            </View>
          ))}
        </Card>

        <View style={{ gap: 10, marginTop: 28 }}>
          <Button label="Log ud" kind="dark" onPress={logout} />
          <Text style={st.danger} accessibilityRole="button"
            onPress={() => confirm('Slet konto', 'Din konto, dine børn, bookinger og pladser på venteliste slettes permanent. Det kan ikke fortrydes.', 'Slet', async () => { const r = await deleteAccount(); if (!r.ok) setNote(r.message); })}>Slet min konto</Text>
        </View>
        <Eyebrow style={{ textAlign: 'center', marginTop: 24, color: C.muted, fontSize: 12 }}>Esbjerg Fightcenter · Storegade 225</Eyebrow>
      </Wrap>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: '#141414', borderRadius: 10, borderWidth: 1, borderColor: '#2c2c2c', padding: 20, overflow: 'hidden', minHeight: 200 },
  cardStripe: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 5, backgroundColor: C.red },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { fontFamily: F.condBold, color: '#fff', backgroundColor: C.red, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 2, overflow: 'hidden', fontSize: 14, letterSpacing: 0.6, textTransform: 'uppercase' },
  badgeTrial: { backgroundColor: '#5e4a12', color: C.amber },
  cardName: { fontFamily: F.display, color: C.text, fontSize: 34, lineHeight: 40, textTransform: 'uppercase', marginTop: 22 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 14 },
  cardLabel: { fontFamily: F.cond, color: C.muted, fontSize: 13 },
  cardNum: { fontFamily: F.display, color: C.text, fontSize: 30, letterSpacing: 2 },
  forChild: { fontFamily: F.cond, color: C.amber, fontSize: 13, marginBottom: 4 },
  rowT: { fontFamily: F.bodySemi, color: C.text, fontSize: 16, marginLeft: 10, flex: 1 },
  remove: { fontFamily: F.cond, color: C.muted, fontSize: 14, padding: 4 },
  label: { fontFamily: F.cond, color: C.muted, fontSize: 14, marginTop: 6, marginBottom: 8 },
  input: { minHeight: 48, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface2, color: C.text, fontFamily: F.body, fontSize: 16, paddingHorizontal: 12, borderRadius: R.btn, marginBottom: 6 },
  pref: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  prefT: { fontFamily: F.body, color: C.text, fontSize: 15, flex: 1, paddingRight: 12 },
  danger: { fontFamily: F.cond, color: C.redText, fontSize: 15, textAlign: 'center', padding: 10 },
});
