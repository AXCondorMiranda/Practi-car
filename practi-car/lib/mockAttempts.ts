// lib/mockAttempts.ts
export type AttemptOptionKey = "A" | "B" | "C" | "D";

export type AttemptQuestion = {
  id: string;
  /** Texto corto para listas (ej. "Pregunta 5") */
  label: string;
  /** En la vista de revisión */
  title: string;
  image?: string; // URL remota o require local (cuando tengas)
  options: { key: AttemptOptionKey; text: string }[];
  correct: AttemptOptionKey;
  selected: AttemptOptionKey; // lo que marcó el usuario
  explanation?: string;
};

export type Attempt = {
  id: string;
  fecha: string;   // YYYY-MM-DD
  hora: string;    // HH:mm
  tipo: "entrenamiento" | "realista";
  nota: string;    // "34/40"
  aciertosPct: number; // 0-100
  tiempo: string;  // "mm:ss"
  aprobado: boolean;
  preguntas: AttemptQuestion[];
};

export const attempts: Attempt[] = [
  {
    id: "a1",
    fecha: "2025-09-21",
    hora: "10:30",
    tipo: "realista",
    nota: "34/40",
    aciertosPct: 85,
    tiempo: "32:15",
    aprobado: true,
    preguntas: [
      {
        id: "q1",
        label: "Pregunta 1",
        title: "¿Qué significa esta señal?",
        image: undefined,
        options: [
          { key: "A", text: "Cruce de animales" },
          { key: "B", text: "Cruce peatonal" },
          { key: "C", text: "Zona escolar" },
          { key: "D", text: "Ceda el paso" },
        ],
        correct: "B",
        selected: "A",
        explanation:
          "Esta señal indica un cruce peatonal. Se ubica en zonas de alto tránsito de peatones.",
      },
      {
        id: "q2",
        label: "Pregunta 2",
        title: "¿Cuál es la velocidad máxima en zona escolar?",
        options: [
          { key: "A", text: "20 km/h" },
          { key: "B", text: "30 km/h" },
          { key: "C", text: "40 km/h" },
          { key: "D", text: "50 km/h" },
        ],
        correct: "B",
        selected: "B",
        explanation: "En la mayoría de vías urbanas la velocidad máxima en zona escolar es 30 km/h.",
      },
      {
        id: "q3",
        label: "Pregunta 3",
        title: "¿Qué documento es obligatorio llevar?",
        options: [
          { key: "A", text: "Manual del fabricante" },
          { key: "B", text: "Certificado de SOAT" },
          { key: "C", text: "Factura del vehículo" },
          { key: "D", text: "Manual de señales" },
        ],
        correct: "B",
        selected: "C",
        explanation: "El SOAT es obligatorio y debe estar vigente.",
      },
      // agrega más si quieres…
    ],
  },
  {
    id: "a2",
    fecha: "2025-09-18",
    hora: "14:45",
    tipo: "entrenamiento",
    nota: "28/40",
    aciertosPct: 70,
    tiempo: "35:47",
    aprobado: false,
    preguntas: Array.from({ length: 5 }, (_, i) => ({
      id: `q${i + 1}`,
      label: `Pregunta ${i + 1}`,
      title: `Enunciado ficticio de la pregunta ${i + 1}`,
      options: [
        { key: "A", text: "Opción A" },
        { key: "B", text: "Opción B" },
        { key: "C", text: "Opción C" },
        { key: "D", text: "Opción D" },
      ],
      correct: i % 2 ? "C" : "A",
      selected: i % 3 ? "A" : "B",
      explanation: "Explicación breve de referencia.",
    })),
  },
];

export const getAttemptById = (id: string) => attempts.find(a => a.id === id);

export const getQuestionById = (attemptId: string, qid: string) => {
  const a = getAttemptById(attemptId);
  return a?.preguntas.find(q => q.id === qid);
};

export const formatFecha = (iso: string) => {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};
