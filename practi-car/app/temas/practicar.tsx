// app/temas/practicar.tsx
'use client'
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { SafeAreaView, ScrollView, View, Text, Pressable, StyleSheet, ActivityIndicator, Alert, LayoutAnimation, Platform, UIManager } from 'react-native'
import { useLocalSearchParams, useNavigation } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import * as Speech from 'expo-speech'
import { useAuth } from '@/lib/authStore'
import { mock } from '@/lib/mockApi'
import { storage } from '@/lib/storage'

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true)
}

const COLORS = {
  navy: '#0F2A46',
  bg: '#F7F8FA',
  card: '#FFFFFF',
  border: '#E6E9EF',
  text: '#1A1F29',
  muted: '#95A1B2',
  btn: '#0F2A46',
  success: '#2FB463',
  chip: '#EEF1F6',
  error: '#E23B3B',
}

type QOption = { id: string; label?: string; text: string; isCorrect?: boolean }
type Q = { id: string; text: string; topic?: string; options: QOption[] }

const PER_QUESTION_SEC = 54
const shuffle = <T,>(a:T[]) => a.map(x=>x).sort(()=>Math.random()-0.5)

export default function PracticarTemas() {
  // mata cualquier header heredado
  const navigation = useNavigation()
  useLayoutEffect(() => {
    navigation.setOptions?.({ headerShown: false, header: () => null, title: '' })
    const p1 = (navigation as any).getParent?.(); p1?.setOptions?.({ headerShown: false })
    const p2 = p1?.getParent?.();                p2?.setOptions?.({ headerShown: false })
  }, [navigation])

  const { user } = useAuth()
  const params = useLocalSearchParams<{
    temas?: string
    cantidad?: string
    limite?: string
    mezclar?: string
    repetirFalladas?: string
  }>()
  const selectedTopics = useMemo<string[]>(() => {
    try { return JSON.parse(params.temas ?? '[]') } catch { return [] }
  }, [params.temas])

  const cantidad = Math.max(1, parseInt(params.cantidad ?? '20', 10) || 20)
  const mezclar = (params.mezclar ?? 'true') === 'true'
  const repetirFalladas = (params.repetirFalladas ?? 'true') === 'true'
  const limiteTxt = params.limite ?? '30 min'
  const timeLimitSec = limiteTxt === 'Sin límite' ? null : (limiteTxt === '45 min' ? 45*60 : 30*60)

  const [loading, setLoading] = useState(true)
  const [questions, setQuestions] = useState<Q[]>([])
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [remaining, setRemaining] = useState(timeLimitSec ?? Number.MAX_SAFE_INTEGER)
  const [navOpen, setNavOpen] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [filter, setFilter] = useState<'all'|'correct'|'wrong'>('all')
  const timerRef = useRef<NodeJS.Timer | null>(null)

  // Cargar
  useEffect(() => {
    (async () => {
      try {
        if (!user?.selectedLicenseId) { Alert.alert('Selecciona una licencia primero'); return }
        setLoading(true)

        const all = await mock.questionsBy({ licenseId: user.selectedLicenseId })
        let pool = selectedTopics.length ? all.filter(q => selectedTopics.includes(q.topic ?? '')) : all

        if (!pool.length) {
          Alert.alert('Sin preguntas', 'No hay preguntas para los temas seleccionados.')
          setQuestions([]); return
        }

        // Repetir falladas: priorizar IDs guardadas
        if (repetirFalladas) {
          const key = `pc_wrongByTopic_${user.selectedLicenseId}`
          const wrongMap = await storage.get<Record<string, string[]>>(key, {})
          const wrongIds = selectedTopics.flatMap(t => wrongMap[t] ?? [])
          const wrongFirst = pool.filter(q => wrongIds.includes(q.id))
          const others = pool.filter(q => !wrongIds.includes(q.id))
          pool = [...wrongFirst, ...others]
        }

        if (mezclar) pool = shuffle(pool)
        const pick = pool.slice(0, cantidad) as Q[]
        setQuestions(pick)

        // Tiempo: si sin límite, ningún timer “real”; si hay límite, calculado
        setRemaining(timeLimitSec ?? (pick.length * PER_QUESTION_SEC))
      } catch {
        Alert.alert('Error', 'No se pudo cargar la práctica.')
      } finally {
        setLoading(false)
      }
    })()
  }, [user?.selectedLicenseId, params.temas, params.cantidad, params.mezclar, params.repetirFalladas, params.limite])

  // Timer
  useEffect(() => {
    if (loading || showResults || !questions.length) return
    if (timeLimitSec == null) return // sin límite
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current as NodeJS.Timer)
          setShowResults(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [loading, showResults, timeLimitSec, questions.length])

  // TTS
  const stopVoice = () => { if (speaking) Speech.stop(); setSpeaking(false) }
  const speak = (text: string) => {
    stopVoice()
    setSpeaking(true)
    Speech.speak(text, { language:'es-ES', rate: 1.0, onDone:()=>setSpeaking(false), onStopped:()=>setSpeaking(false), onError:()=>setSpeaking(false) })
  }
  const speakCurrent = () => {
    const q = questions[idx]; if (!q) return
    const text = [`Pregunta ${idx+1}. ${q.text}`, ...q.options.map(o => `${o.label ?? ''}. ${o.text}`)].join('. ')
    speak(text)
  }

  const goTo = (t:number) => { if (t>=0 && t<questions.length) { stopVoice(); setIdx(t) } }
  const onSelect = (qId:string, optId:string) => setAnswers(p => ({ ...p, [qId]: optId }))

  // Resultado
  const evals = useMemo(() => {
    return questions.map(q => {
      const selected = answers[q.id]
      const correctOpt = q.options.find(o => o.isCorrect)
      const isCorrect = !!(selected && correctOpt && selected === correctOpt.id)
      return { q, selected, correctId: correctOpt?.id, isCorrect }
    })
  }, [answers, questions])

  const correctCount = evals.filter(e => e.isCorrect).length
  const wrongCount   = evals.length - correctCount

  // Guardar falladas por tema para próximos entrenos
  const persistWrongs = async () => {
    try {
      if (!user?.selectedLicenseId) return
      const key = `pc_wrongByTopic_${user.selectedLicenseId}`
      const map = await storage.get<Record<string, string[]>>(key, {})
      for (const e of evals) {
        const t = e.q.topic ?? 'general'
        if (!map[t]) map[t] = []
        // Si está mal o sin responder => añadir
        if (!e.isCorrect) {
          if (!map[t].includes(e.q.id)) map[t].push(e.q.id)
        } else {
          // si ahora la acertó, limpiarla de la lista
          map[t] = map[t].filter(id => id !== e.q.id)
        }
      }
      await storage.set(key, map)
    } catch {}
  }

  const finalizar = async () => {
    await persistWrongs()
    setShowResults(true)
  }

  const repeatSameShuffled = () => {
    // repite las mismas preguntas, pero mezcladas
    stopVoice()
    const shuffled = shuffle(questions)
    setAnswers({})
    setIdx(0)
    setShowResults(false)
    setQuestions(shuffled)
    setRemaining(timeLimitSec ?? (shuffled.length * PER_QUESTION_SEC))
  }

  const newPractice = () => {
    // simplemente recarga el efecto cambiando un “seed” interno
    Alert.alert('Nueva práctica', 'Vuelve atrás y configura otros temas o cantidad.')
  }

  const fmtTime = (s:number) => {
    if (timeLimitSec == null) return '—'
    const mm = Math.floor(s/60), ss = s%60
    const pad = (n:number)=> n<10?`0${n}`:`${n}`
    return `${pad(mm)}:${pad(ss)}`
  }

  if (loading) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: COLORS.bg }]}>
        <ActivityIndicator size="large" color={COLORS.navy} />
        <Text style={{ color: COLORS.navy, marginTop: 10 }}>Preparando práctica…</Text>
      </SafeAreaView>
    )
  }

  if (showResults) {
    const filtered = evals.filter(e =>
      filter === 'all' ? true : filter === 'correct' ? e.isCorrect : !e.isCorrect
    )
    return (
      <SafeAreaView style={{ flex:1, backgroundColor: COLORS.bg }}>
        <ScrollView contentContainerStyle={{ padding:20, gap:14 }}>
          <Text style={styles.title}>Resumen de práctica</Text>
          <Text style={{ color: COLORS.muted }}>
            Correctas: {correctCount} · Incorrectas / sin responder: {wrongCount}
          </Text>

          {/* Filtros */}
          <View style={{ flexDirection:'row', gap:8 }}>
            <Chip label="Todas" active={filter==='all'} onPress={()=>setFilter('all')} />
            <Chip label="Correctas" active={filter==='correct'} onPress={()=>setFilter('correct')} />
            <Chip label="Incorrectas" active={filter==='wrong'} onPress={()=>setFilter('wrong')} />
          </View>

          {/* Lista resumida */}
          <View style={{ gap:10 }}>
            {filtered.map((e, i) => (
              <View key={e.q.id} style={[styles.resCard, !e.isCorrect && { borderColor: COLORS.error }]}>
                <Text style={styles.resQ}>{i+1}. {e.q.text}</Text>
                <View style={{ gap:6 }}>
                  {e.q.options.map(o => {
                    const isSel = e.selected === o.id
                    const isOk = o.isCorrect
                    return (
                      <View key={o.id}
                        style={[
                          styles.resOpt,
                          isOk && { backgroundColor:'#EAF7EF', borderColor:COLORS.success },
                          isSel && !isOk && { backgroundColor:'#FCEAEA', borderColor:'#F3B0B0' },
                        ]}>
                        <Text style={[
                          styles.resOptText,
                          isOk && { color: COLORS.success },
                          isSel && !isOk && { color: COLORS.error }
                        ]}>
                          {o.label ? `${o.label}. `:''}{o.text}
                        </Text>
                      </View>
                    )
                  })}
                </View>
              </View>
            ))}
          </View>

          {/* Acciones */}
          <View style={{ flexDirection:'row', gap:10 }}>
            <Pressable onPress={repeatSameShuffled} style={[styles.btn, { flex:1 }]}>
              <Text style={styles.btnText}>Repetir (mismas)</Text>
            </Pressable>
            <Pressable onPress={newPractice} style={[styles.btnOutline, { flex:1 }]}>
              <Text style={styles.btnOutlineText}>Nueva práctica</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    )
  }

  const q = questions[idx]
  const total = questions.length
  const selectedId = answers[q?.id ?? '']

  return (
    <SafeAreaView style={{ flex:1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={{ padding:20, gap:16 }} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Práctica por temas</Text>
          <View style={styles.headerRow}>
            <Text style={styles.progress}>Pregunta {idx+1} de {total}</Text>
            <View style={{ flexDirection:'row', alignItems:'center', gap:8 }}>
              <Pressable onPress={speaking ? (()=>{Speech.stop(); setSpeaking(false)}) : () => {
                const text = [`Pregunta ${idx+1}. ${q?.text ?? ''}`, ...(q?.options ?? []).map(o => `${o.label ?? ''}. ${o.text}`)].join('. ')
                speak(text)
              }} style={[styles.iconBtn, speaking && { backgroundColor:'#EAF7EF', borderColor: COLORS.success }]}>
                <Ionicons name={speaking ? 'volume-mute':'volume-high'} size={18} color={speaking? COLORS.success: COLORS.navy}/>
              </Pressable>
              <View style={styles.timePill}><Ionicons name='time-outline' size={14} color={COLORS.navy}/><Text style={styles.timeText}>{fmtTime(remaining)}</Text></View>
            </View>
          </View>

          <View style={styles.progressBarWrap}><View style={[styles.progressBarFill, { width: `${(idx/Math.max(1,total))*100}%` }]} /></View>

          <View style={{ marginTop:6 }}>
            <Pressable onPress={() => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setNavOpen(v=>!v) }} style={styles.accordionHeader}>
              <View style={{ flexDirection:'row', alignItems:'center', gap:8 }}>
                <Ionicons name='list-outline' size={18} color={COLORS.navy} />
                <Text style={styles.accTitle}>Preguntas ({total})</Text>
              </View>
              <Ionicons name={navOpen ? 'chevron-up':'chevron-down'} size={18} color={COLORS.navy} />
            </Pressable>
            {navOpen && (
              <View style={styles.accordionBody}>
                <View style={styles.navGrid}>
                  {questions.map((qq, i) => {
                    const answered = !!answers[qq.id]; const isCurrent = i===idx
                    return (
                      <Pressable key={qq.id} onPress={()=>{stopVoice(); setIdx(i)}}
                        style={[styles.navItem, isCurrent && styles.navItemCurrent, answered && styles.navItemAnswered]}>
                        <Text style={[styles.navItemText, isCurrent && styles.navItemTextCurrent, answered && styles.navItemTextAnswered]}>{i+1}</Text>
                      </Pressable>
                    )
                  })}
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Pregunta */}
        <View style={styles.card}>
          <Text style={styles.question}>{q?.text}</Text>
          <View style={{ marginTop:10, gap:10 }}>
            {(q?.options ?? []).map(o => {
              const selected = selectedId === o.id
              return (
                <Pressable key={o.id} onPress={()=>onSelect(q.id, o.id)}
                  style={[styles.option, selected && { borderColor: COLORS.navy, backgroundColor:'#EAF0F6' }]}>
                  <Text style={[styles.optionText, selected && { color: COLORS.navy }]}>{o.label ? `${o.label}. `:''}{o.text}</Text>
                </Pressable>
              )
            })}
          </View>
        </View>

        {/* Controles */}
        <View style={styles.controlsRow}>
          <Pressable onPress={()=>setIdx(p=>Math.max(0,p-1))} disabled={idx===0} style={[styles.ctrlBtn, idx===0 && styles.ctrlBtnDisabled]}>
            <Ionicons name='chevron-back' size={18} color='#fff'/><Text style={styles.ctrlBtnText}>Anterior</Text>
          </Pressable>
          {idx+1<total ? (
            <Pressable onPress={()=>setIdx(p=>Math.min(total-1,p+1))} style={styles.ctrlBtn}>
              <Text style={styles.ctrlBtnText}>Siguiente</Text><Ionicons name='chevron-forward' size={18} color='#fff'/>
            </Pressable>
          ) : (
            <Pressable onPress={finalizar} style={[styles.ctrlBtn, { backgroundColor: COLORS.success }]}>
              <Ionicons name='checkmark-circle' size={18} color='#fff'/><Text style={styles.ctrlBtnText}>Finalizar</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

/* UI helpers */
function Chip({ label, active, onPress }:{ label:string; active?:boolean; onPress:()=>void }) {
  return (
    <Pressable onPress={onPress}
      style={[{
        paddingHorizontal:12, paddingVertical:8, borderRadius:999,
        borderWidth:1, borderColor:COLORS.border, backgroundColor:'#fff'
      }, active && { backgroundColor: COLORS.chip, borderColor: COLORS.navy }]}
    >
      <Text style={[{ color: COLORS.text, fontWeight: '700' }, active && { color: COLORS.navy }]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  header:{ alignItems:'stretch', gap:8 },
  headerRow:{ flexDirection:'row', alignItems:'center', justifyContent:'space-between' },
  title:{ fontSize:22, fontWeight:'800', color:COLORS.navy, textAlign:'center' },
  progress:{ color:COLORS.muted, fontWeight:'600' },
  iconBtn:{ borderWidth:1, borderColor:COLORS.border, backgroundColor:'#fff', width:34, height:34, borderRadius:10, alignItems:'center', justifyContent:'center' },
  timePill:{ flexDirection:'row', alignItems:'center', gap:6, backgroundColor:COLORS.chip, paddingHorizontal:10, paddingVertical:6, borderRadius:999 },
  timeText:{ color:COLORS.navy, fontWeight:'800' },
  progressBarWrap:{ height:8, backgroundColor:'#E9EDF3', borderRadius:999, overflow:'hidden' },
  progressBarFill:{ height:'100%', backgroundColor:COLORS.navy },

  accTitle:{ color:COLORS.navy, fontWeight:'800' },
  accordionHeader:{ backgroundColor:'#fff', borderWidth:1, borderColor:COLORS.border, borderRadius:12, paddingHorizontal:12, paddingVertical:10, flexDirection:'row', alignItems:'center', justifyContent:'space-between' },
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

  controlsRow:{ flexDirection:'row', justifyContent:'space-between', gap:12, marginTop:6 },
  ctrlBtn:{ flex:1, backgroundColor:COLORS.btn, borderRadius:14, paddingVertical:14, alignItems:'center', justifyContent:'center', flexDirection:'row', gap:6 },
  ctrlBtnDisabled:{ opacity:0.5 },
  ctrlBtnText:{ color:'#fff', fontWeight:'800', fontSize:16 },

  btn:{ backgroundColor:COLORS.btn, paddingVertical:14, borderRadius:12, alignItems:'center' },
  btnText:{ color:'#fff', fontWeight:'800' },
  btnOutline:{ borderColor:COLORS.border, borderWidth:1, paddingVertical:14, borderRadius:12, alignItems:'center', backgroundColor:'#fff' },
  btnOutlineText:{ color:COLORS.navy, fontWeight:'800' },

  resCard:{ backgroundColor:'#fff', borderWidth:1, borderColor:COLORS.border, borderRadius:12, padding:12, gap:8 },
  resQ:{ color:COLORS.text, fontWeight:'800' },
  resOpt:{ borderWidth:1, borderColor:COLORS.border, borderRadius:8, padding:10 },
  resOptText:{ color:COLORS.text, fontWeight:'600' },

  center:{ flex:1, alignItems:'center', justifyContent:'center' },
})
