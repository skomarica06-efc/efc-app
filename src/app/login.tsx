import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Chip, P, Screen, Wrap } from '../../components/ui';
import { Role, useBooking } from '../../lib/booking';
import { traenere } from '../../lib/data';
import { C, F, R } from '../../lib/theme';

// PROTOTYPE-LOGIN. Den rigtige version: e-mail med engangskode + "Log ind med Apple" via backend.
export default function Login() {
  const { login } = useBooking();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('medlem');
  const [trainerId, setTrainerId] = useState<string>('');
  const ok = name.trim() && /.+@.+\..+/.test(email) && (role !== 'traener' || trainerId);

  return (
    <Screen back eyebrow="Esbjerg Fightcenter" title="Log ind">
      <Wrap>
        <P muted>I den færdige app logger du ind med en kode, der sendes til din e-mail, eller med "Log ind med Apple".</P>
        <Text style={st.label}>Navn</Text>
        <TextInput style={st.input} value={name} onChangeText={setName} placeholderTextColor="#666" autoComplete="name" />
        <Text style={st.label}>E-mail</Text>
        <TextInput style={st.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholderTextColor="#666" />

        <View style={st.demo}>
          <Text style={st.demoT}>Kun i prototypen: prøv appen som</Text>
          <View style={st.wrap}>
            <Chip label="Medlem" active={role === 'medlem'} onPress={() => setRole('medlem')} />
            <Chip label="Prøvetræner" active={role === 'proeve'} onPress={() => setRole('proeve')} />
            <Chip label="Træner" active={role === 'traener'} onPress={() => setRole('traener')} />
          </View>
          {role === 'traener' ? (
            <>
              <Text style={[st.label, { marginTop: 8 }]}>Hvilken træner?</Text>
              <View style={st.wrap}>{traenere.map((t) => <Chip key={t.id} label={t.name.split(' ')[0]} active={trainerId === t.id} onPress={() => setTrainerId(t.id)} />)}</View>
            </>
          ) : null}
        </View>

        <Button label="Fortsæt" disabled={!ok} style={{ marginTop: 20 }} onPress={() => { login({ name: name.trim(), email: email.trim(), role, trainerId: role === 'traener' ? trainerId : undefined }); router.canGoBack() ? router.back() : router.replace('/'); }} />
      </Wrap>
    </Screen>
  );
}

const st = StyleSheet.create({
  label: { fontFamily: F.cond, color: C.muted, fontSize: 14, marginTop: 18, marginBottom: 8 },
  input: { minHeight: 50, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, color: C.text, fontFamily: F.body, fontSize: 16, paddingHorizontal: 14, borderRadius: R.btn },
  demo: { marginTop: 22, padding: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: '#3a3a3a', borderRadius: R.card },
  demoT: { fontFamily: F.cond, color: C.amber, fontSize: 14, marginBottom: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
