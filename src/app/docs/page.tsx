import { SiteHeader } from "@/components/site-header";

export const metadata = {
  title: "Docs · GraphForge",
};

export default function DocsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 container max-w-3xl py-12 prose prose-invert">
        <h1 className="text-3xl font-bold mb-2">GraphForge Docs</h1>
        <p className="text-muted-foreground">
          A short tour of how the parser engine works and how to extend it.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Parser interface</h2>
        <pre className="rounded-md border bg-muted p-4 text-xs overflow-x-auto">{`import type { ParserAdapter } from "@/lib/graph/types";

export const MyParser: ParserAdapter<string> = {
  id: "myformat",
  name: "My Format",
  description: "...",
  detect(raw) { return raw.startsWith("@my:"); },
  parse(raw, ctx) {
    if (raw.length > ctx.maxBytes) {
      return { ok: false, error: "Too large" };
    }
    return {
      ok: true,
      data: { name: "x", source: "myformat", maxLevel: 1, nodes: [...], edges: [...] }
    };
  }
};`}</pre>
        <p className="mt-4 text-sm text-muted-foreground">
          Drop the parser into <code className="font-mono">src/lib/graph/parsers/</code> and add it to the
          <code className="font-mono"> PARSERS</code> array in <code className="font-mono">engine.ts</code>.
          That&apos;s it.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Security model</h2>
        <ul className="list-disc list-inside text-sm space-y-1 text-muted-foreground">
          <li>No <code className="font-mono">eval</code>, <code className="font-mono">Function</code>, or remote code execution anywhere.</li>
          <li>HF parser fetches only <code className="font-mono">config.json</code>; <code className="font-mono">trust_remote_code</code> is never set.</li>
          <li>SSRF protection: only allow-listed external hosts (huggingface.co, github.com).</li>
          <li>Rate limiting on every API endpoint (token bucket per IP).</li>
          <li>Hard limits on input size (5 MB), node count (5,000), parse timeout (20 s).</li>
          <li>JSON inputs validated by Zod with strict schemas.</li>
          <li>All node labels rendered as text — never as HTML.</li>
        </ul>

        <h2 className="mt-8 text-xl font-semibold">Granularity</h2>
        <p className="text-sm text-muted-foreground">
          Each node and edge carries a <code className="font-mono">level</code> (1 = high level, higher = more detail).
          The toolbar slider filters down to the current level. Parents reattach automatically when
          their level becomes visible.
        </p>
      </main>
    </div>
  );
}
