# GraphForge

> Universal interactive graph visualizer. Turn any structured data into a beautiful, zoomable, pannable React Flow graph — instantly.

GraphForge generalizes the experience of [hfviewer.com](https://hfviewer.com) to **any graph source**: Hugging Face models, Mermaid diagrams, Graphviz DOT, Cytoscape JSON, GraphML, raw `{nodes, edges}` JSON, or even a Python file's import graph.

## Features

- **Pluggable parser engine** — drop-in `ParserAdapter` interface; built-in support for:
  - Hugging Face (`config.json` → architecture, no weights, no remote code)
  - JSON `{ nodes, edges }` (validated by Zod)
  - Mermaid flowcharts
  - Graphviz DOT
  - Cytoscape elements
  - GraphML XML
  - Code (Python imports, `package.json`, `requirements.txt`)
- **Beautiful React Flow canvas** — custom nodes with kinds, badges, descriptions, animated edges (data / residual / weight / control / dependency), minimap, controls
- **Granularity slider** — 1–4 levels of detail, dynamic re-layout
- **Side-by-side comparison** with synced level/search and visual diff (added / removed / changed)
- **Search & highlight** with live dimming
- **Embeddable iframes** + 7-day shareable links (`/g/<id>` and `/embed/<id>`)
- **HF magic URL**: `/{owner}/{repo}` resolves directly to a rendered model graph (replace `huggingface.co` → your domain)
- **Dark mode first** with system fallback, modern Tailwind + shadcn/ui aesthetic
- **Export** as JSON (PNG/SVG via the React Flow panel)

## Tech Stack

- **Next.js 15** (App Router) + **TypeScript** strict
- **Tailwind CSS** + **shadcn/ui**
- **React Flow** (`@xyflow/react` v12)
- **Zustand** for state
- **Zod** for validated parsing
- **Sonner** for toasts
- **next-themes** for dark mode

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000. The homepage's input lets you paste an HF repo id, paste any supported text format, upload a file, or pull a file from a GitHub URL.

## Project layout

```
src/
├─ app/
│  ├─ page.tsx                  Homepage (hero + input + workspace + gallery)
│  ├─ docs/page.tsx             Architecture / extension docs
│  ├─ g/[id]/page.tsx           Shared graph view
│  ├─ embed/[id]/page.tsx       Embeddable iframe view
│  ├─ [owner]/[repo]/page.tsx   HF shortcut routes (yourdomain.com/meta-llama/Llama-3.2-1B)
│  └─ api/
│     ├─ parse/route.ts         Parse any input → GraphForgeData
│     ├─ share/route.ts         Create + read shareable graphs
│     └─ github/route.ts        Safe GitHub file fetcher (allow-listed)
├─ components/
│  ├─ graph/                    Canvas, custom node, toolbar, side panel, workspace
│  ├─ home/                     Hero input panel, example gallery, workspace wrapper
│  └─ ui/                       shadcn/ui primitives
└─ lib/
   ├─ graph/
   │  ├─ types.ts               GraphForgeData / GFNode / GFEdge / ParserAdapter
   │  ├─ engine.ts              parseGraph(), detectParser()
   │  ├─ layout.ts              Deterministic layered layout (no external dep)
   │  ├─ diff.ts                Symmetric graph diff
   │  ├─ examples.ts            Built-in example gallery
   │  └─ parsers/
   │     ├─ huggingface.ts      Special-cased Llama / Gemma / Qwen / Mistral / Phi /
   │     │                      DeepSeek MoE / ViT / CLIP architectures
   │     ├─ json.ts             Zod-validated {nodes, edges}
   │     ├─ mermaid.ts          flowchart TD/LR subset
   │     ├─ dot.ts              digraph / graph subset
   │     ├─ cytoscape.ts        elements format
   │     ├─ graphml.ts          GraphML XML
   │     └─ code.ts             Python imports / requirements.txt / package.json
   ├─ store/graph-store.ts      Zustand store (views, level, search, selection, diff)
   ├─ store.ts                  ShareStore interface (in-memory; swap for Redis/KV)
   ├─ security.ts               SSRF allowlists + token-bucket rate limiter
   └─ utils.ts                  cn(), formatNumber(), …
```

## Adding a new parser

Implement `ParserAdapter` and register it in `engine.ts`:

```ts
import type { ParserAdapter } from "@/lib/graph/types";

export const MyParser: ParserAdapter<string> = {
  id: "myformat",
  name: "My Format",
  description: "...",
  detect: (raw) => raw.startsWith("@my:"),
  parse: (raw, ctx) => ({
    ok: true,
    data: { name: "x", source: "myformat", maxLevel: 1, nodes, edges }
  })
};
```

That's it. The engine will auto-detect or accept a `parserId` override.

## Security

- **No remote code execution.** No `eval`, no `Function`, no `trust_remote_code`. The HF parser fetches only `config.json` and synthesizes the architecture from a curated family map.
- **SSRF protection.** External fetches are restricted to allow-listed hosts (`huggingface.co`, `github.com`, `raw.githubusercontent.com`). Private and link-local addresses are blocked by `lib/security.ts`.
- **Rate limiting.** Token-bucket per IP on `/api/parse`, `/api/share`, `/api/github`.
- **Hard input limits.** 5 MB per request, 5,000 nodes per graph, 20-second parse timeout.
- **Schema-validated JSON.** All JSON inputs go through Zod schemas with size and depth caps.
- **No HTML injection.** Node labels render as text, never as HTML.

## License

MIT.
