// app/intentos/[id].tsx
import { formatFecha, getAttemptById } from "@/lib/mockAttempts";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

const COLORS = { navy:"#0F2A46", text:"#1A1F29", muted:"#95A1B2", bg:"#F7F8FA", card:"#FFFFFF", border:"#E6E9EF", good:"#37B26C", bad:"#E85C4A" };

export default function IntentoDetalle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const intento = id ? getAttemptById(id) : undefined;

  // Fallback por si navegan con un id inexistente
  if (!intento) {
    return (
      <SafeAreaView style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.bg }}>
        <Text style={{ color: COLORS.navy, fontWeight: "800", fontSize: 18 }}>Intento no encontrado</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 10 }}>
          <Text style={{ color: COLORS.navy, fontWeight: "700" }}>Volver</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const resumen = useMemo(() => {
    const total = intento.preguntas.length;
    const buenas = intento.preguntas.filter(q => q.ok).length;
    const malas = total - buenas;
    return { total, buenas, malas };
  }, [intento]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={COLORS.navy} />
          </Pressable>
          <Text style={styles.title}>Resumen del intento</Text>
        </View>

        <Text style={styles.subtitle}>
          {intento.tipo === "realista" ? "Examen realista" : "Entrenamiento"} — {formatFecha(intento.fecha)} — Finalizado
        </Text>

        {/* KPIs */}
        <View style={styles.kpiGrid}>
          <KPI title="Nota" value={intento.nota} />
          <KPI title={`${intento.aciertosPct}%`} sub="Aciertos" />
          <KPI title={intento.tiempo} sub="Rasado" />
          <KPI icon title={intento.aprobado ? "Aprobado" : "Reprobado"} ok={intento.aprobado} />
        </View>

        {/* Donut + leyenda mock (muestra 4 líneas) */}
        <View style={styles.donutRow}>
          <Donut good={resumen.buenas} bad={resumen.malas} />
          <View style={{ gap: 8 }}>
            {intento.preguntas.slice(0,4).map((q) => (
              <Legend key={q.id} ok={q.ok}>{q.label}</Legend>
            ))}
          </View>
        </View>

        {/* Lista preguntas */}
        <View style={styles.listCard}>
  {intento.preguntas.map((q, i) => (
    <Pressable
      key={q.id}
      onPress={() => router.push(`/intentos/${intento.id}/${q.id}`)}
      style={[
        styles.listRow,
        i > 0 && { borderTopWidth: 1, borderTopColor: COLORS.border },
      ]}
    >
      <Text style={styles.rowText}>{q.label}</Text>
      <Ionicons
        name={q.selected === q.correct ? "checkmark" : "close"}
        size={18}
        color={q.selected === q.correct ? COLORS.good : COLORS.bad}
      />
    </Pressable>
  ))}
</View>

        {/* Acciones */}
        <Pressable style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.95 }]}>
          <Text style={styles.primaryBtnText}>Repetir solo falladas</Text>
        </Pressable>
        <Pressable style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.98 }]}>
          <Text style={styles.secondaryBtnText}>Nuevo simulacro</Text>
        </Pressable>
        <Pressable
  onPress={() => router.replace("/(tabs)/intentos")} // o router.push("/(tabs)/intentos")
  style={{ alignItems: "center", marginTop: 8 }}
>
  <Text style={{ color: COLORS.navy, fontWeight: "700" }}>
    Volver a Mis intentos
  </Text>
</Pressable>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

/* UI helpers */
function KPI({ title, sub, icon, ok = true }: { title: string; sub?: string; icon?: boolean; ok?: boolean; }) {
  return (
    <View style={styles.kpiCell}>
      {icon ? (
        <View style={{ alignItems: "center" }}>
          <Ionicons name={ok ? "checkmark-circle" : "close-circle"} size={22} color={ok ? COLORS.good : COLORS.bad} />
          <Text style={[styles.kpiOk, { color: ok ? COLORS.good : COLORS.bad }]}>{title}</Text>
        </View>
      ) : (
        <>
          <Text style={styles.kpiTitle}>{title}</Text>
          {sub && <Text style={styles.kpiSub}>{sub}</Text>}
        </>
      )}
    </View>
  );
}

function Donut({ good, bad }: { good: number; bad: number }) {
  const size = 140, stroke = 18;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = Math.max(good + bad, 1);
  const goodPct = good / total, badPct = bad / total;

  return (
    <Svg width={size} height={size}>
      <Circle cx={size/2} cy={size/2} r={r} stroke={COLORS.border} strokeWidth={stroke} fill="none" />
      <Circle cx={size/2} cy={size/2} r={r} stroke={COLORS.bad} strokeWidth={stroke}
        fill="none" strokeDasharray={`${c*badPct} ${c}`} strokeLinecap="round"
        rotation="-90" origin={`${size/2}, ${size/2}`} />
      <Circle cx={size/2} cy={size/2} r={r} stroke={COLORS.good} strokeWidth={stroke}
        fill="none" strokeDasharray={`${c*goodPct} ${c}`} strokeDashoffset={c*badPct*-1}
        strokeLinecap="round" rotation="-90" origin={`${size/2}, ${size/2}`} />
    </Svg>
  );
}

function Legend({ children, ok = false }: { children: React.ReactNode; ok?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Ionicons name={ok ? "checkmark-circle" : "close-circle"} size={18} color={ok ? COLORS.good : COLORS.bad} />
      <Text style={{ color: COLORS.text, fontWeight: "600" }}>{children}</Text>
    </View>
  );
}

/* styles */
const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  headerRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  backBtn: { paddingRight: 6, paddingVertical: 4 },
  title: { fontSize: 26, fontWeight: "800", color: COLORS.navy },
  subtitle: { color: "#647089", marginBottom: 8 },

  kpiGrid: { backgroundColor: COLORS.card, borderColor: COLORS.border, borderWidth: 1, borderRadius: 16, flexDirection: "row", overflow: "hidden" },
  kpiCell: { flex: 1, padding: 12, alignItems: "center", gap: 6, borderRightColor: COLORS.border, borderRightWidth: 1 },
  kpiTitle: { fontSize: 18, fontWeight: "800", color: COLORS.text },
  kpiSub: { color: COLORS.muted, fontWeight: "600" },
  kpiOk: { fontWeight: "800", marginTop: 4 },

  donutRow: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 8 },

  listCard: { backgroundColor: COLORS.card, borderColor: COLORS.border, borderWidth: 1, borderRadius: 16, marginTop: 6 },
  listRow: { paddingVertical: 14, paddingHorizontal: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowText: { color: COLORS.text, fontWeight: "600" },

  primaryBtn: { marginTop: 12, backgroundColor: COLORS.navy, borderRadius: 14, paddingVertical: 16, alignItems: "center" },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  secondaryBtn: { marginTop: 10, backgroundColor: COLORS.card, borderColor: COLORS.border, borderWidth: 1, borderRadius: 14, paddingVertical: 16, alignItems: "center" },
  secondaryBtnText: { color: COLORS.navy, fontSize: 16, fontWeight: "800" },
});
