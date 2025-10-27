import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

const COLORS = {
  navy: "#0F2A46",
  text: "#1A1F29",
  muted: "#5B6676",
  bg: "#F7F8FA",
  card: "#FFFFFF",
  border: "#E6E9EF",
  chip: "#EEF1F6",
  primary: "#0F2A46",
  success: "#28C16D",
};

const TEMAS_BASE = [
  "Normas de tránsito",
  "Señales",
  "Infracciones",
  "Seguridad vial",
  "Primeros auxilios",
];

export default function TemasConfigScreen() {
  const [temas, setTemas] = useState<string[]>([...TEMAS_BASE]);
  const [repetirFalladas, setRepetirFalladas] = useState(true);
  const [mezclar, setMezclar] = useState(true);
  const [cantidad, setCantidad] = useState(20);
  const [limite, setLimite] = useState("30 min");

  const toggleTema = (t: string) =>
    setTemas((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
    );

  // dentro de TemasConfigScreen
  const iniciar = () => {
    router.push({
      pathname: "/temas/practicar", // 👈 antes: "/simulacion"
      params: {
        temas: JSON.stringify(temas),
        cantidad: String(cantidad),
        limite,
        repetirFalladas: String(repetirFalladas),
        mezclar: String(mezclar),
      },
    });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[styles.content]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header propio */}
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={24} color={COLORS.navy} />
          </Pressable>
          <Text style={styles.title}>Configura tu práctica</Text>
        </View>
        <Text style={styles.subtitle}>
          Elige los temas y la forma en que quieres practicar
        </Text>

        {/* Lista de temas */}
        <View style={styles.cardSoft}>
          {TEMAS_BASE.map((t, idx) => (
            <Pressable
              key={t}
              onPress={() => toggleTema(t)}
              style={[
                styles.row,
                idx > 0 && { borderTopWidth: 1, borderTopColor: COLORS.border },
              ]}
            >
              <Ionicons
                name={temas.includes(t) ? "checkbox-outline" : "square-outline"}
                size={22}
                color={COLORS.navy}
              />
              <Text style={styles.rowText}>{t}</Text>
            </Pressable>
          ))}
        </View>

        {/* Switches */}
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Repetir preguntas falladas</Text>
          <Switch
            value={repetirFalladas}
            onValueChange={setRepetirFalladas}
            thumbColor="#fff"
            trackColor={{ false: "#D2D8E1", true: COLORS.success }}
          />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Mezclar preguntas</Text>
          <Switch
            value={mezclar}
            onValueChange={setMezclar}
            thumbColor="#fff"
            trackColor={{ false: "#D2D8E1", true: COLORS.success }}
          />
        </View>

        {/* Cantidad / Tiempo */}
        <View style={styles.cardSoft}>
          <Pressable
            style={styles.settingRow}
            onPress={() => setCantidad(cantidad === 20 ? 40 : 20)}
          >
            <Text style={styles.settingLabel}>Cantidad de preguntas</Text>
            <View style={styles.valueWrap}>
              <Text style={styles.valueText}>{cantidad}</Text>
              <Ionicons name="chevron-forward" size={18} color="#9AA5B4" />
            </View>
          </Pressable>

          <View style={styles.settingDivider} />

          <Pressable
            style={styles.settingRow}
            onPress={() =>
              setLimite(
                limite === "30 min"
                  ? "45 min"
                  : limite === "45 min"
                  ? "Sin límite"
                  : "30 min"
              )
            }
          >
            <Text style={styles.settingLabel}>Tiempo límite</Text>
            <View style={styles.valueWrap}>
              <Text style={styles.valueText}>{limite}</Text>
              <Ionicons name="chevron-forward" size={18} color="#9AA5B4" />
            </View>
          </Pressable>
        </View>

        {/* CTA */}
        <Pressable
          onPress={iniciar}
          style={({ pressed }) => [
            styles.primaryBtn,
            pressed && { opacity: 0.95 },
          ]}
        >
          <Text style={styles.primaryBtnText}>Iniciar práctica</Text>
        </Pressable>

        <View style={{ height: 28 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14, paddingTop: 8 },
  headerRow: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  backBtn: { paddingRight: 6, paddingVertical: 4 },
  title: { fontSize: 28, fontWeight: "800", color: COLORS.navy },
  subtitle: { color: "#647089", marginTop: 4 },

  cardSoft: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 14,
  },
  rowText: { color: COLORS.text, fontSize: 16, fontWeight: "600" },

  switchRow: {
    marginTop: 2,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  switchLabel: { color: COLORS.text, fontSize: 16, fontWeight: "700" },

  settingRow: {
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  settingDivider: { height: 1, backgroundColor: COLORS.border },
  settingLabel: { color: COLORS.text, fontSize: 16, fontWeight: "700" },
  valueWrap: { flexDirection: "row", alignItems: "center", gap: 6 },
  valueText: { color: "#5B6676", fontWeight: "700" },

  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
  },
  primaryBtnText: { color: "#fff", fontSize: 18, fontWeight: "800" },
});
