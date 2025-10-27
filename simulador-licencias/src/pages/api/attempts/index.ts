// src/pages/api/attempts/index.ts
import type { NextApiRequest, NextApiResponse } from "next";
import prisma from "../../../lib/prisma";
import { requireAuth } from "../../../utils/auth";

async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = (req as any).user;

  if (req.method === "POST") {
    // iniciar intento
    const { licenseId, totalQuestions } = req.body;
    if (!licenseId) return res.status(400).json({ error: "licenseId required" });

    const total = typeof totalQuestions === "number" ? totalQuestions : 60; // por defecto 60 simulacro general

    const attempt = await prisma.attempt.create({
      data: {
        userId: user.id,
        licenseId,
        totalQuestions: total,
      },
    });

    return res.status(201).json(attempt);
  }

  if (req.method === "GET") {
    // historial del usuario (query ?userId=...)
    const { userId } = req.query;
    const where = userId ? { userId: String(userId) } : { userId: user.id };
    const attempts = await prisma.attempt.findMany({
      where,
      include: { topicResults: true, answers: true, license: true },
      orderBy: { startedAt: "desc" },
    });
    return res.json(attempts);
  }

  return res.status(405).json({ error: "Method not allowed" });
}

export default requireAuth(handler);
