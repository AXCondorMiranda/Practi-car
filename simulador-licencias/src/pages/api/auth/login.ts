// src/pages/api/auth/login.ts
import type { NextApiRequest, NextApiResponse } from "next";
import prisma from "../../../lib/prisma";
import { signToken } from "../../../utils/jwt";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { accessCode } = req.body;
  if (!accessCode) return res.status(400).json({ error: "accessCode required" });

  const user = await prisma.user.findUnique({ where: { accessCode } });
  if (!user) return res.status(401).json({ error: "Código inválido" });

  const token = signToken({ userId: user.id, isAdmin: user.isAdmin });
  return res.json({ token, user: { id: user.id, name: user.name, isAdmin: user.isAdmin } });
}
