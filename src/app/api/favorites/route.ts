import { isSameOriginRequest } from "@/lib/auth/csrf";
import { jsonResponse, readJson } from "@/lib/auth/http";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { parseFavoriteChange } from "@/lib/favoritesModel";
import { matchesAccount } from "@/lib/libraryModel";

async function withAccount(request: Request, action: (userId: string) => Promise<Response>) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonResponse({ error: "not_signed_in" }, 401);
    if (!matchesAccount(user.id, request.headers.get("x-gamehub-account"))) {
      return jsonResponse({ error: "account_changed" }, 409);
    }
    return await action(user.id);
  } catch {
    return jsonResponse({ error: "favorites_unavailable" }, 503);
  }
}

async function list(userId: string) {
  const sql = getDb();
  const rows = (await sql`select slug from user_favorites where user_id = ${userId} order by slug`) as { slug: string }[];
  return jsonResponse({ favorites: rows.map(({ slug }) => slug) }, 200);
}

export async function GET(request: Request) {
  return withAccount(request, list);
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return jsonResponse({ error: "origin" }, 403);
  return withAccount(request, async (userId) => {
    const change = parseFavoriteChange(await readJson(request, 32_000));
    if (!change) return jsonResponse({ error: "invalid_change" }, 400);
    const sql = getDb();
    if (change.favorite) {
      await sql`insert into user_favorites (user_id, slug)
        select ${userId}::uuid, slug from jsonb_array_elements_text(${JSON.stringify(change.slugs)}::jsonb) as games(slug)
        on conflict (user_id, slug) do nothing`;
    } else {
      await sql`delete from user_favorites where user_id = ${userId} and slug = ${change.slugs[0]}`;
    }
    return list(userId);
  });
}
