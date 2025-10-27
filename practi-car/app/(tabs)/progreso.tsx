import React from "react";
import {
    Pressable,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";

const COLORS = {
  navy: "#0F2A46",
  text: "#1A1F29",
  muted: "#95A1B2",
  bg: "#F7F8FA",
  card: "#FFFFFF",
  border: "#E6E9EF",
  chip: "#EEF1F6",
  accent: "#2BAAA0", // verde barras
  line: "#2F6AA0",   // azul línea
  grid: "#EAF0F6",
};

const mock = {
  evolucion: [62, 68, 70, 74, 77, 80, 88], // %
  promedio: 82,
  mejorNota: "19/20",
  simulacros: 12,
  areas: [
    { label: "Normas", value: 70 },
    { label: "Señales", value: 85 },
    { label: "Infracciones", value: 60 },
    { label: "Seguridad vial", value: 75 },
  ],
};

export default function ProgresoScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <Text style={styles.header}>Practi-car</Text>

        <Text style={styles.title}>Mi progreso</Text>

        {/* Evolución de aciertos */}
        <Text style={styles.sectionLabel}>Evolución de aciertos (%)</Text>
        <View style={styles.chartCard}>
          <LineChart data={mock.evolucion} />
        </View>

        {/* KPIs */}
        <View style={styles.kpiGrid}>
          <View style={[styles.kpiCell, styles.kpiDividerRight]}>
            <Text style={styles.kpiLabel}>Promedio de aciertos</Text>
            <Text style={styles.kpiBig}>{mock.promedio}%</Text>
          </View>
          <View style={[styles.kpiCell, styles.kpiDividerRight]}>
            <Text style={styles.kpiLabel}>Mejor nota</Text>
            <Text style={styles.kpiBig}>{mock.mejorNota}</Text>
          </View>
          <View style={styles.kpiCell}>
            <Text style={styles.kpiLabel}>Simulacros realizados</Text>
            <Text style={styles.kpiBig}>{mock.simulacros}</Text>
          </View>
        </View>

        {/* Áreas a reforzar */}
        <Text style={[styles.sectionLabel, { marginTop: 16 }]}>Áreas a reforzar</Text>
        <View style={styles.card}>
          {mock.areas.map((a) => (
            <View key={a.label} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={[styles.areaLabel, a.label === "Infracciones" && { fontWeight: "800" }]}>
                  {a.label}
                </Text>
                <Text style={styles.areaValue}>{a.value}%</Text>
              </View>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${a.value}%` }]} />
              </View>
            </View>
          ))}
        </View>

        {/* Acciones */}
        <Pressable style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.95 }]}>
          <Text style={styles.primaryBtnText}>Repetir preguntas falladas</Text>
        </Pressable>
        <Pressable style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.98 }]}>
          <Text style={styles.secondaryBtnText}>Practicar temas débiles</Text>
        </Pressable>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

/** Gráfico de línea simple (con grid y puntos) */
function LineChart({ data }: { data: number[] }) {
  const width = 320;
  const height = 160;
  const padding = 24;

  const maxY = 100;
  const minY = Math.min(...data, 0);
  const usableW = width - padding * 2;
  const usableH = height - padding * 2;

  const stepX = usableW / (data.length - 1);

  const toX = (i: number) => padding + i * stepX;
  const toY = (v: number) => padding + usableH - ((v - minY) / (maxY - minY)) * usableH;

  let d = "";
  data.forEach((v, i) => {
    const x = toX(i);
    const y = toY(v);
    d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
  });

  // Líneas horizontales de grid (25%, 50%, 75%)
  const y25 = toY(25), y50 = toY(50), y75 = toY(75);

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      {/* Grid */}
      <Line x1={padding} y1={y75} x2={width - padding} y2={y75} stroke={COLORS.grid} strokeWidth={1} />
      <Line x1={padding} y1={y50} x2={width - padding} y2={y50} stroke={COLORS.grid} strokeWidth={1} />
      <Line x1={padding} y1={y25} x2={width - padding} y2={y25} stroke={COLORS.grid} strokeWidth={1} />

      {/* Línea */}
      <Path d={d} stroke={COLORS.line} strokeWidth={3} fill="none" />

      {/* Puntos */}
      {data.map((v, i) => (
        <Circle key={i} cx={toX(i)} cy={toY(v)} r={5} fill={COLORS.line} />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  header: {
    textAlign: "center",
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.navy,
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.navy,
    marginBottom: 4,
  },
  sectionLabel: {
    color: COLORS.navy,
    fontWeight: "700",
    marginTop: 4,
    marginBottom: 8,
    fontSize: 16,
  },
  chartCard: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 8,
  },
  kpiGrid: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 16,
    marginTop: 12,
    flexDirection: "row",
  },
  kpiCell: {
    flex: 1,
    padding: 16,
    gap: 6,
  },
  kpiDividerRight: {
    borderRightColor: COLORS.border,
    borderRightWidth: 1,
  },
  kpiLabel: { color: COLORS.muted, fontSize: 12, fontWeight: "600" },
  kpiBig: { fontSize: 22, fontWeight: "800", color: COLORS.text },
  card: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  areaLabel: { color: COLORS.text, fontSize: 16, fontWeight: "600" },
  areaValue: { color: COLORS.muted, fontWeight: "700" },
  barTrack: {
    height: 10,
    backgroundColor: COLORS.chip,
    borderRadius: 999,
    marginTop: 6,
    overflow: "hidden",
  },
  barFill: {
    height: 10,
    backgroundColor: COLORS.accent,
    borderRadius: 999,
  },
  primaryBtn: {
    marginTop: 12,
    backgroundColor: COLORS.navy,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
  },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  secondaryBtn: {
    marginTop: 10,
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
  },
  secondaryBtnText: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "700",
  },
});
