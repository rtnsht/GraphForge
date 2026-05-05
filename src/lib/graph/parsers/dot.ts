import type {
  GFEdge,
  GFNode,
  ParseContext,
  ParseResult,
  ParserAdapter,
} from "../types";

/**
 * Tiny Graphviz DOT parser — supports `digraph`, `graph`, simple
 * node/edge declarations, attribute lists, and quoted labels.  No
 * support for clusters/subgraph (treated as flat).
 */
function stripComments(s: string): string {
  return s
    .replace(/\/\/[^\n]*/g, "")
    .replace(/#[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");
}

function parseAttrs(seg: string | undefined): Record<string, string> {
  if (!seg) return {};
  const out: Record<string, string> = {};
  const re = /([A-Za-z_][\w]*)\s*=\s*("(?:[^"\\]|\\.)*"|[\w.#-]+)/g;
  let m;
  while ((m = re.exec(seg)) !== null) {
    let v = m[2];
    if (v.startsWith('"')) v = v.slice(1, -1).replace(/\\"/g, '"');
    out[m[1]] = v;
  }
  return out;
}

export const DotParser: ParserAdapter<string> = {
  id: "dot",
  name: "Graphviz DOT",
  description: "Graphviz DOT syntax (subset). digraph and graph supported.",
  detect(raw) {
    return /^\s*(strict\s+)?(digraph|graph)\s+/im.test(raw);
  },
  parse(raw, ctx: ParseContext): ParseResult {
    if (raw.length > ctx.maxBytes) {
      return { ok: false, error: "Input exceeds size limit" };
    }
    const cleaned = stripComments(raw);
    const directed = /\bdigraph\b/i.test(cleaned);
    const body = cleaned.replace(/^\s*(strict\s+)?(digraph|graph)\s+[^{]*\{/im, "").replace(/\}\s*$/, "");

    const stmts = body.split(/;|\n/).map((s) => s.trim()).filter(Boolean);

    const nodeMap = new Map<string, GFNode>();
    const edges: GFEdge[] = [];

    function ensureNode(id: string, attrs: Record<string, string> = {}): GFNode {
      const cleanId = id.replace(/^"|"$/g, "");
      let n = nodeMap.get(cleanId);
      if (!n) {
        n = {
          id: cleanId,
          label: attrs.label ?? cleanId,
          kind: "default",
          level: 1,
          color: attrs.color || attrs.fillcolor,
        };
        nodeMap.set(cleanId, n);
      } else if (attrs.label) {
        n.label = attrs.label;
      }
      return n;
    }

    const edgeOp = directed ? "->" : "--";

    for (const stmt of stmts) {
      if (/^(node|edge|graph)\s/.test(stmt)) continue;
      const attrIdx = stmt.indexOf("[");
      const head = attrIdx >= 0 ? stmt.slice(0, attrIdx).trim() : stmt;
      const attrSeg = attrIdx >= 0 ? stmt.slice(attrIdx + 1, stmt.lastIndexOf("]")) : "";
      const attrs = parseAttrs(attrSeg);
      if (head.includes(edgeOp)) {
        const parts = head.split(new RegExp(`\\s*${edgeOp.replace(/[-]/g, "\\-")}\\s*`));
        for (let i = 0; i < parts.length - 1; i++) {
          const a = parts[i].replace(/^"|"$/g, "");
          const b = parts[i + 1].replace(/^"|"$/g, "");
          if (!a || !b) continue;
          ensureNode(a);
          ensureNode(b);
          edges.push({
            id: `e-${edges.length}-${a}-${b}`,
            source: a,
            target: b,
            kind: "data",
            label: attrs.label,
            level: 1,
          });
        }
      } else {
        const id = head.split(/\s+/)[0];
        if (id) ensureNode(id, attrs);
      }
      if (nodeMap.size > ctx.maxNodes) {
        return { ok: false, error: `Node count exceeds limit (${ctx.maxNodes})` };
      }
    }

    if (nodeMap.size === 0) return { ok: false, error: "No nodes found in DOT input" };

    return {
      ok: true,
      data: {
        name: "DOT Graph",
        source: "dot",
        maxLevel: 1,
        nodes: [...nodeMap.values()],
        edges,
      },
    };
  },
};
