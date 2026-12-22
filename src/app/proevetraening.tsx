import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Button, Chip, P, Screen, Wrap } from '../../components/ui';
import { coachesLine, DAYS, hold, sessionsForHold } from '../../lib/data';
import { C, F, R } from '../../lib/theme';

// Sender til samme Netlify-formular som hjemmesiden, så klubben og den tilmeldte får de samme mails.
const FORM_URL = 'https://esbjergfightcenter.dk/';

export default function Proevetraening() {
  const params = useLocalSearchParams<{ hold?: string }>();
  const [holdId, setHoldId] = useState<string>(params.hold ?? '');
  const [session, setSession] = useState<string>('');
  const [hvem, setHvem] = useState('Mig selv');
  const [navn, setNavn] = useState('');
  const [telefon, setTelefon] = useState('');
  const [email, setEmail] = useState('');
  const [samtykke, setSamtykke] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error' | 'preview'>('idle');

  const valid = navn.trim() && telefon.trim() && /.+@.+\..+/.test(email) && session && samtykke;

  async function send() {
    if (!valid) return;
    setState('sending');
    if (Platform.OS === 'web') { setTimeout(() => setState('preview'), 500); return; }
    try {
      const body = new URLSearchParams({ 'form-name': 'proevetraening', firma: '', navn, telefon, email, hvem, hold: session, besked: 'Sendt fra appen', samtykke: 'on' }).toString();
      const r = await fetch(FORM_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
      setState(r.ok ? 'done' : 'error');
    } catch { setState('error'); }
  }

  if (state === 'done' || state === 'preview') {
    return (
      <Screen back title="Du er tilmeldt!">
        <Wrap>
          <Ionicons name="checkmark-circle" size={56} color={C.green} />
          <P style={{ marginTop: 12 }}>{state === 'preview' ? 'Testvisning: I den rigtige app sendes tilmeldingen til klubben, og du får en bekræftelse på mail.' : 'Vi har sendt en bekræftelse til din e-mail.'}</P>
          <P muted style={{ marginTop: 12 }}>Husk drikkedunk, gerne et håndklæde og tøj du kan bevæge dig i. Kom gerne 10 minutter før – der er låneudstyr.</P>
          <Button label="Færdig" style={{ marginTop: 24 }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </Wrap>
      </Screen>
    );
  }

  const opts = holdId ? sessionsForHold(holdId).filter((s) => s.level !== 'aftale') : [];
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen back eyebrow="Første uge er gratis" title="Prøvetræning">
        <Wrap>
          <Text style={st.label}>Hvem skal træne?</Text>
          <View style={st.wrap}>{['Mig selv', 'Mit barn', 'Mig og mit barn'].map((x) => <Chip key={x} label={x} active={hvem === x} onPress={() => setHvem(x)} />)}</View>

          <Text style={st.label}>Hvilket hold?</Text>
          <View style={st.wrap}>{hold.map((h) => <Chip key={h.id} label={h.name} active={holdId === h.id} onPress={() => { setHoldId(h.id); setSession(''); }} />)}</View>

          {holdId ? (
            <>
              <Text style={st.label}>Hvilken træning?</Text>
              {opts.map((s) => {
                const v = `${s.title} – ${DAYS[s.day]} ${s.start}`;
                const on = session === v;
                return (
                  <Pressable key={s.id} onPress={() => setSession(v)} accessibilityRole="radio" accessibilityState={{ checked: on }} style={[st.opt, on && st.optOn]}>
                    <Text style={st.optT}>{DAYS[s.day]} {s.start}–{s.end}</Text>
                    <Text style={st.optS}>{s.title} · {coachesLine(s)}</Text>
                  </Pressable>
                );
              })}
            </>
          ) : null}

          <Text style={st.label}>Navn</Text>
          <TextInput style={st.input} value={navn} onChangeText={setNavn} autoComplete="name" textContentType="name" placeholder="Fornavn og efternavn" placeholderTextColor="#666" />
          <Text style={st.label}>Telefon</Text>
          <TextInput style={st.input} value={telefon} onChangeText={setTelefon} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" placeholderTextColor="#666" />
          <Text style={st.label}>E-mail</Text>
          <TextInput style={st.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" placeholderTextColor="#666" />

          <View style={st.consent}>
            <Switch value={samtykke} onValueChange={setSamtykke} trackColor={{ true: C.red, false: '#333' }} thumbColor="#fff" {...({ activeThumbColor: "#fff" } as any)} accessibilityLabel="Samtykke" />
            <Text style={st.consentT}>Jeg accepterer, at Esbjerg Fightcenter bruger mine oplysninger til at kontakte mig om prøvetræning.</Text>
          </View>

          <Button label={state === 'sending' ? 'Sender…' : 'Book prøvetræning'} disabled={!valid || state === 'sending'} onPress={send} style={{ marginTop: 22 }} />
          {state === 'error' ? <P style={{ color: C.redText, marginTop: 10 }}>Der opstod en fejl. Prøv igen, eller skriv til esbjergfightcenter@gmail.com.</P> : null}
        </Wrap>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  label: { fontFamily: F.cond, color: C.muted, fontSize: 14, marginTop: 18, marginBottom: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  input: { minHeight: 50, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, color: C.text, fontFamily: F.body, fontSize: 16, paddingHorizontal: 14, borderRadius: R.btn },
  opt: { padding: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: R.card, marginBottom: 6 },
  optOn: { borderColor: C.red, backgroundColor: '#1d0c0d' },
  optT: { fontFamily: F.bodySemi, color: C.text, fontSize: 15 },
  optS: { fontFamily: F.body, color: C.muted, fontSize: 13, marginTop: 2 },
  consent: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20 },
  consentT: { fontFamily: F.body, color: C.text, fontSize: 14, lineHeight: 20, flex: 1 },
});
