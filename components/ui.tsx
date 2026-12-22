import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, R } from '../lib/theme';

export const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

export function Screen({ children, title, eyebrow, back, scroll = true, right }: {
  children: React.ReactNode; title?: string; eyebrow?: string; back?: boolean; scroll?: boolean; right?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const head = (title || back) && (
    <View style={[s.head, { paddingTop: insets.top + 8 }]}>
      <View style={s.headRow}>
        {back ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Tilbage" hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={s.backBtn}>
            <Ionicons name="chevron-back" size={24} color={C.text} />
          </Pressable>
        ) : null}
        <View style={{ flex: 1 }} />
        {right}
      </View>
      {eyebrow ? <Text style={s.eyebrow}>{eyebrow}</Text> : null}
      {title ? <Text style={s.title} accessibilityRole="header">{title}</Text> : null}
    </View>
  );
  if (!scroll) return <View style={s.screen}>{head}{children}</View>;
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 40 }}>
      {head}
      {children}
    </ScrollView>
  );
}

export const Eyebrow = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => <Text style={[s.eyebrow, style]}>{children}</Text>;
export const H2 = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => <Text style={[s.h2, style]} accessibilityRole="header">{children}</Text>;
export const P = ({ children, style, muted }: { children: React.ReactNode; style?: TextStyle; muted?: boolean }) => <Text style={[s.p, muted && { color: C.muted }, style]}>{children}</Text>;

export function Button({ label, onPress, kind = 'primary', icon, disabled, style }: {
  label: string; onPress?: () => void; kind?: 'primary' | 'ghost' | 'dark'; icon?: keyof typeof Ionicons.glyphMap; disabled?: boolean; style?: ViewStyle;
}) {
  return (
    <Pressable
      accessibilityRole="button" disabled={disabled}
      onPress={() => { tap(); onPress?.(); }}
      style={({ pressed }) => [s.btn, kind === 'primary' && s.btnPrimary, kind === 'ghost' && s.btnGhost, kind === 'dark' && s.btnDark, disabled && { opacity: 0.45 }, pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 }, style]}
    >
      {icon ? <Ionicons name={icon} size={18} color={C.text} style={{ marginRight: 8 }} /> : null}
      <Text style={s.btnText}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress, tone }: { label: string; active?: boolean; onPress?: () => void; tone?: 'green' | 'amber' | 'muted' }) {
  const toneStyle = tone === 'green' ? { borderColor: '#1f5b34', backgroundColor: '#0f2418' } : tone === 'amber' ? { borderColor: '#5e4a12', backgroundColor: '#251d07' } : null;
  const toneText = tone === 'green' ? { color: C.green } : tone === 'amber' ? { color: C.amber } : tone === 'muted' ? { color: C.muted } : null;
  const Comp: any = onPress ? Pressable : View;
  return (
    <Comp onPress={onPress ? () => { tap(); onPress(); } : undefined} accessibilityRole={onPress ? 'button' : undefined} accessibilityState={onPress ? { selected: !!active } : undefined}
      style={[s.chip, active && s.chipActive, toneStyle]}>
      <Text style={[s.chipText, active && { color: '#fff' }, toneText]}>{label}</Text>
    </Comp>
  );
}

export const Card = ({ children, style, onPress, label }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void; label?: string }) =>
  onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { tap(); onPress(); }} style={({ pressed }) => [s.card, pressed && { backgroundColor: C.surface2 }, style]}>{children}</Pressable>
  ) : <View style={[s.card, style]}>{children}</View>;

export const Logo = ({ size = 56 }: { size?: number }) => (
  <Image source={require('../assets/img/logo.png')} style={{ width: size * 1.6, height: size }} contentFit="contain" accessibilityLabel="Esbjerg Fightcenter" />
);

export const Bar = ({ value, max }: { value: number; max: number }) => (
  <View style={s.bar} accessibilityLabel={`${value} af ${max} pladser booket`}>
    <View style={[s.barFill, { width: `${Math.min(100, (value / max) * 100)}%`, backgroundColor: value >= max ? C.red : value / max > 0.8 ? C.amber : C.green }]} />
  </View>
);

export const Wrap = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => <View style={[{ paddingHorizontal: 20 }, style]}>{children}</View>;

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  head: { paddingHorizontal: 20, paddingBottom: 18 },
  headRow: { flexDirection: 'row', alignItems: 'center', minHeight: 32 },
  backBtn: { width: 40, height: 40, marginLeft: -8, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { fontFamily: F.cond, color: C.redText, fontSize: 15, letterSpacing: 0.3, marginTop: 8 },
  title: { fontFamily: F.display, color: C.text, fontSize: 44, lineHeight: 50, textTransform: 'uppercase', marginTop: 2 },
  h2: { fontFamily: F.display, color: C.text, fontSize: 26, lineHeight: 32, textTransform: 'uppercase' },
  p: { fontFamily: F.body, color: C.text, fontSize: 16, lineHeight: 24 },
  btn: { minHeight: 52, paddingHorizontal: 20, borderRadius: R.btn, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  btnPrimary: { backgroundColor: C.red },
  btnGhost: { borderWidth: 1.5, borderColor: C.text },
  btnDark: { backgroundColor: C.surface2, borderWidth: 1, borderColor: C.line },
  btnText: { fontFamily: F.condBold, color: C.text, fontSize: 17, letterSpacing: 0.6, textTransform: 'uppercase' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: R.btn, backgroundColor: C.surface2, borderWidth: 1, borderColor: C.line, marginRight: 8, marginBottom: 8 },
  chipActive: { backgroundColor: C.red, borderColor: C.red },
  chipText: { fontFamily: F.cond, color: C.text, fontSize: 14 },
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: R.card, padding: 16 },
  bar: { height: 4, backgroundColor: '#2a2a2a', borderRadius: 2, overflow: 'hidden' },
  barFill: { height: 4, borderRadius: 2 },
});
