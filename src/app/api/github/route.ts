import { NextResponse } from "next/server";
import { clientIp, isAllowedExternalUrl, rateLimit } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_RESPONSE = 2 * 1024 * 1024;

function toRawUrl(input: string): string | null {
  if (!isAllowedExternalUrl(input, "github")) return null;
  // github.com/{owner}/{repo}/blob/{branch}/{path}  →  raw.githubusercontent.com/{owner}/{repo}/{branch}/{path}
  const m = input.match(
    /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/blob\/([\w.\-/]+)/
  );
  if (m) {
    const [, owner, repo, rest] = m;
    return `https://raw.githubusercontent.com/${owner}/${repo}/${rest}`;
  }
  return input;
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  const rl = rateLimit(`github:${ip}`, { capacity: 10, refillPerSec: 0.2 });
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, error: "Rate limit exceeded" },
      { status: 429 }
    );
  }
  let body: { url?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  if (!body.url || typeof body.url !== "string") {
    return NextResponse.json({ ok: false, error: "Missing 'url'" }, { status: 400 });
  }
  const url = toRawUrl(body.url);
  if (!url) {
    return NextResponse.json(
      { ok: false, error: "Only GitHub URLs are allowed" },
      { status: 400 }
    );
  }

  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 12_000);
  try {
    const res = await fetch(url, {
      headers: { accept: "text/plain, application/json, */*" },
      signal: ac.signal,
    });
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: `GitHub returned ${res.status}` },
        { status: 502 }
      );
    }
    const text = await res.text();
    if (text.length > MAX_RESPONSE) {
      return NextResponse.json(
        { ok: false, error: "File exceeds 2 MB limit" },
        { status: 413 }
      );
    }
    const title = url.split("/").slice(-1)[0] || "github-file";
    return NextResponse.json({ ok: true, content: text, title });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: (e as Error).message },
      { status: 502 }
    );
  } finally {
    clearTimeout(t);
  }
}
