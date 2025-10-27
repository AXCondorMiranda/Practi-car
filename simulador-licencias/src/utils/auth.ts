// src/utils/auth.ts
import { NextApiRequest, NextApiResponse } from "next";
import prisma from "../lib/prisma";
import { verifyToken } from "./jwt";

export async function getUserFromReq(req: NextApiRequest) {
  const auth = req.headers.authorization;
  if (!auth) return null;
  const parts = auth.split(" ");
  if (parts.length !== 2) return null;
  const token = parts[1];
  try {
    const payload = verifyToken(token);
    if (!payload?.userId) return null;
    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    return user;
  } catch (err) {
    return null;
  }
}

export function requireAuth(handler: any) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const user = await getUserFromReq(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    (req as any).user = user;
    return handler(req, res);
  };
}

export function requireAdmin(handler: any) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const user = await getUserFromReq(req);
    if (!user || !user.isAdmin) return res.status(403).json({ error: "Forbidden - admin only" });
    (req as any).user = user;
    return handler(req, res);
  };
}
