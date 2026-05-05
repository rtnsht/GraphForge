import type {
  GFEdge,
  GFNode,
  ParseContext,
  ParseResult,
  ParserAdapter,
} from "../types";

/**
 * Cytoscape elements format:
 *   { elements: [{ data: { id, source?, target?, ... } }, ...] }
 * or { elements: { nodes: [...], edges: [...] } }
 */
export const CytoscapeParser: ParserAdapter<string> = {
  id: "cytoscape",
  name: "Cytoscape JSON",
  description:
    "Cytoscape elements format ({elements: [...]} with data.id / data.source / data.target).",
  detect(raw) {
    const t = raw.trim();
    if (!t.startsWith("{")) return false;
    return /"elements"\s*:/.test(t) && /"data"\s*:/.test(t);
  },
  parse(raw, ctx: ParseContext): ParseResult {
    if (raw.length > ctx.maxBytes) {
      return { ok: false, error: "Input exceeds size limit" };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return { ok: false, error: `Invalid JSON: ${(e as Error).message}` };
    }
    const root = parsed as { elements?: unknown };
    if (!root || typeof root !== "object" || !root.elements) {
      return { ok: false, error: "Missing 'elements' field" };
    }
    let rawNodes: unknown[] = [];
    let rawEdges: unknown[] = [];
    if (Array.isArray(root.elements)) {
      for (const el of root.elements) {
        if (!el || typeof el !== "object") continue;
        const d = (el as { data?: Record<string, unknown> }).data;
        if (!d) continue;
        if (d.source && d.target) rawEdges.push(el);
        else rawNodes.push(el);
      }
    } else if (typeof root.elements === "object") {
      const e = root.elements as { nodes?: unknown[]; edges?: unknown[] };
      rawNodes = Array.isArray(e.nodes) ? e.nodes : [];
      rawEdges = Array.isArray(e.edges) ? e.edges : [];
    }
    if (rawNodes.length > ctx.maxNodes) {
      return { ok: false, error: `Node count exceeds limit (${ctx.maxNodes})` };
    }
    const nodes: GFNode[] = [];
    const seen = new Set<string>();
    for (const el of rawNodes) {
      const d = (el as { data?: Record<string, unknown> }).data ?? {};
      const id = String(d.id ?? "");
      if (!id || seen.has(id)) continue;
      seen.add(id);
      nodes.push({
        id,
        label: String(d.label ?? d.name ?? id),
        kind: "default",
        level: 1,
        parent: typeof d.parent === "string" ? d.parent : undefined,
      });
    }
    const edges: GFEdge[] = [];
    rawEdges.forEach((el, idx) => {
      const d = (el as { data?: Record<string, unknown> }).data ?? {};
      const source = String(d.source ?? "");
      const target = String(d.target ?? "");
      if (!source || !target) return;
      edges.push({
        id: String(d.id ?? `e-${idx}-${source}-${target}`),
        source,
        target,
        kind: "data",
        label: d.label ? String(d.label) : undefined,
        level: 1,
      });
    });
    return {
      ok: true,
      data: {
        name: "Cytoscape Graph",
        source: "cytoscape",
        maxLevel: 1,
        nodes,
        edges,
      },
    };
  },
};
