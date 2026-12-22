import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradientFallback } from '../../../components/Gradient';
import SessionRow from '../../../components/SessionRow';
import { Button, Card, H2, P, tap, Wrap } from '../../../components/ui';
import { useBooking } from '../../../lib/booking';
import { coachName, holdById, sessionsForHold, trainer, upcoming } from '../../../lib/data';
import { holdImg, trainerImg } from '../../../lib/images';
import { C, F } from '../../../lib/theme';

export default function HoldDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const h = holdById(String(id));
  const insets = useSafeAreaInsets();
  const { favorites, toggleFavorite } = useBooking();
  const next = useMemo(() => upcoming(7).filter((o) => o.session.hold === id || o.session.also?.includes(String(id))).slice(0, 6), [id]);
  const coaches = useMemo(() => Array.from(new Set(sessionsForHold(String(id)).flatMap((s) => s.coaches))), [id]);
  if (!h) return null;
  const fav = favorites.includes(h.id);
  const body: string[] = Array.isArray((h as any).body) ? (h as any).body : [];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={[st.hero, { paddingTop: insets.top + 8 }]}>
        {holdImg[h.id] ? <Image source={holdImg[h.id]} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
        <LinearGradientFallback />
        <View style={st.topRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Tilbage" onPress={() => (router.canGoBack() ? router.back() : router.replace('/hold'))} style={st.round}><Ionicons name="chevron-back" size={22} color="#fff" /></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={fav ? 'Fjern fra mine hold' : 'Føj til mine hold'} onPress={() => { tap(); toggleFavorite(h.id); }} style={st.round}><Ionicons name={fav ? 'star' : 'star-outline'} size={20} color={fav ? C.amber : '#fff'} /></Pressable>
        </View>
        <View style={{ marginTop: 'auto' }}>
          <Text style={st.aud}>{h.audience}</Text>
          <Text style={st.title}>{h.name}</Text>
        </View>
      </View>

      <Wrap style={{ marginTop: 18 }}>
        <P>{h.intro}</P>
        {body.slice(0, 2).map((b, i) => <P key={i} muted style={{ marginTop: 10 }}>{b}</P>)}

        <H2 style={{ marginTop: 26, marginBottom: 12 }}>Næste træninger</H2>
        {next.length ? next.map((o) => <SessionRow key={o.key} o={o} showDay />) : <P muted>Ingen træninger de næste 7 dage.</P>}

        <H2 style={{ marginTop: 26, marginBottom: 12 }}>Trænere</H2>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
          {coaches.map((cid) => (
            <Pressable key={cid} disabled={!trainer(cid)} onPress={() => { tap(); router.push(`/traener/${cid}`); }} style={st.coach} accessibilityRole={trainer(cid) ? 'button' : undefined} accessibilityLabel={coachName(cid)}>
              {trainerImg[cid] ? <Image source={trainerImg[cid]} style={st.coachImg} contentFit="cover" /> : <View style={[st.coachImg, { alignItems: 'center', justifyContent: 'center' }]}><Ionicons name="person" size={30} color={C.muted} /></View>}
              <Text style={st.coachName} numberOfLines={2}>{coachName(cid)}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Card style={{ marginTop: 26 }}>
          <H2 style={{ fontSize: 22 }}>Første uge er gratis</H2>
          <P muted style={{ marginTop: 4, fontSize: 15 }}>Ingen erfaring nødvendig. Book en prøvetræning, så står træneren klar.</P>
          <Button label="Book prøvetræning" style={{ marginTop: 14 }} onPress={() => router.push({ pathname: '/proevetraening', params: { hold: h.id } })} />
        </Card>
      </Wrap>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { height: 320, paddingHorizontal: 20, paddingBottom: 22, overflow: 'hidden', backgroundColor: '#111' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between' },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  aud: { fontFamily: F.cond, color: C.redText, fontSize: 15 },
  title: { fontFamily: F.display, color: C.text, fontSize: 48, lineHeight: 54, textTransform: 'uppercase' },
  coach: { width: 120 },
  coachImg: { width: 120, height: 150, backgroundColor: C.surface2, borderRadius: 4 },
  coachName: { fontFamily: F.bodySemi, color: C.text, fontSize: 14, marginTop: 6 },
});
