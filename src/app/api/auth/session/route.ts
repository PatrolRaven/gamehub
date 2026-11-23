import { jsonResponse } from "@/lib/auth/http";
import { getCurrentUser } from "@/lib/auth/session";

export async function GET() {
  try {
    const user = await getCurrentUser();
    return jsonResponse({ userId: user?.id ?? null }, 200);
  } catch {
    return jsonResponse({ error: "session_unavailable" }, 503);
  }
}
