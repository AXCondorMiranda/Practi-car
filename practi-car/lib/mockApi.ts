// lib/mockApi.ts
import {
  Attempt, AttemptAnswer, AttemptKind, AttemptStatus,
  ExamTemplate, LicenseType, Question, User
} from '@/types'
import { storage } from '@/lib/storage'

// UUID helper (compatible RN)
const uuid = () =>
  (globalThis as any)?.crypto?.randomUUID
    ? (globalThis as any).crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36)

const delay = (ms=200) => new Promise(res => setTimeout(res, ms))

// Async wrappers sobre storage
const get = async <T,>(k: string, d: T): Promise<T> => storage.get<T>(k, d)
const set = async <T,>(k: string, v: T) => storage.set<T>(k, v)

export const mock = {
  // ---------- AUTH ----------
  async loginWithCode(code: string): Promise<User> {
    await delay(200)
    const codes = await get<{code:string; status:string; userId:string}[]>('pc_accessCodes', [])
    const codeNorm = code.trim().toUpperCase()
    const found = codes.find(c => c.code.trim().toUpperCase() === codeNorm && c.status !== 'revoked')
    if (!found) throw new Error('Código inválido')

    // marcar como usado si estaba "unused"
    if (found.status === 'unused') {
      found.status = 'used'
      await set('pc_accessCodes', codes)
    }

    // abrir sesión
    await set('pc_session', { userId: found.userId, at: Date.now() })

    // retornar usuario
    const u = await get<User>('pc_user', { id:'u1', email:'demo@practic.ar', selectedLicenseId:null } as any)
    if (!(u as any).role) (u as any).role = 'user'
    await set('pc_user', u)
    return u
  },

  async logout(): Promise<void> {
    await delay(100)
    await storage.remove('pc_session')
  },

  async currentSession(): Promise<{ userId: string; at: number } | null> {
    await delay(50)
    return await get<{ userId: string; at: number } | null>('pc_session', null)
  },

  async currentUser(): Promise<User> {
    await delay()
    let u = await get<User>('pc_user', { id:'u1', email:'demo@practic.ar', selectedLicenseId:null } as any)
    if (!(u as any).role) (u as any).role = 'user'
    await set('pc_user', u)
    return u
  },

  async setLicense(licenseId: string) {
    const u = await this.currentUser()
    if (u.selectedLicenseId) throw new Error('La licencia solo puede cambiarla un Admin')
    u.selectedLicenseId = licenseId
    await set('pc_user', u)
    return u
  },

  // ---------- CATÁLOGOS ----------
  async licenseTypes(): Promise<LicenseType[]> {
    await delay()
    return await get<LicenseType[]>('pc_licenseTypes', [])
  },

  async examTemplates(licenseId: string): Promise<ExamTemplate[]> {
    await delay()
    const all = await get<ExamTemplate[]>('pc_examTemplates', [])
    return all.filter(e => e.licenseId === licenseId && e.isActive)
  },

  async questionsBy({ licenseId, topic }:{ licenseId: string; topic?: string }): Promise<Question[]> {
    await delay()
    let qs = await get<Question[]>('pc_questions', [])
    return qs.filter(q => q.licenseId === licenseId && (!topic || q.topic === topic))
  },

  // ---------- INTENTOS ----------
  async createAttempt(input: {
    kind: AttemptKind
    licenseId: string
    examTemplateId?: string | null
    totalQuestions: number
    timeLimitSec?: number | null
  }): Promise<Attempt> {
    await delay()
    const a: Attempt = {
      id: uuid(),
      userId: 'u1', // demo
      kind: input.kind,
      licenseId: input.licenseId,
      examTemplateId: input.examTemplateId ?? null,
      status: AttemptStatus.in_progress,
      totalQuestions: input.totalQuestions,
      correctCount: 0,
      score: null,
      passed: null,
      timeLimitSec: input.timeLimitSec ?? null,
      timeSpentSec: null,
      startedAt: new Date().toISOString(),
      finishedAt: null,
    }
    const arr = await get<Attempt[]>('pc_attempts', [])
    arr.unshift(a)
    await set('pc_attempts', arr)
    return a
  },

  async answer(
    attemptId: string,
    payload: { questionId: string; selectedOptionId?: string | null; hintUsed?: boolean }
  ): Promise<AttemptAnswer> {
    await delay(80)
    const ans: AttemptAnswer = {
      id: uuid(),
      attemptId,
      questionId: payload.questionId,
      selectedOptionId: payload.selectedOptionId ?? null,
      isCorrect: undefined, // se calcula al finalizar
      hintUsed: !!payload.hintUsed,
      hintCount: payload.hintUsed ? 1 : 0,
      answeredAt: new Date().toISOString(),
    }
    const arr = await get<AttemptAnswer[]>('pc_attemptAnswers', [])
    // mantener 1 respuesta por pregunta/attempt
    const filtered = arr.filter(x => !(x.attemptId === attemptId && x.questionId === payload.questionId))
    filtered.push(ans)
    await set('pc_attemptAnswers', filtered)
    return ans
  },

  /**
   * Finaliza el intento: calcula score, correctas, penalización por pistas,
   * y guarda opcionalmente timeSpentSec (tiempo real usado).
   */
  async finishAttempt(attemptId: string, passScore = 90, timeSpentSec?: number): Promise<Attempt> {
    await delay()

    // ⚠️ IMPORTANTE: usar await en todas las lecturas
    const attempts = await get<Attempt[]>('pc_attempts', [])
    const a = attempts.find(x => x.id === attemptId)
    if (!a) throw new Error('Attempt no encontrado')

    const allAnswers = await get<AttemptAnswer[]>('pc_attemptAnswers', [])
    const answers = allAnswers.filter(x => x.attemptId === attemptId)

    const qs = await get<Question[]>('pc_questions', [])

    let correct = 0
    let hints = 0
    for (const an of answers) {
      const q = qs.find(q => q.id === an.questionId)
      if (!q) continue
      const correctOpt = q.options.find(o => o.isCorrect)
      const isOk = !!(an.selectedOptionId && correctOpt && an.selectedOptionId === correctOpt.id)
      if (isOk) correct++
      if (an.hintUsed) hints += 1
      an.isCorrect = isOk
    }
    // persistir respuestas actualizadas
    await set('pc_attemptAnswers', allAnswers)

    // score con penalización por pistas (10% por pista)
    const baseScore = (correct / a.totalQuestions) * 100
    const hintPenalty = Math.min(100, hints * 10)
    const score = Math.max(0, baseScore - hintPenalty)

    a.correctCount = correct
    a.score = Math.round(score * 100) / 100
    a.passed = (a.score >= passScore)
    a.status = AttemptStatus.completed
    a.finishedAt = new Date().toISOString()

    // ⏱️ tiempo real usado (si lo pasan) o fallback
    if (typeof timeSpentSec === 'number') {
      a.timeSpentSec = Math.max(0, Math.min(timeSpentSec, a.timeLimitSec ?? timeSpentSec))
    } else if (a.timeLimitSec != null) {
      // fallback: si no te pasan elapsed, asume que consumió el tiempo límite
      a.timeSpentSec = a.timeLimitSec
    } else {
      a.timeSpentSec = null
    }

    await set('pc_attempts', attempts)
    return a
  },

  async attempts(): Promise<Attempt[]> {
    await delay()
    return await get<Attempt[]>('pc_attempts', [])
  },
}
