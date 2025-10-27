import {
    AttemptOptionKey,
    formatFecha,
    getAttemptById,
    getQuestionById,
} from "@/lib/mockAttempts";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import {
    Image,
    Pressable,
    SafeAreaView,
    ScrollView,
    StyleSheet,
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
  okBg: "#E9F7EC",
  okBorder: "#CFEADB",
  okText: "#1E7A45",
  errBg: "#FCECEC",
  errBorder: "#F3C0BB",
  errText: "#B1362A",
};

export default function RevisionPregunta() {
  const { id, qid } = useLocalSearchParams<{ id: string; qid: string }>();

  const attempt = id ? getAttemptById(id) : undefined;
  const q = id && qid ? getQuestionById(id, qid) : undefined;

  if (!attempt || !q) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: COLORS.navy, fontWeight: "800" }}>No encontrada</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 8 }}>
          <Text style={{ color: COLORS.navy, fontWeight: "700" }}>Volver</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const idx = attempt.preguntas.findIndex(p => p.id === q.id);
  const total = attempt.preguntas.length;
  const goPrev = () => idx > 0 && router.replace(`/intentos/${attempt.id}/${attempt.preguntas[idx - 1].id}`);
  const goNext = () => idx < total - 1 && router.replace(`/intentos/${attempt.id}/${attempt.preguntas[idx + 1].id}`);

  const renderOption = (key: AttemptOptionKey, text: string) => {
    const isCorrect = key === q.correct;
    const isSelected = key === q.selected;
    const wrongSelected = isSelected && !isCorrect;

    const bg = isCorrect ? COLORS.okBg : wrongSelected ? COLORS.errBg : COLORS.card;
    const br = isCorrect ? COLORS.okBorder : wrongSelected ? COLORS.errBorder : COLORS.border;
    const tc = isCorrect ? COLORS.okText : wrongSelected ? COLORS.errText : COLORS.text;
    const icon = isCorrect ? "checkmark-circle" : wrongSelected ? "close-circle" : undefined;

    return (
      <View key={key} style={[styles.option, { backgroundColor: bg, borderColor: br }]}>
        <View style={styles.optionLeft}>
          <View style={styles.optionBadge}>
            <Text style={{ fontWeight: "700", color: COLORS.muted }}>{key}</Text>
          </View>
          <Text style={[styles.optionText, { color: tc }]}>{text}</Text>
        </View>
        {icon && <Ionicons name={icon as any} size={18} color={tc} />}
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} hitSlop={12} style={{ paddingRight: 6, paddingVertical: 4 }}>
            <Ionicons name="chevron-back" size={24} color={COLORS.navy} />
          </Pressable>
          <Text style={styles.title}>Revisión de intento</Text>
        </View>

        <Text style={styles.subtitle}>
          {attempt.tipo === "realista" ? "Examen realista" : "Entrenamiento"} — {formatFecha(attempt.fecha)} — {attempt.nota}
        </Text>

        {/* Progreso */}
        <Text style={styles.progress}>Pregunta {idx + 1}/{total}</Text>

        {/* Tarjeta de pregunta */}
        <View style={styles.card}>
          <Text style={styles.question}>{q.title}</Text>

          {/* Imagen opcional */}
          {q.image ? (
            <Image source={{ uri: q.image }} style={{ width: "100%", height: 140, resizeMode: "contain", marginVertical: 12 }} />
          ) : null}

          {/* Opciones */}
          <View style={{ gap: 10, marginTop: 4 }}>
            {q.options.map(op => renderOption(op.key, op.text))}
          </View>

          {/* Explicación */}
          {!!q.explanation && (
            <View style={styles.explainBox}>
              <Text style={styles.explainTitle}>Explicación:</Text>
              <Text style={styles.explainText}>{q.explanation}</Text>
            </View>
          )}
        </View>

        {/* Barra inferior */}
        <View style={styles.bottomNav}>
          <Pressable onPress={goPrev} disabled={idx === 0} style={[styles.linkBtn, idx === 0 && { opacity: 0.4 }]}>
            <Ionicons name="chevron-back" size={16} color={COLORS.navy} />
            <Text style={styles.linkBtnText}>Anterior</Text>
          </Pressable>

          <Pressable onPress={() => router.push(`/intentos/${attempt.id}`)} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>Volver al resumen</Text>
          </Pressable>

          <Pressable onPress={goNext} disabled={idx === total - 1} style={[styles.linkBtn, idx === total - 1 && { opacity: 0.4 }]}>
            <Text style={styles.linkBtnText}>Siguiente</Text>
            <Ionicons name="chevron-forward" size={16} color={COLORS.navy} />
          </Pressable>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  headerRow: { flexDirection: "row", alignItems: "center" },
  title: { fontSize: 26, fontWeight: "800", color: COLORS.navy },
  subtitle: { color: "#647089" },
  progress: { marginTop: 8, fontSize: 20, fontWeight: "800", color: COLORS.navy },

  card: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginTop: 6,
  },
  question: { fontSize: 18, fontWeight: "800", color: COLORS.text },

  option: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  optionLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  optionBadge: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: "#F1F3F7",
    alignItems: "center", justifyContent: "center",
  },
  optionText: { fontSize: 16, fontWeight: "700", flexShrink: 1 },

  explainBox: { marginTop: 12, backgroundColor: "#F7FAFF", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: COLORS.border },
  explainTitle: { fontWeight: "800", color: COLORS.text, marginBottom: 6 },
  explainText: { color: COLORS.text },

  bottomNav: { marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  linkBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 10 },
  linkBtnText: { color: COLORS.navy, fontWeight: "800" },

  secondaryBtn: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14 },
  secondaryBtnText: { color: COLORS.navy, fontWeight: "800" },
});
