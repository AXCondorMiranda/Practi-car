// src/pages/api/topics/index.ts
import type { NextApiRequest, NextApiResponse } from "next";
import prisma from "../../../lib/prisma";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  const { licenseId } = req.query;
  if (!licenseId) return res.status(400).json({ error: "licenseId required" });

  const topics = await prisma.topic.findMany({ where: { licenseId: String(licenseId) } });
  return res.json(topics);
}
