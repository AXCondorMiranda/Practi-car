'use client'
import React, { useEffect, useMemo, useState } from 'react'
import { SafeAreaView, ScrollView, View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, router } from 'expo-router'
import { storage } from '@/lib/storage'

const COLORS = {
  navy: '#0F2A46',
  bg: '#F7F8FA',
  card: '#FFFFFF',
  border: '#E6E9EF',
  text: '#1A1F29',
  muted: '#95A1B2',
  success: '#2FB463',
  error: '#E23B3B',
  chip: '#EEF1F6',
  btn: '#0F2A46',
}

type QOption = { id: string; label?: string; text: string; isCorrect?: boolean }
type Q = { id: string; text: string; options: QOption[] }
type Attempt = {
  id: string; status: string; totalQuestions: number; correctCount: number;
  score: number | null; passed: boolean | null; timeLimitSec: number | null; timeSpentSec: number | null;
}
type AttemptAnswer = {
  id: string; attemptId: string; questionId: string; selectedOptionId: string | null;
  isCorrect?: boolean; hintUsed?: boolean; hintCount?: number;
}

const fmtTime = (s?: number | null) => {
  if (s == null) return '—'
  const mm = Math.floor(s / 60), ss = s % 60
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`)
  return `${pad(mm)}:${pad(ss)}`
}

const shuffle = <T,>(arr: T[]) => {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function Resultados() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [answers, setAnswers] = useState<AttemptAnswer[]>([])
  const [qs, setQs] = useState<Q[]>([])
  const [filter, setFilter] = useState<'all' | 'ok' | 'bad'>('all')

  useEffect(() => {
    (async () => {
      setLoading(true)
      try {
        const attempts = await storage.get<Attempt[]>('pc_attempts', [])
        const a = attempts.find(x => x.id === id) || null
        setAttempt(a)

        const allAns = await storage.get<AttemptAnswer[]>('pc_attemptAnswers', [])
        setAnswers(allAns.filter(x => x.attemptId === id))

        const snap = await storage.get<Q[]>(`pc_attemptSnapshot_${id}`, [])
        setQs(snap)
      } finally {
        setLoading(false)
      }
    })()
  }, [id])

  // Map de respuestas por pregunta (si no hay respuesta, la tratamos como incorrecta)
  const answersByQ = useMemo(() => {
    const map: Record<string, AttemptAnswer | undefined> = {}
    for (const a of answers) map[a.questionId] = a
    return map
  }, [answers])

  const filtered = useMemo(() => {
    if (!qs.length) return []
    return qs.filter(q => {
      const a = answersByQ[q.id]
      const isOk = a?.isCorrect === true
      // ❗Sin respuesta => incorrecta
      const isBad = a?.isCorrect === false || a?.selectedOptionId == null
      if (filter === 'ok') return isOk
      if (filter === 'bad') return isBad
      return true
    })
  }, [qs, answersByQ, filter])

  if (loading || !attempt) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: COLORS.bg }]}>
        <ActivityIndicator size="large" color={COLORS.navy} />
        <Text style={{ color: COLORS.navy, marginTop: 10 }}>Cargando resultados...</Text>
      </SafeAreaView>
    )
  }

  const total = attempt.totalQuestions
  const score = attempt.score ?? 0
  const correct = attempt.correctCount ?? 0
  const incorrect = Math.max(0, total - correct)

  const onRepeatSame = () => {
    // Repetir este examen (mismas preguntas; opciones se mezclan en tomar.tsx)
    router.replace({ pathname: '/simulacion/tomar', params: { repeatFrom: attempt.id } })
  }
  const onNewExam = () => router.replace('/simulacion/tomar')
  const onHome = () => router.replace('/(tabs)')

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Header resumen */}
        <View style={styles.card}>
          <Text style={styles.title}>Resultados del examen</Text>

          <View style={styles.metricsRow}>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Puntaje</Text>
              <Text style={styles.metricValue}>{score}%</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Aciertos</Text>
              <Text style={styles.metricValue}>{correct}/{total}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Tiempo usado</Text>
              <Text style={styles.metricValue}>
                {fmtTime(attempt.timeSpentSec)}{attempt.timeLimitSec ? ` / ${fmtTime(attempt.timeLimitSec)}` : ''}
              </Text>
            </View>
          </View>

          <View style={styles.actionsRow}>
            <Pressable onPress={onRepeatSame} style={[styles.actionBtn, styles.actionPrimary]}>
              <Ionicons name="refresh" size={16} color="#fff" />
              <Text style={styles.actionPrimaryText}>Repetir este examen</Text>
            </Pressable>
            <Pressable onPress={onNewExam} style={[styles.actionBtn, styles.actionGhost]}>
              <Ionicons name="add-circle-outline" size={16} color={COLORS.navy} />
              <Text style={styles.actionGhostText}>Nuevo examen</Text>
            </Pressable>
          </View>

          <Pressable onPress={onHome} style={[styles.homeBtn]}>
            <Ionicons name="home-outline" size={16} color="#fff" />
            <Text style={styles.homeBtnText}>Volver al inicio</Text>
          </Pressable>
        </View>

        {/* Filtros */}
        <View style={styles.filtersRow}>
          <FilterChip label="Todas" active={filter==='all'} onPress={() => setFilter('all')} />
          <FilterChip label="Correctas" active={filter==='ok'} onPress={() => setFilter('ok')} />
          <FilterChip label="Incorrectas" active={filter==='bad'} onPress={() => setFilter('bad')} />
        </View>

        {/* Detalle por pregunta */}
        <View style={{ gap: 12 }}>
          {filtered.map((q, i) => {
            const a = answersByQ[q.id]
            const selectedId = a?.selectedOptionId ?? null
            const correctOpt = q.options.find(o => o.isCorrect)
            const isOk = a?.isCorrect === true
            // ❗no respondida -> incorrecta visualmente
            const unanswered = selectedId == null

            return (
              <View key={q.id} style={styles.qCard}>
                <View style={styles.qHeader}>
                  <Text style={styles.qIndex}>P{ i + 1 }</Text>
                  <View style={[styles.qBadge, (isOk ? styles.okBadge : styles.badBadge)]}>
                    <Ionicons name={isOk ? 'checkmark-circle' : 'close-circle'} size={14} color="#fff" />
                    <Text style={styles.qBadgeText}>
                      {isOk ? 'Correcta' : (unanswered ? 'Sin responder' : 'Incorrecta')}
                    </Text>
                  </View>
                </View>

                <Text style={styles.qText}>{q.text}</Text>

                <View style={{ marginTop: 8, gap: 8 }}>
                  {q.options.map(opt => {
                    const isSelected = selectedId === opt.id
                    const isCorrect = !!opt.isCorrect
                    const borderColor =
                      isSelected ? (isCorrect ? COLORS.success : COLORS.error) :
                      isCorrect ? COLORS.success : COLORS.border
                    const bg =
                      isSelected ? (isCorrect ? '#EAF7EF' : '#FDEBEC') :
                      isCorrect ? '#EAF7EF' : '#fff'
                    return (
                      <View key={opt.id} style={[styles.optRow, { borderColor, backgroundColor: bg }]}>
                        <Text style={styles.optText}>
                          {opt.label ? `${opt.label}. ` : ''}{opt.text}
                        </Text>
                        {isCorrect && <Ionicons name="checkmark" size={16} color={COLORS.success} />}
                        {isSelected && !isCorrect && <Ionicons name="close" size={16} color={COLORS.error} />}
                      </View>
                    )
                  })}
                </View>
              </View>
            )
          })}
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

function FilterChip({ label, active, onPress }:{ label:string; active:boolean; onPress:()=>void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: 16, padding: 16, gap: 12 },
  title: { color: COLORS.navy, fontWeight: '800', fontSize: 20, textAlign: 'center' },
  metricsRow: { flexDirection: 'row', gap: 10 },
  metric: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 10 },
  metricLabel: { color: COLORS.muted, fontWeight: '700' },
  metricValue: { color: COLORS.navy, fontWeight: '900', fontSize: 18, marginTop: 2 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
  actionPrimary: { backgroundColor: COLORS.btn },
  actionPrimaryText: { color: '#fff', fontWeight: '800' },
  actionGhost: { backgroundColor: COLORS.chip },
  actionGhostText: { color: COLORS.navy, fontWeight: '800' },
  homeBtn: { backgroundColor: COLORS.navy, borderRadius: 12, paddingVertical: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
  homeBtnText: { color: '#fff', fontWeight: '800' },
  filtersRow: { flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: 4 },
  chip: { backgroundColor: COLORS.chip, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 999 },
  chipActive: { backgroundColor: COLORS.navy },
  chipText: { color: COLORS.navy, fontWeight: '700' },
  chipTextActive: { color: '#fff' },
  qCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, padding: 12, gap: 8 },
  qHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  qIndex: { color: COLORS.muted, fontWeight: '800' },
  qBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  okBadge: { backgroundColor: COLORS.success },
  badBadge: { backgroundColor: COLORS.error },
  qBadgeText: { color: '#fff', fontWeight: '800' },
  qText: { color: COLORS.text, fontSize: 16, fontWeight: '700' },
  optRow: { borderWidth: 1, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optText: { color: COLORS.text, fontWeight: '600', flex: 1, paddingRight: 8 },
})
