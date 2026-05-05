import { NextResponse } from "next/server";
import { shareStore } from "@/lib/store";
import { clientIp, rateLimit } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PAYLOAD = 2 * 1024 * 1024;

export async function POST(req: Request) {
  const ip = clientIp(req);
  const rl = rateLimit(`share:${ip}`, { capacity: 10, refillPerSec: 0.2 });
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, error: "Rate limit exceeded" },
      { status: 429 }
    );
  }
  const text = await req.text();
  if (text.length > MAX_PAYLOAD) {
    return NextResponse.json({ ok: false, error: "Payload too large" }, { status: 413 });
  }
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.nodes)) {
      return NextResponse.json({ ok: false, error: "Invalid graph data" }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  const entry = await shareStore().put(text);
  return NextResponse.json({ ok: true, id: entry.id });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id || !/^[\w]{4,32}$/.test(id)) {
    return NextResponse.json({ ok: false, error: "Invalid id" }, { status: 400 });
  }
  const entry = await shareStore().get(id);
  if (!entry) {
    return NextResponse.json({ ok: false, error: "Not found or expired" }, { status: 404 });
  }
  return new NextResponse(entry.payload, {
    headers: { "content-type": "application/json" },
  });
}
