import { NextResponse } from "next/server";
import { parseGraph } from "@/lib/graph/engine";
import { clientIp, rateLimit } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY = 5 * 1024 * 1024;

export async function POST(req: Request) {
  const ip = clientIp(req);
  const rl = rateLimit(`parse:${ip}`, { capacity: 30, refillPerSec: 0.5 });
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, error: "Rate limit exceeded. Try again shortly." },
      { status: 429, headers: { "retry-after": String(rl.retryAfter ?? 5) } }
    );
  }

  let body: { input?: string; parserId?: string };
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) {
      return NextResponse.json({ ok: false, error: "Payload too large" }, { status: 413 });
    }
    body = JSON.parse(text || "{}");
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.input || typeof body.input !== "string") {
    return NextResponse.json({ ok: false, error: "Missing 'input' string" }, { status: 400 });
  }
  if (body.parserId && typeof body.parserId !== "string") {
    return NextResponse.json({ ok: false, error: "Invalid parserId" }, { status: 400 });
  }

  const ac = new AbortController();
  const timeout = setTimeout(() => ac.abort(), 20_000);
  try {
    const result = await parseGraph(body.input, {
      parserId: body.parserId,
      signal: ac.signal,
    });
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } finally {
    clearTimeout(timeout);
  }
}
