import type { GFEdge, GFNode } from "./types";

/**
 * Lightweight, deterministic layered layout (no external dep).
 * Computes layers via longest-path topo-sort, then positions nodes
 * left-to-right with vertical spread.  Cycles are tolerated.
 */
export function layoutGraph(
  nodes: GFNode[],
  edges: GFEdge[],
  opts: { direction?: "LR" | "TB"; layerGap?: number; nodeGap?: number } = {}
): GFNode[] {
  const direction = opts.direction ?? "TB";
  const layerGap = opts.layerGap ?? 130;
  const nodeGap = opts.nodeGap ?? 60;

  const idToNode = new Map(nodes.map((n) => [n.id, n]));
  const incoming = new Map<string, string[]>();
  const outgoing = new Map<string, string[]>();
  for (const n of nodes) {
    incoming.set(n.id, []);
    outgoing.set(n.id, []);
  }
  for (const e of edges) {
    if (!idToNode.has(e.source) || !idToNode.has(e.target)) continue;
    outgoing.get(e.source)!.push(e.target);
    incoming.get(e.target)!.push(e.source);
  }

  // Longest-path layering with cycle tolerance.
  const layer = new Map<string, number>();
  const visiting = new Set<string>();
  const visit = (id: string): number => {
    if (layer.has(id)) return layer.get(id)!;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const preds = incoming.get(id) ?? [];
    let l = 0;
    for (const p of preds) l = Math.max(l, visit(p) + 1);
    visiting.delete(id);
    layer.set(id, l);
    return l;
  };
  for (const n of nodes) visit(n.id);

  // Group by layer
  const byLayer = new Map<number, GFNode[]>();
  for (const n of nodes) {
    const l = layer.get(n.id) ?? 0;
    if (!byLayer.has(l)) byLayer.set(l, []);
    byLayer.get(l)!.push(n);
  }

  const positioned: GFNode[] = [];
  const sortedLayers = [...byLayer.keys()].sort((a, b) => a - b);
  for (const l of sortedLayers) {
    const items = byLayer.get(l)!;
    items.sort((a, b) => a.label.localeCompare(b.label));
    const w = 220;
    const h = 70;
    const total = items.length;
    items.forEach((n, i) => {
      const offset = (i - (total - 1) / 2) * (h + nodeGap);
      const pos =
        direction === "TB"
          ? { x: offset * 2, y: l * layerGap }
          : { x: l * (w + 80), y: offset };
      positioned.push({ ...n, position: n.position ?? pos });
    });
  }
  return positioned;
}
