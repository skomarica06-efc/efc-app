import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { P, Screen, Wrap } from '../../../components/ui';
import { fmtDate, nyheder } from '../../../lib/data';

// Enkel markdown: afsnit, overskrifter og punkter som ren tekst
const clean = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[(.+?)\]\((.+?)\)/g, '$1').replace(/^#+\s*/, '').replace(/^[-*]\s+/, '· ');

export default function Nyhed() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const n = nyheder.find((x) => x.id === id);
  if (!n) return <Screen back title="Ikke fundet"><Wrap><P muted>Nyheden findes ikke.</P></Wrap></Screen>;
  const paras = (n.body ?? '').split(/\n{2,}/).map((p) => p.split('\n').map(clean).join('\n')).filter(Boolean);
  return (
    <Screen back eyebrow={fmtDate(n.date ?? '')} title={n.title ?? ''}>
      <Wrap>{paras.map((p, i) => <P key={i} style={{ marginBottom: 12 }}>{p}</P>)}</Wrap>
    </Screen>
  );
}
