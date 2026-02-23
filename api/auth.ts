import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createHash } from "crypto";

function sessionToken(password: string): string {
  return createHash("sha256").update(password + ":gw-session").digest("hex").slice(0, 32);
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  const password = process.env.AUTH_PASSWORD;
  if (!password) return res.status(500).json({ error: "AUTH_PASSWORD not configured" });

  if (req.method === "POST") {
    const { password: input } = req.body || {};
    if (input !== password) return res.status(401).json({ ok: false });
    return res.json({
      ok: true,
      token: sessionToken(password),
      gateway: {
        url: process.env.VITE_GATEWAY_URL || undefined,
        token: process.env.GATEWAY_TOKEN || undefined,
      },
    });
  }

  if (req.method === "GET") {
    const token = req.query.token as string;
    return res.json({ valid: token === sessionToken(password) });
  }

  return res.status(405).end();
}
