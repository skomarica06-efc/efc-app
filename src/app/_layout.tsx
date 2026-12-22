import { Anton_400Regular } from '@expo-google-fonts/anton';
import { Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold, Barlow_700Bold } from '@expo-google-fonts/barlow';
import { BarlowCondensed_600SemiBold, BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed';
import * as Sentry from '@sentry/react-native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BookingProvider } from '../../lib/booking';
import { SENTRY_DSN } from '../../lib/config';
import { C } from '../../lib/theme';

// Fejlrapportering: Sentry får besked, hvis appen går ned (ingen personoplysninger sendes med)
Sentry.init({
  dsn: SENTRY_DSN,
  enabled: !__DEV__ && Platform.OS !== 'web',
  sendDefaultPii: false,
  tracesSampleRate: 0.2,
  enableLogs: true,
});

function RootLayout() {
  const [loaded] = useFonts({ Anton_400Regular, Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold, Barlow_700Bold, BarlowCondensed_600SemiBold, BarlowCondensed_700Bold });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  const app = (
    <SafeAreaProvider>
      <BookingProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="login" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="proevetraening" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        </Stack>
      </BookingProvider>
    </SafeAreaProvider>
  );

  // På web (forhåndsvisning) vises appen i en telefonramme
  if (Platform.OS === 'web') return <View style={st.webBg}><View style={st.phone}>{app}</View></View>;
  return app;
}

const st = StyleSheet.create({
  webBg: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  phone: { width: '100%', maxWidth: 430, height: '100%', maxHeight: 932, backgroundColor: C.bg, overflow: 'hidden', borderColor: '#1c1c1c', borderWidth: 1 },
});

export default Sentry.wrap(RootLayout);
