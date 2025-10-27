// app/ayuda/faq.tsx
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
    Animated, Easing, // <-- AÑADIR ESTO
    LayoutAnimation,
    Linking,
    Platform,
    Pressable,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    UIManager,
    View
} from "react-native";

const COLORS = {
  navy: "#0F2A46",
  text: "#1A1F29",
  muted: "#5B6676",
  bg: "#F7F8FA",
  card: "#FFFFFF",
  border: "#E6E9EF",
  wp: "#25D366",
};

type QA = { q: string; a: string };

const FAQS: QA[] = [
  {
    q: "¿Puedo cambiar de licencia después de confirmar?",
    a: "No. Una vez confirmada la licencia, no podrás cambiarla desde la app. Si te equivocaste, contáctanos para ayudarte.",
  },
  {
    q: "¿Qué hago si elegí la licencia equivocada?",
    a: "Escríbenos por WhatsApp y validaremos el cambio manualmente. Ten a la mano tu DNI y tu código.",
  },
  {
    q: "¿Por qué no veo la pantalla de selección de licencia?",
    a: "Si ya elegiste una licencia, no volverá a mostrarse. Puedes ver la licencia actual desde Inicio.",
  },
  {
    q: "¿Puedo practicar preguntas de otra licencia?",
    a: "Sí, puedes practicar por temas generales, pero las simulaciones se ajustan a tu licencia seleccionada.",
  },
  {
    q: "¿Cómo verifico mi licencia actual?",
    a: "En Inicio verás un chip con tu licencia actual. Si no aparece, cierra y vuelve a abrir la app.",
  },
];

// Habilita LayoutAnimation en Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type FAQItemProps = {
  item: QA;
  open: boolean;
  onToggle: () => void;
};

function FAQItem({
  item,
  open,
  onToggle,
}: {
  item: QA;
  open: boolean;
  onToggle: () => void;
}) {
  const DURATION = 220;

  // Montaje controlado: al abrir montamos; al cerrar animamos y desmontamos al final
  const [mounted, setMounted] = React.useState(open);

  // Anim values
  const fade = React.useRef(new Animated.Value(open ? 1 : 0)).current;
  const slide = React.useRef(new Animated.Value(open ? 0 : -10)).current; // -10px -> 0

  // Sincroniza montaje y animaciones
  React.useEffect(() => {
    if (open) {
      // si se abre: montar y animar entrada
      if (!mounted) setMounted(true);
      Animated.parallel([
        Animated.timing(fade, {
          toValue: 1,
          duration: DURATION,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(slide, {
          toValue: 0,
          duration: DURATION,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // si se cierra: animar salida y desmontar al final
      Animated.parallel([
        Animated.timing(fade, {
          toValue: 0,
          duration: DURATION,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(slide, {
          toValue: -10,
          duration: DURATION,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [open]);

  return (
    <View style={styles.card}>
      <Pressable onPress={onToggle} style={styles.row}>
        <Text style={styles.question}>{item.q}</Text>
        <Ionicons
          name={open ? "chevron-up" : "chevron-forward"}
          size={18}
          color={COLORS.muted}
        />
      </Pressable>

      {mounted && (
        <Animated.View
          style={[
            styles.answerWrap,
            {
              opacity: fade,
              transform: [{ translateY: slide }],
            },
          ]}
        >
          <Text style={styles.answer}>{item.a}</Text>
        </Animated.View>
      )}
    </View>
  );
}


export default function FAQScreen() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (i: number) => {
  LayoutAnimation.configureNext({
    duration: 260,
    create:  { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
    update:  { type: LayoutAnimation.Types.easeInEaseOut },
    delete:  { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
  });
  setOpenIndex(prev => (prev === i ? null : i));
};



  const openWhatsApp = async () => {
    const url = `https://wa.me/51999999999?text=${encodeURIComponent(
      "Hola, tengo dudas sobre mi licencia en Practi-car."
    )}`;
    if (await Linking.canOpenURL(url)) {
      Linking.openURL(url);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={COLORS.navy} />
          </Pressable>
          <Text style={styles.title}>Preguntas{"\n"}frecuentes</Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={{ gap: 12 }}>
          {FAQS.map((it, i) => (
            <FAQItem
              key={i}
              item={it}
              open={openIndex === i}
              onToggle={() => toggle(i)}
            />
          ))}
        </View>

        {/* CTA WhatsApp */}
        <Pressable
          onPress={openWhatsApp}
          style={({ pressed }) => [styles.wpCard, pressed && { opacity: 0.95 }]}
        >
          <Ionicons name="logo-whatsapp" size={22} color="#fff" />
          <View style={{ flex: 1 }}>
            <Text style={styles.wpTitle}>¿Aún tienes dudas?</Text>
            <Text style={styles.wpSub}>Contáctanos por WhatsApp</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#fff" />
        </Pressable>

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 12 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  backBtn: { width: 24, height: 24, alignItems: "center", justifyContent: "center" },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: COLORS.navy,
    lineHeight: 32,
    textAlign: "center",
  },

  card: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 14,
    overflow: "hidden",
  },
  row: {
    paddingHorizontal: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  question: {
    flex: 1,
    flexShrink: 1, // evita que el texto empuje el icono
    color: COLORS.text,
    fontWeight: "800",
    fontSize: 16,
    paddingRight: 10,
  },
  answerWrap: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#FAFBFD",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  answer: { color: COLORS.muted, lineHeight: 20 },

  wpCard: {
    marginTop: 14,
    backgroundColor: COLORS.wp,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  wpTitle: { color: "#fff", fontWeight: "800" },
  wpSub: { color: "#fff" },
});
