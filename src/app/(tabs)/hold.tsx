import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen, tap, Wrap } from '../../../components/ui';
import { useBooking } from '../../../lib/booking';
import { hold, sessionsForHold } from '../../../lib/data';
import { holdImg } from '../../../lib/images';
import { C, F, R } from '../../../lib/theme';

export default function HoldList() {
  const { favorites } = useBooking();
  return (
    <Screen eyebrow={`${hold.length} hold for børn, unge og voksne`} title="Hold">
      <Wrap>
        {hold.map((h) => {
          const n = sessionsForHold(h.id).length;
          const fav = favorites.includes(h.id);
          return (
            <Pressable key={h.id} accessibilityRole="button" accessibilityLabel={`${h.name}, ${n} træninger om ugen`}
              onPress={() => { tap(); router.push(`/hold/${h.id}`); }}
              style={({ pressed }) => [st.card, pressed && { opacity: 0.85 }]}>
              {holdImg[h.id] ? <Image source={holdImg[h.id]} style={st.img} contentFit="cover" /> : <View style={[st.img, st.noImg]}><Image source={require('../../../assets/img/logo.png')} style={{ width: 64, height: 40 }} contentFit="contain" /></View>}
              <View style={st.body}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={st.name} numberOfLines={1}>{h.name}</Text>
                  {fav ? <Ionicons name="star" size={16} color={C.amber} style={{ marginLeft: 6 }} /> : null}
                </View>
                <Text style={st.short} numberOfLines={2}>{h.short}</Text>
                <Text style={st.meta}>{n} træninger om ugen</Text>
              </View>
            </Pressable>
          );
        })}
      </Wrap>
    </Screen>
  );
}

const st = StyleSheet.create({
  card: { flexDirection: 'row', backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: R.card, overflow: 'hidden', marginBottom: 10 },
  img: { width: 104, height: 116 },
  noImg: { backgroundColor: '#141414', alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderRightColor: C.line },
  body: { flex: 1, padding: 14, justifyContent: 'center' },
  name: { fontFamily: F.display, color: C.text, fontSize: 22, lineHeight: 26, textTransform: 'uppercase', flexShrink: 1 },
  short: { fontFamily: F.body, color: C.muted, fontSize: 14, lineHeight: 19, marginTop: 3 },
  meta: { fontFamily: F.cond, color: C.redText, fontSize: 14, marginTop: 6 },
});
