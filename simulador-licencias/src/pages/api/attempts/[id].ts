// src/pages/api/attempts/[id].ts
import type { NextApiRequest, NextApiResponse } from "next";
import prisma from "../../../lib/prisma";
import { requireAuth } from "../../../utils/auth";

export default requireAuth(async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = (req as any).user;
  const { id } = req.query;

  if (req.method === "GET") {
    const attempt = await prisma.attempt.findUnique({
      where: { id: String(id) },
      include: { answers: { include: { question: true } }, topicResults: true, license: true },
    });
    if (!attempt) return res.status(404).json({ error: "Attempt not found" });
    if (attempt.userId !== user.id && !user.isAdmin) return res.status(403).json({ error: "Forbidden" });
    return res.json(attempt);
  }

  if (req.method === "PATCH") {
    // body: { answers: [{ questionId, selectedOptionId }], finishedAt?: ISO }
    const { answers } = req.body;
    if (!Array.isArray(answers)) return res.status(400).json({ error: "answers required" });

    const attempt = await prisma.attempt.findUnique({ where: { id: String(id) } });
    if (!attempt) return res.status(404).json({ error: "Attempt not found" });
    if (attempt.userId !== user.id && !user.isAdmin) return res.status(403).json({ error: "Forbidden" });

    // obtener preguntas relacionadas con esta licencia y las opciones correctas
    const questionIds = answers.map((a: any) => a.questionId);
    const questions = await prisma.question.findMany({
      where: { id: { in: questionIds } },
      include: { options: true, topic: true },
    });

    let correctCount = 0;
    const answerCreates: any[] = [];
    const topicAgg: Record<string, { topicId: string; topicName: string; total: number; correct: number }> = {};

    for (const a of answers) {
      const q = questions.find((qq) => qq.id === a.questionId);
      if (!q) continue;
      const selected = q.options.find((o) => o.id === a.selectedOptionId);
      const isCorrect = !!selected && selected.isCorrect === true;

      if (isCorrect) correctCount++;

      // answer create record
      answerCreates.push({
        attemptId: attempt.id,
        questionId: q.id,
        selectedOptionId: a.selectedOptionId ?? null,
        isCorrect,
      });

      // aggregate by topic
      const tid = q.topicId;
      if (!topicAgg[tid]) topicAgg[tid] = { topicId: tid, topicName: q.topic.name, total: 0, correct: 0 };
      topicAgg[tid].total += 1;
      if (isCorrect) topicAgg[tid].correct += 1;
    }

    // crear answers y topicResults en transacción
    const topicResultsData = Object.values(topicAgg).map((t) => ({
      attemptId: attempt.id,
      topicId: t.topicId,
      topicName: t.topicName,
      total: t.total,
      correct: t.correct,
      percentage: t.total > 0 ? (t.correct / t.total) * 100 : 0,
    }));

    const finishedAt = new Date();
    const durationSeconds = attempt.startedAt ? Math.floor((finishedAt.getTime() - new Date(attempt.startedAt).getTime()) / 1000) : null;

    await prisma.$transaction([
      prisma.attemptAnswer.createMany({
        data: answerCreates.map((ac) => ({
          attemptId: ac.attemptId,
          questionId: ac.questionId,
          selectedOptionId: ac.selectedOptionId,
          isCorrect: ac.isCorrect,
        })),
      }),
      prisma.attempt.update({
        where: { id: attempt.id },
        data: {
          score: correctCount,
          finishedAt,
          durationSeconds,
        },
      }),
      ...topicResultsData.map((tr) =>
        prisma.topicResult.create({
          data: tr,
        })
      ),
    ]);

    const updated = await prisma.attempt.findUnique({
      where: { id: attempt.id },
      include: { answers: true, topicResults: true },
    });

    return res.json({ result: updated });
  }

  return res.status(405).json({ error: "Method not allowed" });
});
