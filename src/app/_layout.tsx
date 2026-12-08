import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { cores } from '../styles/cores';

export default function Layout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: cores.primaria },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: cores.fundo },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Diário de campo' }} />
        <Stack.Screen name="novo" options={{ title: 'Novo registro' }} />
        <Stack.Screen name="registro/[id]" options={{ title: 'Detalhe' }} />
      </Stack>
    </>
  );
}
