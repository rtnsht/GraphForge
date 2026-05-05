import type {
  GFEdge,
  GFNode,
  GraphForgeData,
  ParseContext,
  ParseResult,
  ParserAdapter,
} from "../types";

/**
 * Lightweight Mermaid flowchart parser.
 *
 * Supports a useful subset:
 *   graph TD / flowchart LR
 *   A[Label]   - rect
 *   A(Label)   - rounded
 *   A((Label)) - circle
 *   A{Label}   - diamond
 *   A --> B
 *   A -->|edge label| B
 *   A -.-> B   (animated/dashed)
 *   A === B    (thick)
 *
 * No JS-style code execution; pure regex-based.
 */
const NODE_RE =
  /([A-Za-z0-9_]+)\s*(?:(\[\[|\[|\(\(|\(|\{|\{\{|>))((?:[^\]\)\}>](?:\\[\]\)\}>])?)+?)(?:(\]\]|\]|\)\)|\)|\}|\}\}))?/;

const SIMPLE_NODE_RE =
  /([A-Za-z0-9_]+)(\[[^\]]+\]|\([^)]+\)|\(\([^)]+\)\)|\{[^}]+\}|\{\{[^}]+\}\}|\[\[[^\]]+\]\]|>[^\]]+\])/g;

const EDGE_RE =
  /([A-Za-z0-9_]+)\s*(-->|---|-.->|-\.-|==>|===)\s*(?:\|([^|]+)\|\s*)?([A-Za-z0-9_]+)/g;

interface ParsedNodeShape {
  shape: "rect" | "round" | "circle" | "diamond" | "hex" | "asym" | "subroutine";
  text: string;
}

function decodeShape(token: string): ParsedNodeShape {
  if (token.startsWith("[[")) return { shape: "subroutine", text: token.slice(2, -2) };
  if (token.startsWith("((")) return { shape: "circle", text: token.slice(2, -2) };
  if (token.startsWith("{{")) return { shape: "hex", text: token.slice(2, -2) };
  if (token.startsWith("[")) return { shape: "rect", text: token.slice(1, -1) };
  if (token.startsWith("(")) return { shape: "round", text: token.slice(1, -1) };
  if (token.startsWith("{")) return { shape: "diamond", text: token.slice(1, -1) };
  if (token.startsWith(">")) return { shape: "asym", text: token.slice(1, -1) };
  return { shape: "rect", text: token };
}

export const MermaidParser: ParserAdapter<string> = {
  id: "mermaid",
  name: "Mermaid",
  description:
    "Mermaid flowchart syntax (graph/flowchart with TD/LR direction). Subset of node shapes and edges supported.",
  detect(raw) {
    const t = raw.trim();
    return /^(graph|flowchart)\s+(TD|TB|LR|RL|BT)/im.test(t);
  },
  parse(raw, ctx: ParseContext): ParseResult {
    if (raw.length > ctx.maxBytes) {
      return { ok: false, error: "Input exceeds size limit" };
    }
    const lines = raw.split(/\r?\n/);
    const directionMatch = raw.match(/^(?:graph|flowchart)\s+(TD|TB|LR|RL|BT)/im);
    const direction = directionMatch?.[1] ?? "TD";

    const nodeMap = new Map<string, GFNode>();
    const edges: GFEdge[] = [];

    function ensureNode(id: string, shape?: ParsedNodeShape) {
      let n = nodeMap.get(id);
      if (!n) {
        n = {
          id,
          label: shape?.text ?? id,
          kind: "default",
          level: 1,
        };
        nodeMap.set(id, n);
      } else if (shape && (n.label === id || n.label === "")) {
        n.label = shape.text;
      }
      if (shape) {
        if (shape.shape === "circle") n.kind = "module";
        if (shape.shape === "diamond") n.kind = "router";
        if (shape.shape === "hex") n.kind = "concept";
        if (shape.shape === "subroutine") n.kind = "function";
      }
      return n;
    }

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith("%%")) continue;
      if (/^(graph|flowchart|subgraph|end|classDef|class|click|style|linkStyle)\b/i.test(line)) {
        continue;
      }
      // Pull out shape declarations first
      let m: RegExpExecArray | null;
      SIMPLE_NODE_RE.lastIndex = 0;
      while ((m = SIMPLE_NODE_RE.exec(line)) !== null) {
        const id = m[1];
        const shape = decodeShape(m[2]);
        ensureNode(id, shape);
      }
      // Then parse edges
      EDGE_RE.lastIndex = 0;
      while ((m = EDGE_RE.exec(line)) !== null) {
        const [, src, op, label, dst] = m;
        ensureNode(src);
        ensureNode(dst);
        const animated = op.includes(".");
        const thick = op.includes("==");
        edges.push({
          id: `${src}-${dst}-${edges.length}`,
          source: src,
          target: dst,
          kind: thick ? "residual" : "data",
          label: label?.trim(),
          animated,
          level: 1,
        });
      }
      if (nodeMap.size > ctx.maxNodes) {
        return {
          ok: false,
          error: `Node count exceeds limit (${ctx.maxNodes})`,
        };
      }
    }

    if (nodeMap.size === 0) {
      return { ok: false, error: "No nodes found in Mermaid input" };
    }

    return {
      ok: true,
      data: {
        name: "Mermaid Diagram",
        source: "mermaid",
        maxLevel: 1,
        nodes: [...nodeMap.values()],
        edges,
        meta: { direction },
      },
    };
  },
};
