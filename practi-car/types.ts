// types.ts

export type Id = string

export interface LicenseType {
  id: Id
  code: string
  name: string
  isActive: boolean
}

export interface AnswerOption {
  id: Id
  questionId: Id
  label?: string
  text: string
  isCorrect: boolean
}

export interface Question {
  id: Id
  licenseId: Id
  text: string
  imageUrl?: string
  topic?: string
  hint?: string
  isActive: boolean
  options: AnswerOption[]
}

export interface ExamTemplate {
  id: Id
  licenseId: Id
  name: string
  isActive: boolean
  timeLimitSec?: number | null
  passScore?: number
}

export enum AttemptStatus { in_progress='in_progress', completed='completed', canceled='canceled' }
export enum AttemptKind { exam='exam', practice='practice' }

export interface User {
  id: Id
  email: string
  name?: string
  role?: 'user' | 'admin'
  selectedLicenseId?: Id | null
}

export interface Attempt {
  id: Id
  userId: Id
  kind: AttemptKind
  licenseId: Id
  examTemplateId?: Id | null
  status: AttemptStatus
  totalQuestions: number
  correctCount: number
  score?: number | null
  passed?: boolean | null
  timeLimitSec?: number | null
  timeSpentSec?: number | null
  startedAt: string
  finishedAt?: string | null
}

export interface AttemptAnswer {
  id: Id
  attemptId: Id
  questionId: Id
  selectedOptionId?: Id | null
  isCorrect?: boolean | null
  hintUsed: boolean
  hintCount: number
  answeredAt: string
}
