import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View,
} from "react-native";
import { useAuth } from "@/lib/authStore";
import { mock } from "@/lib/mockApi";
import type { LicenseType } from "@/types";

const COLORS = {
  navy: "#0F2A46",
  text: "#1A1F29",
  muted: "#5B6676",
  bg: "#F7F8FA",
  card: "#FFFFFF",
  border: "#E6E9EF",
  btn: "#0F2A46",
  ok: "#2FB463",
  warn: "#F59E0B",
};

type LicenciaUI = {
  id: string;
  titulo: string;
  subtitulo: string;
  icon: keyof typeof Ionicons.glyphMap;
  requisitos: string[];
};

// Opcional: catálogo UI por código para subtítulos/íconos bonitos
const UI_BY_CODE: Record<string, Partial<LicenciaUI>> = {
  "A-I":   { subtitulo: "Autos particulares", icon: "car-sport" },
  "A-IIa": { subtitulo: "Taxis, combis, buses hasta 16 asientos", icon: "bus" },
  "A-IIb": { subtitulo: "Ómnibus de más de 16 asientos", icon: "bus-outline" },
  "A-IIIa":{ subtitulo: "Camiones y buses grandes", icon: "trail-sign-outline" as any },
  "B-I":   { subtitulo: "Motocicletas y mototaxis", icon: "bicycle" },
};

export default function SeleccionLicencia() {
  const { user, hydrate } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selected, setSelected] = useState<LicenciaUI | null>(null);
  const [items, setItems] = useState<LicenciaUI[]>([]);
  const [busy, setBusy] = useState(false);

  // Cargar licencias reales del mock y mapear a UI
  useEffect(() => {
    (async () => {
      const list = await mock.licenseTypes(); // [{id, code, name}]
      const ui = list.map<LicenciaUI>((l: LicenseType) => {
        const extra = UI_BY_CODE[l.code] || {};
        return {
          id: l.id,
          titulo: `Clase ${l.code}`,
          subtitulo: extra.subtitulo || l.name,
          icon: (extra.icon as any) || "card-outline",
          requisitos: [
            "Examen médico aprobado",
            "Examen de reglas aprobado"
          ],
        };
      });
      setItems(ui);
    })();
  }, []);

  const openConfirm = (lic: LicenciaUI) => {
    setSelected(lic);
    setConfirmOpen(true);
  };

  const onCancel = () => {
    if (busy) return;
    setConfirmOpen(false);
    setSelected(null);
  };

  const onConfirm = async () => {
    if (!selected || busy) return;
    try {
      setBusy(true);
      // 👉 guarda en el “backend” mock y bloquea futuros cambios a nivel de UI
      await mock.setLicense(selected.id);
      // refresca el store de auth para que Inicio ya lea selectedLicenseId
      await hydrate();
      setConfirmOpen(false);
      router.replace("/(tabs)");
    } catch (e:any) {
      // si el usuario ya tenía licencia, el mock lanza error
      // opcional: muestra un pequeño mensaje/alert
      console.warn(e?.message || e);
      setConfirmOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const already = user?.selectedLicenseId;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Selecciona tu licencia</Text>

        <View style={{ gap: 14 }}>
          {items.map((l) => {
            const isSelected = already === l.id;
            return (
              <View key={l.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.iconWrap}>
                    <Ionicons name={l.icon} size={34} color={COLORS.navy} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{l.titulo}</Text>
                    <Text style={styles.cardSub}>{l.subtitulo}</Text>
                  </View>
                  {isSelected && (
                    <View style={{ flexDirection: 'row', alignItems:'center', gap:6 }}>
                      <Ionicons name="checkmark-circle" size={18} color={COLORS.ok} />
                      <Text style={{ color: COLORS.ok, fontWeight:'800' }}>Seleccionada</Text>
                    </View>
                  )}
                </View>

                <View style={{ gap: 10, marginTop: 8 }}>
                  {l.requisitos.map((r, i) => (
                    <View key={i} style={styles.reqRow}>
                      <Ionicons name="checkmark-circle" size={18} color={COLORS.ok} />
                      <Text style={styles.reqText}>{r}</Text>
                    </View>
                  ))}
                </View>

                <Pressable
                  onPress={() => openConfirm(l)}
                  disabled={!!already || busy}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    (pressed || !!already || busy) && { opacity: 0.85 },
                  ]}
                >
                  <Text style={styles.primaryBtnText}>
                    {!!already ? 'Bloqueado (solo Admin)' : 'Seleccionar esta licencia'}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Modal de confirmación */}
      <Modal visible={confirmOpen} transparent animationType="fade" onRequestClose={onCancel}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIcon}>
              <Ionicons name="steering" size={44} color={COLORS.navy} />
            </View>

            <Text style={styles.modalTitle}>Confirmar licencia{"\n"}seleccionada</Text>

            {!!selected && (
              <View style={{ gap: 10 }}>
                <Text style={styles.modalLead}>
                  Has elegido la licencia <Text style={{ fontWeight: "800" }}>{selected.titulo}</Text>
                </Text>
                <Text style={styles.modalSub}>{selected.subtitulo}</Text>

                <Text style={styles.sectionTitle}>Requisitos:</Text>
                {selected.requisitos.slice(0, 2).map((r, i) => (
                  <View key={i} style={styles.reqRow}>
                    <Ionicons name="checkmark-circle" size={18} color={COLORS.ok} />
                    <Text style={styles.reqText}>{r}</Text>
                  </View>
                ))}

                <View style={styles.warnRow}>
                  <Ionicons name="warning" size={18} color={COLORS.warn} />
                  <Text style={styles.warnText}>
                    Una vez confirmes, no podrás cambiar esta licencia.
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.modalActions}>
              <Pressable onPress={onCancel} disabled={busy}
                style={({ pressed }) => [styles.btnOutline, (pressed || busy) && { opacity: 0.95 }]}>
                <Text style={[styles.btnOutlineText]}>Cancelar</Text>
              </Pressable>

              <Pressable onPress={onConfirm} disabled={busy}
                style={({ pressed }) => [styles.btnSolid, (pressed || busy) && { opacity: 0.95 }]}>
                <Text style={styles.btnSolidText}>{busy ? 'Guardando…' : 'Confirmar\ny continuar'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/* estilos: usa los tuyos, solo mantuve nombres */
const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  title: { fontSize: 24, fontWeight: "800", color: COLORS.navy, marginBottom: 8 },

  card: { backgroundColor: COLORS.card, borderColor: COLORS.border, borderWidth: 1, borderRadius: 16, padding: 16 },
  cardHeader: { flexDirection: "row", gap: 12, alignItems: "center" },
  iconWrap: { width: 56, height: 56, borderRadius: 12, backgroundColor: "#EAF0F6", alignItems: "center", justifyContent: "center" },
  cardTitle: { color: COLORS.navy, fontSize: 18, fontWeight: "800" },
  cardSub: { color: COLORS.muted, fontWeight: "600" },
  reqRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  reqText: { color: COLORS.text },
  primaryBtn: { marginTop: 14, backgroundColor: COLORS.btn, borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  primaryBtnText: { color: "#fff", fontWeight: "800" },

  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center", padding: 20 },
  modalCard: { width: "100%", backgroundColor: "#fff", borderRadius: 20, padding: 18, gap: 12 },
  modalIcon: { alignSelf: "center", width: 82, height: 82, borderRadius: 41, backgroundColor: "#EEF2F7", alignItems: "center", justifyContent: "center" },
  modalTitle: { textAlign: "center", fontSize: 20, fontWeight: "800", color: COLORS.navy },
  modalLead: { color: COLORS.text, fontWeight: "600" },
  modalSub: { color: COLORS.muted },
  sectionTitle: { marginTop: 6, color: COLORS.text, fontWeight: "800" },
  warnRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  warnText: { color: COLORS.text, flex: 1 },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 10 },
  btnOutline: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnOutlineText: { color: COLORS.navy, fontWeight: "800" },
  btnSolid: { flex: 1, backgroundColor: COLORS.btn, borderRadius: 12, paddingVertical: 12, alignItems: "center", justifyContent: "center" },
  btnSolidText: { color: "#fff", fontWeight: "800", textAlign: "center" },
});
