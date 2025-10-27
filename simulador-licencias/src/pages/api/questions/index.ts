// src/pages/api/questions/index.ts
import type { NextApiRequest, NextApiResponse } from "next";
import prisma from "../../../lib/prisma";

function shuffle<T>(arr: T[]) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  const { licenseId, topicId, limit } = req.query;
  const take = parseInt(String(limit || "40"), 10);

  if (!licenseId && !topicId) return res.status(400).json({ error: "licenseId or topicId required" });

  let questions;

  if (topicId) {
    questions = await prisma.question.findMany({
      where: { topicId: String(topicId) },
      include: { options: true, topic: true },
    });
  } else {
    questions = await prisma.question.findMany({
      where: { topic: { licenseId: String(licenseId) } },
      include: { options: true, topic: true },
    });
  }

  const shuffled = shuffle(questions);
  const selected = shuffled.slice(0, take);

  // ocultamos isCorrect en las opciones (para no filtrar respuestas del frontend)
  const safe = selected.map((q) => ({
    id: q.id,
    text: q.text,
    topic: { id: q.topic?.id, name: q.topic?.name },
    options: q.options.map((o) => ({ id: o.id, text: o.text })),
  }));

  return res.json(safe);
}
