import React from 'react';
import { StyleSheet, View } from 'react-native';

// Mørk overgang over billeder, så tekst kan læses (uden ekstra afhængigheder)
export function LinearGradientFallback() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(7,7,7,0.35)" }]} />
      {[0.15, 0.3, 0.5, 0.7, 0.9].map((a, i) => (
        <View key={i} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${(5 - i) * 14}%`, backgroundColor: `rgba(7,7,7,${a * 0.45})` }} />
      ))}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: '#d71920' }} />
    </View>
  );
}
