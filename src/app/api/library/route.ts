import { isSameOriginRequest } from "@/lib/auth/csrf";
import { jsonResponse, readJson } from "@/lib/auth/http";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { matchesAccount, parseOperations, type OperationResult } from "@/lib/libraryModel";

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
      select slug, status, added_at::float8 as "addedAt", rating, minutes,
        jsonb_build_object('status', status_version, 'rating', rating_version, 'minutes', minutes_version) as versions
      from library_entries where user_id = ${userId}
      order by added_at, slug
    `;
    return jsonResponse({ library }, 200);
  });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return jsonResponse({ error: "origin" }, 403);
  return withAccount(request, async (userId) => {
    const operations = parseOperations(await readJson(request, 32_000));
    if (!operations) return jsonResponse({ error: "invalid_operations" }, 400);

    const sql = getDb();
    const rows = (await sql`select apply_library_operations_v2(${userId}::uuid, ${JSON.stringify(operations)}::jsonb) as results`) as { results: OperationResult[] }[];
    const results = rows[0].results;
    const conflict = results.find(result => result.error);
    return conflict
      ? jsonResponse({ error: conflict.error, results }, 409)
      : jsonResponse({ ok: true, results }, 200);
  });
}
