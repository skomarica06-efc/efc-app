import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, P, Screen, Wrap } from '../../components/ui';
import { useBooking } from '../../lib/booking';
import { C, F, R } from '../../lib/theme';

// Login med engangskode på e-mail. Ingen adgangskode at huske.
// Nye brugere oprettes automatisk som prøvetræner (7 dage). En admin gør dem til medlem.
export default function Login() {
  const { sendCode, verifyCode } = useBooking();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const codeRef = useRef<any>(null);

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const codeOk = /^\d{6,8}$/.test(code.trim());

  const onSend = async () => {
    setBusy(true); setMsg(null);
    const r = await sendCode(email, name);
    setBusy(false);
    setMsg({ text: r.message, error: !r.ok });
    if (r.ok) { setStep('code'); setTimeout(() => codeRef.current?.focus(), 300); }
  };
  const onVerify = async () => {
    setBusy(true); setMsg(null);
    const r = await verifyCode(email, code, name);
    setBusy(false);
    if (!r.ok) return setMsg({ text: r.message, error: true });
    router.canGoBack() ? router.back() : router.replace('/');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen back eyebrow="Esbjerg Fightcenter" title={step === 'email' ? 'Log ind' : 'Tjek din mail'}>
        <Wrap>
          {step === 'email' ? (
            <>
              <P muted>Skriv din e-mail, så sender vi dig en kode. Er du ny, bliver din konto oprettet, og du får en gratis prøveuge.</P>
              <Text style={st.label}>Fulde navn</Text>
              <TextInput style={st.input} value={name} onChangeText={setName} autoComplete="name" textContentType="name" returnKeyType="next" accessibilityLabel="Fulde navn" />
              <Text style={st.hint}>Bruges, så træneren ved, hvem der kommer. Kan springes over, hvis du allerede har en konto.</Text>
              <Text style={st.label}>E-mail</Text>
              <TextInput style={st.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" returnKeyType="send" onSubmitEditing={() => emailOk && !busy && onSend()} accessibilityLabel="E-mail" />
              <Button label={busy ? 'Sender…' : 'Send kode'} icon="mail" disabled={!emailOk || busy} style={{ marginTop: 22 }} onPress={onSend} />
            </>
          ) : (
            <>
              <P muted>Vi har sendt en kode til <Text style={{ color: C.text }}>{email.trim()}</Text>. Skriv den her. Kan du ikke finde mailen, så kig i spam.</P>
              <TextInput
                ref={codeRef} style={[st.input, st.code]} value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 8))}
                keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={8}
                returnKeyType="done" onSubmitEditing={() => codeOk && !busy && onVerify()} accessibilityLabel="Kode fra e-mail"
              />
              <Button label={busy ? 'Tjekker…' : 'Log ind'} icon="log-in" disabled={!codeOk || busy} style={{ marginTop: 22 }} onPress={onVerify} />
              <View style={st.row}>
                <Text style={st.link} accessibilityRole="button" onPress={() => { setStep('email'); setCode(''); setMsg(null); }}>Ret e-mail</Text>
                <Text style={st.link} accessibilityRole="button" onPress={() => !busy && onSend()}>Send ny kode</Text>
              </View>
            </>
          )}
          {busy ? <ActivityIndicator color={C.text} style={{ marginTop: 16 }} /> : null}
          {msg ? (
            <View style={[st.msg, msg.error && { borderLeftColor: C.amber }]}>
              <Ionicons name={msg.error ? 'alert-circle' : 'checkmark-circle'} size={18} color={msg.error ? C.amber : C.green} />
              <Text style={st.msgT}>{msg.text}</Text>
            </View>
          ) : null}
        </Wrap>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  label: { fontFamily: F.cond, color: C.muted, fontSize: 14, marginTop: 18, marginBottom: 8 },
  hint: { fontFamily: F.body, color: C.muted, fontSize: 12, marginTop: 6, lineHeight: 17 },
  input: { minHeight: 52, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, color: C.text, fontFamily: F.body, fontSize: 16, paddingHorizontal: 14, borderRadius: R.btn },
  code: { marginTop: 22, fontFamily: F.display, fontSize: 34, letterSpacing: 10, textAlign: 'center', minHeight: 70 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  link: { fontFamily: F.cond, color: C.text, fontSize: 15, padding: 6, textDecorationLine: 'underline' },
  msg: { flexDirection: 'row', gap: 8, marginTop: 16, padding: 12, backgroundColor: C.surface2, borderLeftWidth: 3, borderLeftColor: C.green },
  msgT: { fontFamily: F.body, color: C.text, fontSize: 14, flex: 1, lineHeight: 20 },
});
