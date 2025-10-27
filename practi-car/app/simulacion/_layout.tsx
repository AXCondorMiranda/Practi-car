// app/simulacion/_layout.tsx
import { Stack } from 'expo-router';

export default function SimulacionLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* si quieres header SOLO en resultados: */}
      {/* <Stack.Screen name="resultados" options={{ headerShown: true, title: 'Resultados' }} /> */}
    </Stack>
  );
}
