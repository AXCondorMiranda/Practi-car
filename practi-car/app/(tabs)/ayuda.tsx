import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuth } from "@/lib/authStore";
import { storage } from "@/lib/storage";

const COLORS = {
  navy: "#0F2A46",
  text: "#1A1F29",
  muted: "#95A1B2",
  bg: "#F7F8FA",
  card: "#FFFFFF",
  border: "#E6E9EF",
  chip: "#EEF1F6",
  success: "#2FB463",
};

const WHATSAPP_NUMBER = "51999999999";
const SUPPORT_EMAIL = "soporte@practi-car.com";

export default function AyudaScreen() {
  const { logout, loading, user, hydrate } = useAuth();
  const [closing, setClosing] = useState(false);
  const isBusy = loading || closing;

  const openWhatsApp = () =>
    Linking.openURL(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
        "Hola, necesito ayuda con Practi-car."
      )}`
    );

  const openEmail = () =>
    Linking.openURL(
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
        "Soporte Practi-car"
      )}`
    );

  const handleLogout = () => {
    Alert.alert(
      "Cerrar sesión",
      "¿Seguro que deseas salir de tu cuenta?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Salir",
          style: "destructive",
          onPress: async () => {
            try {
              setClosing(true);
              await logout();
              router.replace("/login");
            } finally {
              setClosing(false);
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  // Reiniciar licencia (demo)
  const handleResetLicense = () => {
    Alert.alert(
      "Reiniciar licencia",
      "Esto quitará tu licencia seleccionada para poder elegir de nuevo.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Reiniciar",
          style: "destructive",
          onPress: async () => {
            try {
              setClosing(true);
              const u = await storage.get<any>("pc_user", null);
              if (u) {
                u.selectedLicenseId = null;
                await storage.set("pc_user", u);
              }
              await hydrate();             // refresca el store
              router.replace("/licencia"); // fuerza nueva selección
            } finally {
              setClosing(false);
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Ayuda</Text>

        {/* Atajos */}
        <View style={styles.cardSoft}>
          <Text style={styles.sectionTitle}>¿En qué podemos ayudarte?</Text>

          <View style={styles.quickGrid}>
            <QuickAction icon="book-outline" label="Guía rápida" onPress={() => {}} />
            <QuickAction icon="help-circle-outline" label="Preguntas frecuentes" onPress={() => router.push("/ayuda/faq")} />
            <QuickAction icon="flag-outline" label="Reportar pregunta" onPress={() => {}} />
            <QuickAction icon="shield-checkmark-outline" label="Estado del servicio" onPress={() => {}} />
          </View>
        </View>

        {/* Contacto */}
        <View style={styles.cardSoft}>
          <Text style={styles.sectionTitle}>Contáctanos</Text>

          <View style={styles.rowItem}>
            <View style={styles.rowLeft}>
              <Ionicons name="logo-whatsapp" size={20} color={COLORS.success} />
              <Text style={styles.rowLabel} numberOfLines={1}>
                Soporte por WhatsApp
              </Text>
            </View>

            <View style={styles.rowRight}>
              <Pressable
                onPress={openWhatsApp}
                disabled={isBusy}
                style={({ pressed }) => [styles.wpBtn, (pressed || isBusy) && { opacity: 0.92 }]}
              >
                <Text style={styles.wpBtnText} numberOfLines={1} ellipsizeMode="tail">
                  Chatea aquí
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.rowItem}>
            <View style={styles.rowLeft}>
              <Ionicons name="mail-outline" size={20} color={COLORS.navy} />
              <Text style={styles.rowLabel}>Correo</Text>
            </View>

            <View style={styles.rowRight}>
              <Pressable
                onPress={openEmail}
                disabled={isBusy}
                style={({ pressed }) => [styles.ghostBtn, (pressed || isBusy) && { opacity: 0.98 }]}
              >
                <Text style={styles.ghostBtnText}>Enviar correo</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Cuenta */}
        <View style={styles.cardSoft}>
          <Text style={styles.sectionTitle}>Cuenta</Text>

          <View style={styles.rowItem}>
            <View style={styles.rowLeft}>
              <Ionicons name="person-circle-outline" size={20} color={COLORS.navy} />
              <Text style={styles.rowLabel}>
                {user?.email ?? "Usuario"}
              </Text>
            </View>

            <View style={styles.rowRight}>
              <Pressable
                onPress={handleLogout}
                disabled={isBusy}
                style={({ pressed }) => [
                  styles.logoutBtn,
                  (pressed || isBusy) && { opacity: 0.9 },
                ]}
              >
                <Ionicons name="log-out-outline" size={16} color="#fff" />
                <Text style={styles.logoutBtnText}>
                  {closing ? "Saliendo..." : "Cerrar sesión"}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Botón de pruebas: Reiniciar licencia */}
          {__DEV__ && (
            <View style={[styles.rowItem, { justifyContent: "space-between" }]}>
              <Text style={styles.rowLabel}>Reiniciar licencia (demo)</Text>
              <Pressable
                onPress={handleResetLicense}
                disabled={isBusy}
                style={({ pressed }) => [styles.ghostBtn, (pressed || isBusy) && { opacity: 0.98 }]}
              >
                <Text style={styles.ghostBtnText}>Reiniciar</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* FAQ */}
        <View style={styles.cardSoft}>
          <Text style={styles.sectionTitle}>Preguntas frecuentes</Text>
          <FaqItem label="¿Cómo se calcula mi puntaje?" onPress={() => {}} />
          <FaqItem label="¿Cómo cambiar de licencia?" onPress={() => {}} />
          <FaqItem label="Olvidé mi código de credencial" onPress={() => {}} />
        </View>

        <Text style={styles.schedule}>Lun–Sáb 8:00–20:00 (UTC-5)</Text>
        <View style={styles.linksRow}>
          <Pressable onPress={() => {}}>
            <Text style={styles.linkText}>Términos y condiciones</Text>
          </Pressable>
          <View style={{ width: 12 }} />
          <Pressable onPress={() => {}}>
            <Text style={styles.linkText}>Política de privacidad</Text>
          </Pressable>
        </View>

        <View style={{ height: 28 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

/* --- Components --- */

function QuickAction({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.quickItem, pressed && { opacity: 0.95 }]}>
      <View style={styles.quickBox}>
        <Ionicons name={icon} size={20} color="#0F2A46" />
        <Text style={styles.quickLabel} numberOfLines={2} ellipsizeMode="tail">
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

function FaqItem({ label, onPress }: { label: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.faqRow}>
      <Text style={styles.faqText}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
    </Pressable>
  );
}

/* --- Styles --- */

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  title: { fontSize: 24, fontWeight: "800", color: COLORS.navy, marginBottom: 8 },

  cardSoft: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  sectionTitle: { color: COLORS.navy, fontWeight: "800", fontSize: 16 },

  /* Quick actions: 4 en una fila */
  quickGrid: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "nowrap",
    gap: 12,
    paddingHorizontal: 8,
  },
  quickItem: { width: "22%", alignItems: "center" },
  quickBox: {
    backgroundColor: "#fff",
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: "center",
    gap: 6,
    minHeight: 84,
  },
  quickLabel: {
    color: COLORS.text,
    textAlign: "center",
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "600",
  },

  /* Contact rows */
  rowItem: {
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  rowLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  rowLabel: { color: COLORS.text, fontWeight: "700" },
  rowRight: { flexShrink: 1, minWidth: 0, alignItems: "flex-end" },

  wpBtn: {
    backgroundColor: COLORS.success,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    maxWidth: 140,
    alignSelf: "flex-end",
  },
  wpBtnText: { color: "#fff", fontWeight: "800", fontSize: 12 },

  ghostBtn: {
    backgroundColor: COLORS.chip,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  ghostBtnText: { color: COLORS.navy, fontWeight: "800" },

  /* Logout */
  logoutBtn: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  logoutBtnText: { color: "#fff", fontWeight: "800" },

  /* FAQ list */
  faqRow: {
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopColor: COLORS.border,
    borderTopWidth: 1,
  },
  faqText: { color: COLORS.text, fontWeight: "600" },

  /* Footer */
  schedule: { color: COLORS.muted, marginTop: 6 },
  linksRow: { flexDirection: "row", marginTop: 6 },
  linkText: { color: COLORS.navy, fontWeight: "700" },
});
