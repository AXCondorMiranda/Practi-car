'use client'
import { useEffect, useState } from 'react'
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { useAuth } from '@/lib/authStore'
import { mock } from '@/lib/mockApi'

const COLORS = {
  navy: '#0F2A46',
  navyText: '#0F2A46',
  bg: '#F7F8FA',
  card: '#FFFFFF',
  muted: '#95A1B2',
  border: '#E6E9EF',
  successBg: '#E9F7EC',
  successText: '#1E7A45',
  chip: '#EEF1F6',
  dark: '#1A1F29',
}

export default function HomeScreen() {
  const router = useRouter()
  const { user, hydrate } = useAuth()
  const [licenseName, setLicenseName] = useState<string | null>(null)

  // Rehidrata sesión al montar
  useEffect(() => { void hydrate() }, [hydrate])

  // Cuando cambie la licencia del user, resuelve el nombre legible
  useEffect(() => {
    (async () => {
      if (!user?.selectedLicenseId) { setLicenseName(null); return }
      const all = await mock.licenseTypes()
      const lic = all.find(l => l.id === user.selectedLicenseId)
      setLicenseName(lic ? `${lic.code} – ${lic.name}` : null)
    })()
  }, [user?.selectedLicenseId])

  const hasLicense = !!user?.selectedLicenseId

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <Text style={styles.appTitle}>Practi-car</Text>

        {/* Título examen + badge */}
        <View style={{ gap: 8 }}>
          <Text style={styles.examTitle}>
            Examen de conocimientos–{'\n'}
            {licenseName ?? 'Sin licencia'}
          </Text>

          {hasLicense ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Licencia: {licenseName}</Text>
            </View>
          ) : (
            <Pressable
              onPress={() => router.push('/licencia')}
              style={[styles.badge, { backgroundColor: COLORS.chip }]}
            >
              <Text style={{ color: COLORS.navy, fontWeight: '700' }}>Elegir licencia</Text>
            </Pressable>
          )}
        </View>

        {/* Botón primario: Iniciar simulación */}
        <Pressable
          onPress={() => router.push('/simulacion/tomar')}
          disabled={!hasLicense}
          style={({ pressed }) => [
            styles.primaryBtn,
            (pressed || !hasLicense) && { opacity: 0.85 },
          ]}
        >
          <Ionicons name="steering" size={22} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>Iniciar simulación</Text>
        </Pressable>

        {/* Botón secundario: Práctica por temas */}
        <Pressable
          onPress={() => router.push('/temas')}
          disabled={!hasLicense}
          style={({ pressed }) => [
            styles.secondaryBtn,
            (pressed || !hasLicense) && { opacity: 0.95 },
          ]}
        >
          <Ionicons name="reader-outline" size={22} color={COLORS.navy} />
          <Text style={styles.secondaryBtnText}>Práctica por temas</Text>
        </Pressable>

        {/* Progreso de estudio (placeholder) */}
        <View style={styles.block}>
          <Text style={styles.blockTitle}>Progreso de estudio</Text>

          <View style={{ gap: 6 }}>
            <Text style={styles.rowText}>
              <Text style={{ fontWeight: '600', color: COLORS.dark }}>Aciertos: 82%</Text>
            </Text>

            <View style={styles.pillsRow}>
              <View style={styles.pill}><Text style={styles.pillText}>14/20</Text></View>
              <View style={styles.pill}><Text style={styles.pillText}>16/20</Text></View>
              <View style={styles.pill}><Text style={styles.pillText}>18/20</Text></View>
            </View>

            <Text style={[styles.rowText, { marginTop: 4 }]}>
              Última nota: <Text style={{ fontWeight: '600' }}>6</Text>
            </Text>
          </View>
        </View>

        {/* Tips de examen */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Tips de examen</Text>
          <View style={{ gap: 8, marginTop: 8 }}>
            <Bullet>Gestiona el tiempo</Bullet>
            <Bullet>Evita errores frecuentes</Bullet>
            <Bullet>Revisa señales</Bullet>
          </View>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

/** Bullet simple */
function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.navy }} />
      <Text style={{ color: COLORS.dark, fontSize: 16 }}>{children}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16 },
  appTitle: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.navyText,
    marginBottom: 8,
  },
  examTitle: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    color: COLORS.navyText,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  badgeText: { color: COLORS.successText, fontWeight: '600' },

  primaryBtn: {
    marginTop: 8,
    backgroundColor: COLORS.navy,
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 16,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },

  secondaryBtn: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 16,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { color: COLORS.navy, fontSize: 18, fontWeight: '700' },

  block: { marginTop: 8, gap: 10 },
  blockTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navyText },
  rowText: { color: COLORS.dark, fontSize: 16 },
  pillsRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  pill: { backgroundColor: COLORS.chip, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 10 },
  pillText: { color: COLORS.dark, fontWeight: '600' },

  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    marginTop: 4,
  },
  cardTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navyText },
})
