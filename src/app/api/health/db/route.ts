import { NextResponse } from "next/server";
import { connection } from "next/server";
import { checkDatabase } from "@/lib/db";

// Публичный ответ содержит только общий статус: ни SQL, ни хост,
// ни текст ошибки наружу не отдаются.
function respond(body: { status: string; database: string }, code: number) {
  return NextResponse.json(body, {
    status: code,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET() {
  // Выполняется на каждом запросе, а не на этапе сборки.
  await connection();
  const result = await checkDatabase();
  if (result.ok) {
    return respond({ status: "ok", database: "ok" }, 200);
  }
  if (result.reason === "not_configured") {
    return respond({ status: "error", database: "not_configured" }, 503);
  }
  return respond({ status: "error", database: "unavailable" }, 503);
}
