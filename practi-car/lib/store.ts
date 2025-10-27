// lib/store.ts
import { create } from 'zustand'
import { mock } from './mockApi'
import {
  Attempt, AttemptAnswer, AttemptKind, AttemptStatus,
  ExamTemplate, Question
} from '@/types'

type AnsByQ = Record<string, AttemptAnswer>

interface ExamState {
  attempt?: Attempt | null
  questions: Question[]
  index: number
  answers: AnsByQ
  timeLeft?: number | null

  // acciones
  startFromTemplate: (template: ExamTemplate) => Promise<void>
  startPractice: (licenseId: string, topic: string, total: number) => Promise<void>
  tick: () => void
  select: (questionId: string, optionId: string) => void
  useHint: (questionId: string) => void
  next: () => void
  prev: () => void
  finish: () => Promise<Attempt>
  reset: () => void
}

export const useExam = create<ExamState>((set, get) => ({
  attempt: null,
  questions: [],
  index: 0,
  answers: {},
  timeLeft: null,

  startFromTemplate: async (template) => {
    // preguntas para la licencia del template
    const allQs = await mock.questionsBy({ licenseId: template.licenseId })
    const total = Math.min(allQs.length, 10) // puedes ajustar: 10 de demo
    const qs = shuffle(allQs).slice(0, total)

    const a = await mock.createAttempt({
      kind: AttemptKind.exam,
      licenseId: template.licenseId,
      examTemplateId: template.id,
      totalQuestions: total,
      timeLimitSec: template.timeLimitSec ?? null,
    })

    set({
      attempt: a,
      questions: qs,
      index: 0,
      answers: {},
      timeLeft: a.timeLimitSec ?? null,
    })
  },

  startPractice: async (licenseId, topic, total) => {
    const filtered = await mock.questionsBy({ licenseId, topic })
    const qs = shuffle(filtered).slice(0, Math.min(filtered.length, total))
    const a = await mock.createAttempt({
      kind: AttemptKind.practice,
      licenseId,
      totalQuestions: qs.length,
      timeLimitSec: null,
    })
    set({
      attempt: a,
      questions: qs,
      index: 0,
      answers: {},
      timeLeft: null,
    })
  },

  tick: () => {
    const t = get().timeLeft
    if (t == null) return
    if (t <= 1) { void get().finish(); return }
    set({ timeLeft: t - 1 })
  },

  select: (qid, oid) =>
    set(s => ({
      answers: {
        ...s.answers,
        [qid]: {
          ...(s.answers[qid] || {}),
          id: s.answers[qid]?.id || crypto.randomUUID(),
          attemptId: s.attempt!.id,
          questionId: qid,
          selectedOptionId: oid,
          hintUsed: !!s.answers[qid]?.hintUsed,
          hintCount: s.answers[qid]?.hintCount || 0,
          answeredAt: new Date().toISOString(),
        },
      },
    })),

  useHint: (qid) =>
    set(s => ({
      answers: {
        ...s.answers,
        [qid]: {
          ...(s.answers[qid] || {}),
          id: s.answers[qid]?.id || crypto.randomUUID(),
          attemptId: s.attempt!.id,
          questionId: qid,
          selectedOptionId: s.answers[qid]?.selectedOptionId,
          hintUsed: true,
          hintCount: (s.answers[qid]?.hintCount || 0) + 1,
          answeredAt: new Date().toISOString(),
        },
      },
    })),

  next: () => set(s => ({ index: Math.min(s.index + 1, s.questions.length - 1) })),
  prev: () => set(s => ({ index: Math.max(s.index - 1, 0) })),

  finish: async () => {
    const a = get().attempt!
    // persistir respuestas en el mock
    for (const q of get().questions) {
      const an = get().answers[q.id]
      if (an) await mock.answer(a.id, { questionId: q.id, selectedOptionId: an.selectedOptionId, hintUsed: !!an.hintUsed })
    }
    const done = await mock.finishAttempt(a.id, 90)
    set({ attempt: done })
    return done
  },

  reset: () => set({ attempt: null, questions: [], index: 0, answers: {}, timeLeft: null }),
}))

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
