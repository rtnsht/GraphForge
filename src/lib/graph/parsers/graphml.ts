import type {
  GFEdge,
  GFNode,
  ParseContext,
  ParseResult,
  ParserAdapter,
} from "../types";

/**
 * Minimal GraphML parser — extracts nodes and edges via regex (avoids
 * dragging in a full XML library on the client).  Supports id/source/target
 * attributes and <data key="..."> labels.
 */
const NODE_TAG = /<node\b([^>]*?)\s*(?:\/>|>([\s\S]*?)<\/node>)/g;
const EDGE_TAG = /<edge\b([^>]*?)\s*(?:\/>|>([\s\S]*?)<\/edge>)/g;
const ATTR_RE = /([A-Za-z_:][\w:-]*)\s*=\s*"([^"]*)"/g;
const DATA_RE = /<data\b([^>]*)>([\s\S]*?)<\/data>/g;

function attrs(seg: string): Record<string, string> {
  const o: Record<string, string> = {};
  let m;
  ATTR_RE.lastIndex = 0;
  while ((m = ATTR_RE.exec(seg)) !== null) o[m[1]] = m[2];
  return o;
}

function dataMap(inner: string): Record<string, string> {
  const out: Record<string, string> = {};
  let m;
  DATA_RE.lastIndex = 0;
  while ((m = DATA_RE.exec(inner)) !== null) {
    const a = attrs(m[1]);
    const key = a.key ?? "data";
    out[key] = m[2].trim();
  }
  return out;
}

export const GraphMLParser: ParserAdapter<string> = {
  id: "graphml",
  name: "GraphML",
  description: "GraphML XML format. Nodes / edges with optional <data> labels.",
  detect(raw) {
    return /<graphml\b/i.test(raw) || (/<graph\b/i.test(raw) && /<node\b/i.test(raw));
  },
  parse(raw, ctx: ParseContext): ParseResult {
    if (raw.length > ctx.maxBytes) {
      return { ok: false, error: "Input exceeds size limit" };
    }
    const nodes: GFNode[] = [];
    const seen = new Set<string>();
    let m;
    NODE_TAG.lastIndex = 0;
    while ((m = NODE_TAG.exec(raw)) !== null) {
      const a = attrs(m[1]);
      const id = a.id;
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const data = m[2] ? dataMap(m[2]) : {};
      nodes.push({
        id,
        label: data.label ?? data.name ?? id,
        kind: "default",
        level: 1,
        parent: a["yfiles.foldertype"] ? undefined : undefined,
      });
      if (nodes.length > ctx.maxNodes) {
        return { ok: false, error: `Node count exceeds limit (${ctx.maxNodes})` };
      }
    }
    const edges: GFEdge[] = [];
    EDGE_TAG.lastIndex = 0;
    let i = 0;
    while ((m = EDGE_TAG.exec(raw)) !== null) {
      const a = attrs(m[1]);
      const source = a.source;
      const target = a.target;
      if (!source || !target) continue;
      const data = m[2] ? dataMap(m[2]) : {};
      edges.push({
        id: a.id ?? `e-${i++}-${source}-${target}`,
        source,
        target,
        kind: "data",
        label: data.label,
        level: 1,
      });
    }
    if (nodes.length === 0) return { ok: false, error: "No nodes parsed" };
    return {
      ok: true,
      data: { name: "GraphML Graph", source: "graphml", maxLevel: 1, nodes, edges },
    };
  },
};
