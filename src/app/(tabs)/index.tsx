import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradientFallback } from '../../../components/Gradient';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SessionRow from '../../../components/SessionRow';
import { Button, Card, Eyebrow, H2, Logo, P, tap, Wrap } from '../../../components/ui';
import { useBooking } from '../../../lib/booking';
import { fmtDate, holdById, nyheder, occurrenceByKey, upcoming } from '../../../lib/data';
import { C, F } from '../../../lib/theme';

export default function Home() {
  const insets = useSafeAreaInsets();
  const { user, bookings, favorites, trialDaysLeft } = useBooking();
  const now = new Date();
  const mine = useMemo(() => Object.keys(bookings).map(occurrenceByKey).filter((o): o is NonNullable<typeof o> => !!o && o.end > now).sort((a, b) => +a.start - +b.start), [bookings]);
  const today = useMemo(() => upcoming(1), []);
  const favNext = useMemo(() => upcoming(7).filter((o) => favorites.includes(o.session.hold) && !bookings[o.key]).slice(0, 3), [favorites, bookings]);
  const trial = trialDaysLeft();
  const first = user?.name.split(' ')[0];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={[st.hero, { paddingTop: insets.top + 12 }]}>
        <Image source={require('../../../assets/img/hero.webp')} style={StyleSheet.absoluteFill} contentFit="cover" />
        <LinearGradientFallback />
        <Logo size={44} />
        <View style={{ marginTop: 'auto' }}>
          <Text style={st.hello}>{first ? `Hej ${first}` : 'Velkommen til'}</Text>
          <Text style={st.heroTitle}>{first ? 'Klar til træning?' : 'Esbjerg Fightcenter'}</Text>
        </View>
      </View>

      {trial !== null ? (
        <Wrap style={{ marginTop: 16 }}>
          <Card style={{ borderColor: '#5e4a12', backgroundColor: '#1a1505' }}>
            <Text style={st.trialT}>{trial > 0 ? `Prøveuge · ${trial} ${trial === 1 ? 'dag' : 'dage'} tilbage` : 'Din prøveuge er slut'}</Text>
            <P muted style={{ fontSize: 14, marginTop: 2 }}>Book de hold, du vil prøve. Kan du lide det, melder du dig ind.</P>
          </Card>
        </Wrap>
      ) : null}

      <Wrap style={{ marginTop: 24 }}>
        <View style={st.secHead}>
          <H2>Dine træninger</H2>
          {mine.length ? <Text style={st.count}>{mine.length}</Text> : null}
        </View>
        {!user ? (
          <Card>
            <P>Log ind for at booke din plads på holdene. Så ved træneren, hvem der kommer.</P>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <Button label="Log ind" onPress={() => router.push('/login')} style={{ flex: 1 }} />
              <Button label="Prøv gratis" kind="ghost" onPress={() => router.push('/proevetraening')} style={{ flex: 1 }} />
            </View>
          </Card>
        ) : mine.length ? (
          mine.slice(0, 4).map((o) => <SessionRow key={o.key} o={o} showDay />)
        ) : (
          <Card onPress={() => router.push('/skema')} label="Book træning">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Ionicons name="add-circle" size={28} color={C.red} />
              <View style={{ flex: 1 }}>
                <Text style={st.cardT}>Du har ingen bookinger</Text>
                <P muted style={{ fontSize: 14 }}>Find et hold og book din plads</P>
              </View>
            </View>
          </Card>
        )}
      </Wrap>

      {favNext.length ? (
        <Wrap style={{ marginTop: 24 }}>
          <H2 style={{ marginBottom: 12 }}>Dine hold</H2>
          {favNext.map((o) => <SessionRow key={o.key} o={o} showDay />)}
        </Wrap>
      ) : null}

      <Wrap style={{ marginTop: 24 }}>
        <View style={st.secHead}>
          <H2>I dag i klubben</H2>
          <Pressable onPress={() => { tap(); router.push('/skema'); }} hitSlop={8}><Text style={st.link}>Hele skemaet</Text></Pressable>
        </View>
        {today.length ? today.map((o) => <SessionRow key={o.key} o={o} />) : <P muted>Ikke flere hold i dag.</P>}
      </Wrap>

      <Wrap style={{ marginTop: 24 }}>
        <H2 style={{ marginBottom: 12 }}>Nyheder</H2>
        {nyheder.slice(0, 3).map((n) => (
          <Card key={n.id} onPress={() => router.push(`/nyhed/${n.id}`)} label={n.title ?? ''} style={{ marginBottom: 8 }}>
            <Eyebrow style={{ marginTop: 0, fontSize: 13 }}>{fmtDate(n.date ?? '')}</Eyebrow>
            <Text style={st.cardT}>{n.title}</Text>
            <P muted style={{ fontSize: 14, marginTop: 4 }} >{n.uddrag}</P>
          </Card>
        ))}
      </Wrap>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { height: 300, paddingHorizontal: 20, paddingBottom: 22, overflow: 'hidden', backgroundColor: '#111' },
  hello: { fontFamily: F.cond, color: C.redText, fontSize: 17 },
  heroTitle: { fontFamily: F.display, color: C.text, fontSize: 40, lineHeight: 46, textTransform: 'uppercase' },
  secHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  count: { fontFamily: F.condBold, color: '#fff', backgroundColor: C.red, paddingHorizontal: 9, paddingVertical: 2, borderRadius: 2, overflow: 'hidden', fontSize: 15 },
  link: { fontFamily: F.cond, color: C.redText, fontSize: 15 },
  cardT: { fontFamily: F.bodySemi, color: C.text, fontSize: 16 },
  trialT: { fontFamily: F.condBold, color: C.amber, fontSize: 17, letterSpacing: 0.3 },
});
