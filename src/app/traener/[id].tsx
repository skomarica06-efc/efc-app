import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import SessionRow from '../../../components/SessionRow';
import { H2, P, Screen, Wrap } from '../../../components/ui';
import { trainer, upcoming } from '../../../lib/data';
import { trainerImg } from '../../../lib/images';
import { C, F } from '../../../lib/theme';

export default function TraenerDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = trainer(String(id));
  const next = useMemo(() => upcoming(7).filter((o) => o.session.coaches.includes(String(id))), [id]);
  if (!t) return <Screen back title="Ikke fundet"><Wrap><P muted>Træneren findes ikke.</P></Wrap></Screen>;
  const bio: string[] = Array.isArray(t.bio) ? t.bio : [];
  const merits: string[] = Array.isArray((t as any).merits) ? (t as any).merits : [];
  return (
    <Screen back eyebrow={t.role} title={t.name}>
      <Wrap>
        {trainerImg[t.id] ? <Image source={trainerImg[t.id]} style={st.img} contentFit="cover" contentPosition="top" accessibilityLabel={t.name} /> : null}
        {t.highlight ? <Text style={st.hl}>{t.highlight}</Text> : null}
        <View style={st.tags}>{t.disciplines.map((d) => <Text key={d} style={st.tag}>{d}</Text>)}</View>
        {bio.map((b, i) => <P key={i} style={{ marginTop: 12 }}>{b}</P>)}
        {merits.length ? (<><H2 style={{ marginTop: 24, marginBottom: 8 }}>Meritter</H2>{merits.map((m, i) => <P key={i} muted style={{ marginTop: 4 }}>· {m}</P>)}</>) : null}
        <H2 style={{ marginTop: 26, marginBottom: 12 }}>Træner de næste 7 dage</H2>
        {next.length ? next.map((o) => <SessionRow key={o.key} o={o} showDay />) : <P muted>Ingen hold de næste 7 dage.</P>}
      </Wrap>
    </Screen>
  );
}

const st = StyleSheet.create({
  img: { width: '100%', aspectRatio: 4 / 5, borderRadius: 4, backgroundColor: C.surface2 },
  hl: { fontFamily: F.condBold, color: C.redText, fontSize: 18, marginTop: 14 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  tag: { fontFamily: F.cond, color: C.text, fontSize: 13, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface2, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 2 },
});
