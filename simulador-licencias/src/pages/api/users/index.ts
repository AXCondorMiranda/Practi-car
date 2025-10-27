// src/pages/api/users/index.ts
import type { NextApiRequest, NextApiResponse } from "next";
import prisma from "../../../lib/prisma";
import { requireAdmin } from "../../../utils/auth";

async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    const users = await prisma.user.findMany({ select: { id: true, name: true, email: true, accessCode: true, isAdmin: true, createdAt: true } });
    return res.json(users);
  }

  if (req.method === "POST") {
    const { name, email, isAdmin = false } = req.body;
    if (!name) return res.status(400).json({ error: "name required" });

    // genera accessCode simple (puedes reemplazar por algo más seguro)
    const accessCode = Math.random().toString(36).slice(2, 10).toUpperCase();

    const user = await prisma.user.create({
      data: { name, email, accessCode, isAdmin },
      select: { id: true, name: true, email: true, accessCode: true, isAdmin: true },
    });

    return res.status(201).json(user);
  }

  return res.status(405).json({ error: "Method not allowed" });
}

export default requireAdmin(handler);
