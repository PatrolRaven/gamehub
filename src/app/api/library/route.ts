import { isSameOriginRequest } from "@/lib/auth/csrf";
import { jsonResponse } from "@/lib/auth/http";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { matchesAccount, parseOperations } from "@/lib/libraryModel";

async function withAccount(request: Request, action: (userId: string) => Promise<Response>) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonResponse({ error: "not_signed_in" }, 401);
    if (!matchesAccount(user.id, request.headers.get("x-gamehub-account"))) {
      return jsonResponse({ error: "account_changed" }, 409);
    }
    return await action(user.id);
  } catch {
    return jsonResponse({ error: "library_unavailable" }, 503);
  }
}

export async function GET(request: Request) {
  return withAccount(request, async (userId) => {
    const sql = getDb();
    const library = await sql`
      select slug, status, added_at::float8 as "addedAt", rating, minutes
      from library_entries where user_id = ${userId}
      order by added_at, slug
    `;
    return jsonResponse({ library }, 200);
  });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return jsonResponse({ error: "origin" }, 403);
  return withAccount(request, async (userId) => {
    const operations = parseOperations(await request.json().catch(() => null));
    if (!operations) return jsonResponse({ error: "invalid_operations" }, 400);

    const sql = getDb();
    await sql`select apply_library_operations(${userId}::uuid, ${JSON.stringify(operations)}::jsonb)`;
    return jsonResponse({ ok: true }, 200);
  });
}
