import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { C, F } from '../../../lib/theme';

const icon = (name: keyof typeof Ionicons.glyphMap) => ({ color, size }: { color: any; size: number }) => <Ionicons name={name} color={color} size={size} />;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.text,
        tabBarInactiveTintColor: '#6f6b64',
        tabBarStyle: { backgroundColor: '#0b0b0b', borderTopColor: C.line, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: F.cond, fontSize: 12, letterSpacing: 0.3 },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Hjem', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="skema" options={{ title: 'Book træning', tabBarIcon: icon('calendar') }} />
      <Tabs.Screen name="hold" options={{ title: 'Hold', tabBarIcon: icon('barbell') }} />
      <Tabs.Screen name="profil" options={{ title: 'Mig', tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}
