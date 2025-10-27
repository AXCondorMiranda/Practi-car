// app/(tabs)/intentos.tsx
import { attempts as DATA } from "@/lib/mockAttempts";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";

const COLORS = { navy:"#0F2A46", text:"#1A1F29", muted:"#95A1B2", bg:"#F7F8FA", card:"#FFFFFF", border:"#E6E9EF", accent:"#2BAAA0", danger:"#E85C4A" };
type Tipo = "todos" | "entrenamiento" | "realista";

export default function IntentosScreen() {
  const [filtro, setFiltro] = useState<Tipo>("todos");

  const filtrados = useMemo(
    () => (filtro === "todos" ? DATA : DATA.filter(i => i.tipo === filtro)),
    [filtro]
  );

  const promedio = useMemo(() => {
    const total = DATA.reduce((s, i) => s + parseInt(i.nota.split("/")[0], 10), 0);
    return Math.round(total / DATA.length);
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Mis intentos</Text>

        <View style={styles.filters}>
          <Chip label="Todos" active={filtro === "todos"} onPress={() => setFiltro("todos")} />
          <Chip label="Entrenamiento" active={filtro === "entrenamiento"} onPress={() => setFiltro("entrenamiento")} />
          <Chip label="Examen realista" active={filtro === "realista"} onPress={() => setFiltro("realista")} />
        </View>

        <Text style={styles.meta}>
          Intentos realizados: <Text style={styles.metaStrong}>{DATA.length}</Text> · Promedio:{" "}
          <Text style={styles.metaStrong}>{promedio}/40</Text>
        </Text>

        <View style={{ gap: 12 }}>
          {filtrados.map((i) => (
            <CardIntento key={i.id} intento={{
              id: i.id,
              fecha: i.fecha,
              hora: i.hora,
              tipo: i.tipo,
              nota: i.nota,
              aciertos: i.aciertosPct,
              tiempo: i.tiempo,
              aprobado: i.aprobado
            }} />
          ))}
        </View>

        <View style={{ height: 28 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function CardIntento({ intento }: {
  intento: {
    id: string; fecha: string; hora: string; tipo: "entrenamiento"|"realista";
    nota: string; aciertos: number; tiempo: string; aprobado: boolean;
  };
}) {
  const COLORS_LOCAL = COLORS;
  const color = intento.aprobado ? "#37B26C" : COLORS_LOCAL.danger;
  const icon = intento.aprobado ? "checkmark-circle" : "close-circle";

  const fmtFecha = (iso: string) => {
    const d = new Date(iso);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardDate}>{fmtFecha(intento.fecha)} – {intento.hora}</Text>
        <Ionicons name={icon as any} size={22} color={color} />
      </View>

      <Text style={styles.cardTitle}>
        {intento.tipo === "realista" ? "Examen realista" : "Entrenamiento"}
      </Text>

      <Text style={styles.subinfo}>
        Nota: {intento.nota} · Aciertos: {intento.aciertos}% · Tiempo: {intento.tiempo}
      </Text>

      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.btnOutline, pressed && { opacity: 0.95 }]}
          onPress={() => router.push(`/intentos/${intento.id}`)}    // ← solo id
        >
          <Text style={styles.btnOutlineText}>Revisar respuestas</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.btnGhost, pressed && { opacity: 0.98 }]}
          onPress={() => {}}
        >
          <Text style={styles.btnGhostText}>Repetir intento</Text>
        </Pressable>
      </View>
    </View>
  );
}

/* Chips + estilos (deja igual que ya tenías) */
function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && { backgroundColor: "#E9F7EC", borderColor: "#CFEADB" }]}>
      <Text style={[styles.chipText, active && { color: COLORS.navy, fontWeight: "700" }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  title: { fontSize: 24, fontWeight: "800", color: COLORS.navy, marginBottom: 8 },
  filters: { flexDirection: "row", gap: 8, marginBottom: 4 },
  chip: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  chipText: { color: COLORS.muted, fontWeight: "600" },
  meta: { color: COLORS.muted, marginVertical: 6 },
  metaStrong: { color: COLORS.text, fontWeight: "700" },

  card: { backgroundColor: COLORS.card, borderColor: COLORS.border, borderWidth: 1, borderRadius: 16, padding: 14, gap: 6 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardDate: { color: COLORS.muted, fontWeight: "600" },
  cardTitle: { fontSize: 18, fontWeight: "800", color: COLORS.text },
  subinfo: { color: COLORS.muted, marginTop: 2 },
  actions: { flexDirection: "row", gap: 10, marginTop: 10 },
  btnOutline: { flex: 1, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  btnOutlineText: { color: COLORS.navy, fontWeight: "700" },
  btnGhost: { flex: 1, backgroundColor: "#F7F8FA", borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  btnGhostText: { color: COLORS.navy, fontWeight: "700" },
});
