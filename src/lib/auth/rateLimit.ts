import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { getDb } from "@/lib/db";
import { jsonResponse } from "./http";

function keyFor(kind: "email" | "ip", value: string) {
  const secret = process.env.AUTH_RATE_LIMIT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error("Invalid limiter configuration");
  return createHmac("sha256", secret).update(kind + ":" + value).digest("hex");
}

function clientAddress(request: Request) {
  // SITE_ID is available to Netlify Functions at runtime. Outside Netlify,
  // forwarded headers are untrusted and all clients share the local budget.
  if (!process.env.SITE_ID) return "local";
  const ip = request.headers.get("x-nf-client-connection-ip");
  if (!ip || !isIP(ip)) throw new Error("Invalid client address");
  return ip;
}

async function reserve(key: string, email: boolean) {
  const sql = getDb();
  const [result] = await sql`select * from reserve_auth_attempt(${key}, ${email})` as { attempt_id: string | null; retry_after: number }[];
  if (result.retry_after > 0) {
    const response = jsonResponse({ error: "Слишком много попыток. Повторите позже." }, 429);
    response.headers.set("Retry-After", String(result.retry_after));
    return { response };
  }
  if (typeof result.attempt_id !== "string") throw new Error("Invalid reservation");
  return { key, id: result.attempt_id };
}

export async function limitAuthRequest(request: Request) {
  try {
    const result = await reserve(keyFor("ip", clientAddress(request)), false);
    return result.response;
  } catch {
    return jsonResponse({ error: "Авторизация временно недоступна." }, 503);
  }
}

export async function reserveLogin(email: string) {
  return reserve(keyFor("email", email), true);
}

export async function finishLogin(key: string, id: string, outcome: "success" | "failure" | "cancel") {
  const sql = getDb();
  await sql`select finish_auth_attempt(${key}, ${id}::uuid, ${outcome})`;
}
