// app/simulacion/tomar.tsx
'use client'
import React, { useEffect, useMemo, useRef, useState, useLayoutEffect } from 'react'
import { View, Text, Pressable, StyleSheet, SafeAreaView, ActivityIndicator, ScrollView, Alert, LayoutAnimation, Platform, UIManager } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as Speech from 'expo-speech'
import { useLocalSearchParams, router, useNavigation } from 'expo-router'
import { useAuth } from '@/lib/authStore'
import { mock } from '@/lib/mockApi'
import { storage } from '@/lib/storage'

export const options = { headerShown: false } // ← 1er seguro

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true)
}

const COLORS = { navy:'#0F2A46', bg:'#F7F8FA', card:'#FFFFFF', border:'#E6E9EF', text:'#1A1F29', muted:'#95A1B2', btn:'#0F2A46', success:'#2FB463', chip:'#EEF1F6' }

type QOption = { id: string; label?: string; text: string; isCorrect?: boolean }
type Q = { id: string; text: string; options: QOption[] }

const PER_QUESTION_SEC = 54
const shuffle = <T,>(a:T[]) => a.map(x=>x).sort(()=>Math.random()-0.5)
const sample  = <T,>(a:T[], n:number) => shuffle(a).slice(0,n)

export default function TomarExamen() {
  // 2º y 3º seguro: oculta header del screen y de sus padres
  const navigation = useNavigation()
  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false, header: () => null, headerBackVisible: false, title: '' })
    const p1 = (navigation as any).getParent?.()
    p1?.setOptions?.({ headerShown: false })
    const p2 = p1?.getParent?.()
    p2?.setOptions?.({ headerShown: false })
  }, [navigation])

  const { user } = useAuth()
  const params = useLocalSearchParams<{ repeatFrom?: string }>()
  const [loading, setLoading] = useState(true)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [questions, setQuestions] = useState<Q[]>([])
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [remaining, setRemaining] = useState(0)
  const [navOpen, setNavOpen] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const timerRef = useRef<NodeJS.Timer | null>(null)

  const current = questions[idx]
  const total   = questions.length

  useEffect(() => {
    (async () => {
      try {
        if (!user?.selectedLicenseId) { Alert.alert('Selecciona una licencia primero'); router.replace('/licencia'); return }
        setLoading(true)

        const repeatFrom = params.repeatFrom as string | undefined
        if (repeatFrom) {
          const snap = await storage.get<Q[]>(`pc_attemptSnapshot_${repeatFrom}`, [])
          if (!snap.length) { Alert.alert('No se pudo repetir', 'No hay snapshot disponible.'); router.replace('/(tabs)'); return }
          const a = await mock.createAttempt({ kind:'simulation' as any, licenseId:user.selectedLicenseId, totalQuestions:snap.length, timeLimitSec:snap.length*PER_QUESTION_SEC })
          setAttemptId(a.id); setQuestions(snap); setRemaining(Math.max(1, snap.length*PER_QUESTION_SEC))
          return
        }

        const qs = await mock.questionsBy({ licenseId: user.selectedLicenseId })
        if (!qs.length) { Alert.alert('Sin preguntas', 'No hay preguntas para tu licencia.'); router.replace('/(tabs)'); return }
        const pick = sample(qs, 10) as unknown as Q[]
        const a = await mock.createAttempt({ kind:'simulation' as any, licenseId:user.selectedLicenseId, totalQuestions:pick.length, timeLimitSec:pick.length*PER_QUESTION_SEC })
        setAttemptId(a.id); setQuestions(pick); setRemaining(Math.max(1, pick.length*PER_QUESTION_SEC))
        await storage.set(`pc_attemptSnapshot_${a.id}`, pick)
      } catch { Alert.alert('Error', 'No se pudieron cargar las preguntas'); router.replace('/(tabs)') }
      finally { setLoading(false) }
    })()
  }, [user?.selectedLicenseId, params.repeatFrom])

  useEffect(() => {
    if (loading || total === 0) return
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current as NodeJS.Timer)
          if (attemptId) void mock.finishAttempt(attemptId, 90, (questions.length*PER_QUESTION_SEC))
          router.replace({ pathname: '/simulacion/resultados', params: { id: attemptId ?? '' } })
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [loading, total, attemptId])

  const stopVoice = () => { if (speaking) Speech.stop(); setSpeaking(false) }
  const speakCurrent = () => {
    if (!current) return
    stopVoice()
    const text = [`Pregunta ${idx+1}. ${current.text}`, ...current.options.map(o => `${o.label ?? ''}. ${o.text}`)].join('. ')
    setSpeaking(true)
    Speech.speak(text, { language:'es-ES', rate:1.0, onDone:()=>setSpeaking(false), onStopped:()=>setSpeaking(false), onError:()=>setSpeaking(false) })
  }

  const onSelect = async (qId: string, optionId: string) => {
    setAnswers(p => ({ ...p, [qId]: optionId }))
    if (attemptId) await mock.answer(attemptId, { questionId: qId, selectedOptionId: optionId })
  }
  const goTo  = (t:number) => { if (t>=0 && t<total) { stopVoice(); setIdx(t) } }
  const onPrev = () => goTo(idx-1)
  const onNext = () => (idx+1<total ? goTo(idx+1) : tryFinish())

  const unanswered = useMemo(() => questions.filter(q => !answers[q.id]).length, [answers, questions])

  const finishAndGo = async () => {
    if (!attemptId) return
    const used = (questions.length * PER_QUESTION_SEC) - remaining
    await mock.finishAttempt(attemptId, 90, used)
    router.replace({ pathname: '/simulacion/resultados', params: { id: attemptId } })
  }
  const tryFinish = () => {
    if (unanswered > 0) {
      Alert.alert('Finalizar examen', `Tienes ${unanswered} sin responder. ¿Finalizar?`,
        [{ text:'Seguir', style:'cancel' }, { text:'Finalizar', style:'destructive', onPress: finishAndGo }])
      return
    }
    finishAndGo()
  }

  const fmtTime = (s:number) => {
    const mm = Math.floor(s/60), ss = s%60
    const pad = (n:number)=> n<10?`0${n}`:`${n}`
    return `${pad(mm)}:${pad(ss)}`
  }

  if (loading) return (
    <SafeAreaView style={[styles.center,{backgroundColor:COLORS.bg}]}>
      <ActivityIndicator size="large" color={COLORS.navy}/>
      <Text style={{color:COLORS.navy, marginTop:10}}>Cargando examen...</Text>
    </SafeAreaView>
  )
  if (!current) return (
    <SafeAreaView style={[styles.center,{backgroundColor:COLORS.bg}]}>
      <Text style={{color:COLORS.text}}>No hay preguntas disponibles</Text>
    </SafeAreaView>
  )

  const selectedId = answers[current.id]

  return (
    <SafeAreaView style={{ flex:1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Simulación de examen</Text>
          <View style={styles.headerRow}>
            <Text style={styles.progress}>Pregunta {idx+1} de {total}</Text>
            <View style={{ flexDirection:'row', alignItems:'center', gap:8 }}>
              <Pressable onPress={speaking? stopVoice : speakCurrent}
                style={[styles.iconBtn, speaking && { backgroundColor:'#EAF7EF', borderColor:COLORS.success }]}>
                <Ionicons name={speaking? 'volume-mute':'volume-high'} size={18} color={speaking? COLORS.success: COLORS.navy}/>
              </Pressable>
              <View style={styles.timePill}>
                <Ionicons name='time-outline' size={14} color={COLORS.navy}/>
                <Text style={styles.timeText}>{fmtTime(remaining)}</Text>
              </View>
            </View>
          </View>

          <View style={styles.progressBarWrap}>
            <View style={[styles.progressBarFill, { width: `${((idx)/Math.max(1,total))*100}%` }]} />
          </View>

          <View style={{ marginTop:6 }}>
            <Pressable
              onPress={() => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setNavOpen(v=>!v) }}
              style={styles.accordionHeader}
            >
              <View style={{ flexDirection:'row', alignItems:'center', gap:8 }}>
                <Ionicons name='list-outline' size={18} color={COLORS.navy}/>
                <Text style={styles.accTitle}>Preguntas ({total})</Text>
              </View>
              <Ionicons name={navOpen? 'chevron-up':'chevron-down'} size={18} color={COLORS.navy}/>
            </Pressable>

            {navOpen && (
              <View style={styles.accordionBody}>
                <View style={styles.navGrid}>
                  {questions.map((q,i)=> {
                    const answered = !!answers[q.id]
                    const isCurrent = i===idx
                    return (
                      <Pressable key={q.id} onPress={()=>goTo(i)}
                        style={[
                          styles.navItem,
                          isCurrent && styles.navItemCurrent,
                          answered && styles.navItemAnswered,
                        ]}>
                        <Text style={[
                          styles.navItemText,
                          isCurrent && styles.navItemTextCurrent,
                          answered && styles.navItemTextAnswered,
                        ]}>{i+1}</Text>
                      </Pressable>
                    )
                  })}
                </View>
              </View>
            )}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.question}>{current.text}</Text>
          <View style={{ marginTop:10, gap:10 }}>
            {current.options.map(opt => {
              const selected = selectedId === opt.id
              return (
                <Pressable key={opt.id} onPress={()=>onSelect(current.id,opt.id)}
                  style={[styles.option, selected && { borderColor: COLORS.navy, backgroundColor:'#EAF0F6' }]}>
                  <Text style={[styles.optionText, selected && { color: COLORS.navy }]}>
                    {opt.label? `${opt.label}. `:''}{opt.text}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        </View>

        <View style={styles.controlsRow}>
          <Pressable onPress={()=>goTo(idx-1)} disabled={idx===0} style={[styles.ctrlBtn, idx===0 && styles.ctrlBtnDisabled]}>
            <Ionicons name='chevron-back' size={18} color='#fff'/><Text style={styles.ctrlBtnText}>Anterior</Text>
          </Pressable>
          {idx+1<total ? (
            <Pressable onPress={()=>goTo(idx+1)} style={styles.ctrlBtn}>
              <Text style={styles.ctrlBtnText}>Siguiente</Text><Ionicons name='chevron-forward' size={18} color='#fff'/>
            </Pressable>
          ) : (
            <Pressable onPress={tryFinish} style={[styles.ctrlBtn, { backgroundColor: COLORS.success }]}>
              <Ionicons name='checkmark-circle' size={18} color='#fff'/><Text style={styles.ctrlBtnText}>Finalizar</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  content:{ padding:20, gap:16 },
  header:{ alignItems:'stretch', gap:8 },
  headerRow:{ flexDirection:'row', alignItems:'center', justifyContent:'space-between' },
  title:{ fontSize:22, fontWeight:'800', color:COLORS.navy, textAlign:'center' },
  progress:{ color:COLORS.muted, fontWeight:'600' },
  iconBtn:{ borderWidth:1, borderColor:COLORS.border, backgroundColor:'#fff', width:34, height:34, borderRadius:10, alignItems:'center', justifyContent:'center' },
  timePill:{ flexDirection:'row', alignItems:'center', gap:6, backgroundColor:COLORS.chip, paddingHorizontal:10, paddingVertical:6, borderRadius:999 },
  timeText:{ color:COLORS.navy, fontWeight:'800' },
  progressBarWrap:{ height:8, backgroundColor:'#E9EDF3', borderRadius:999, overflow:'hidden' },
  progressBarFill:{ height:'100%', backgroundColor:COLORS.navy },
  accordionHeader:{ backgroundColor:'#fff', borderWidth:1, borderColor:COLORS.border, borderRadius:12, paddingHorizontal:12, paddingVertical:10, flexDirection:'row', alignItems:'center', justifyContent:'space-between' },
  accTitle:{ color:COLORS.navy, fontWeight:'800' },
  accordionBody:{ marginTop:8, backgroundColor:'#fff', borderWidth:1, borderColor:COLORS.border, borderRadius:12, padding:10 },
  navGrid:{ flexDirection:'row', flexWrap:'wrap', gap:8 },
  navItem:{ width:36, height:36, borderRadius:8, borderWidth:1, borderColor:COLORS.border, alignItems:'center', justifyContent:'center', backgroundColor:'#fff' },
  navItemCurrent:{ borderColor:COLORS.navy, backgroundColor:'#EAF0F6' },
  navItemAnswered:{ borderColor:COLORS.success, backgroundColor:'#EAF7EF' },
  navItemText:{ color:COLORS.text, fontWeight:'700' },
  navItemTextCurrent:{ color:COLORS.navy },
  navItemTextAnswered:{ color:COLORS.success },
  card:{ backgroundColor:COLORS.card, borderRadius:16, borderWidth:1, borderColor:COLORS.border, padding:16 },
  question:{ color:COLORS.text, fontSize:17, fontWeight:'700', marginBottom:6 },
  option:{ borderWidth:1, borderColor:COLORS.border, borderRadius:12, paddingVertical:12, paddingHorizontal:14 },
  optionText:{ color:COLORS.text, fontWeight:'600' },
  controlsRow:{ flexDirection:'row', justifyContent:'space-between', gap:12 },
  ctrlBtn:{ flex:1, backgroundColor:COLORS.btn, borderRadius:14, paddingVertical:14, alignItems:'center', justifyContent:'center', flexDirection:'row', gap:6 },
  ctrlBtnDisabled:{ opacity:0.5 },
  ctrlBtnText:{ color:'#fff', fontWeight:'800', fontSize:16 },
  center:{ flex:1, justifyContent:'center', alignItems:'center' },
})
