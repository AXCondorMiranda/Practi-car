// src/pages/api/licenses/index.ts
import type { NextApiRequest, NextApiResponse } from "next";
import prisma from "../../../lib/prisma";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const licenses = await prisma.license.findMany({ include: { topics: true } });
  return res.json(licenses);
}
