// lib/seed.ts
import { storage } from '@/lib/storage'
import type { LicenseType, Question } from '@/types'

export async function seedIfEmpty() {
  const seeded = await storage.get<boolean>('pc_seeded', false)

  // --- Licencias siempre presentes ---
  const licenses: LicenseType[] = [
    { id: 'lic-AI',   code: 'A-I',   name: 'Autos particulares', isActive: true },
    { id: 'lic-AIIa', code: 'A-IIa', name: 'Taxis y combis',     isActive: true },
    { id: 'lic-BI',   code: 'B-I',   name: 'Motocicletas',       isActive: true },
  ]
  await storage.set('pc_licenseTypes', licenses)

  // --- Usuario demo siempre presente ---
  const user = await storage.get<any>('pc_user', null)
  if (!user) {
    await storage.set('pc_user', {
      id: 'u1',
      email: 'demo@practic.ar',
      role: 'user',
      selectedLicenseId: null,
    })
  }

  // --- Código de acceso demo ---
  const codes = await storage.get<any[]>('pc_accessCodes', [])
  if (!codes.length) {
    await storage.set('pc_accessCodes', [
      { code: 'DEMO-1234', status: 'unused', userId: 'u1' },
    ])
  }

  // --- Banco base de preguntas A-I (10) ---
  const mk = (
    id: string,
    text: string,
    opts: { text: string; correct?: boolean }[],
    topic = 'Reglas'
  ): Question => ({
    id,
    licenseId: 'lic-AI',
    topic,
    text,
    options: opts.map((o, i) => ({
      id: `${id}-o${i + 1}`,
      label: String.fromCharCode(65 + i),
      text: o.text,
      isCorrect: !!o.correct,
    })),
  })

  const baseAI: Question[] = [
    mk('q1',  '¿Qué significa luz roja en el semáforo?', [
      { text: 'Avanzar con precaución' },
      { text: 'Detenerse', correct: true },
      { text: 'Girar a la derecha' },
      { text: 'Nada' },
    ]),
    mk('q2',  'El uso del cinturón de seguridad es:', [
      { text: 'Opcional en vías urbanas' },
      { text: 'Obligatorio para todos los ocupantes', correct: true },
      { text: 'Solo para el conductor' },
      { text: 'Solo en carreteras' },
    ]),
    mk('q3',  'La distancia mínima con el vehículo delantero debe ser:', [
      { text: '1 segundo' },
      { text: '2 segundos', correct: true },
      { text: 'No importa' },
      { text: 'Solo de noche' },
    ]),
    mk('q4',  'Señal de PARE indica:', [
      { text: 'Ceda el paso' },
      { text: 'Detenerse completamente', correct: true },
      { text: 'Prohibido estacionar' },
      { text: 'Curva peligrosa' },
    ]),
    mk('q5',  'Uso correcto de luces intermitentes:', [
      { text: 'Solo al estacionar' },
      { text: 'Para indicar un giro o cambio de carril', correct: true },
      { text: 'Para alertar semáforo verde' },
      { text: 'Nunca' },
    ]),
    mk('q6',  'El celular al conducir:', [
      { text: 'Permitido si vas despacio' },
      { text: 'Solo si usas manos libres', correct: true },
      { text: 'Obligatorio' },
      { text: 'Úsalo para ver redes' },
    ]),
    mk('q7',  '¿Qué indica una línea amarilla continua?', [
      { text: 'Permite adelantar' },
      { text: 'Prohíbe adelantar', correct: true },
      { text: 'Zona de estacionamiento' },
      { text: 'Senda peatonal' },
    ]),
    mk('q8',  'En lluvia intensa debes:', [
      { text: 'Aumentar velocidad' },
      { text: 'Reducir velocidad y aumentar distancia', correct: true },
      { text: 'Apagar luces' },
      { text: 'Usar bocina constantemente' },
    ]),
    mk('q9',  'El paso peatonal se respeta:', [
      { text: 'Solo si hay semáforo' },
      { text: 'Siempre', correct: true },
      { text: 'Si no hay policía' },
      { text: 'Solo de noche' },
    ]),
    mk('q10', 'La maniobra de retroceso se realiza:', [
      { text: 'En cualquier lugar' },
      { text: 'Con precaución y mínima distancia', correct: true },
      { text: 'A máxima velocidad' },
      { text: 'En autopistas' },
    ]),
  ]

  // --- Leer existentes, migrar y garantizar mínimo ---
  let existing = await storage.get<Question[]>('pc_questions', [])

  // Migración: si alguna quedó con licenseId = 'A-I' (code), cámbiala a 'lic-AI' (id)
  let migrated = false
  existing = existing.map(q => {
    if (q.licenseId === 'A-I') { migrated = true; return { ...q, licenseId: 'lic-AI' } }
    return q
  })
  if (migrated) await storage.set('pc_questions', existing)

  // Asegurar mínimo 10 para lic-AI
  const aiNow = existing.filter(q => q.licenseId === 'lic-AI')
  if (aiNow.length < 10) {
    const withoutAI = existing.filter(q => q.licenseId !== 'lic-AI')
    // reemplazamos las A-I por el set base de 10
    await storage.set('pc_questions', [...withoutAI, ...baseAI])
  }

  // Marca como seed hecho (idempotente)
  if (!seeded) await storage.set('pc_seeded', true)
}
