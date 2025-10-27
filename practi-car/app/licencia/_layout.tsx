import { Stack } from "expo-router";

export default function LicenciaLayout() {
  // Oculta el header para TODO lo que esté dentro de /licencia
  return <Stack screenOptions={{ headerShown: false }} />;
}
