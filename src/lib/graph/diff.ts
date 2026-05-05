import type { GraphForgeData } from "./types";

export interface GraphDiff {
  added: Set<string>;
  removed: Set<string>;
  changed: Set<string>;
}

/**
 * Computes per-graph diff sets keyed on node id.  The diff is symmetric:
 * `forA` flags nodes only in B (removed from A's perspective) and vice versa.
 * Changed = same id but different label/badges.
 */
export function diffGraphs(a: GraphForgeData, b: GraphForgeData): {
  forA: GraphDiff;
  forB: GraphDiff;
} {
  const aMap = new Map(a.nodes.map((n) => [n.id, n]));
  const bMap = new Map(b.nodes.map((n) => [n.id, n]));
  const forA: GraphDiff = { added: new Set(), removed: new Set(), changed: new Set() };
  const forB: GraphDiff = { added: new Set(), removed: new Set(), changed: new Set() };
  for (const [id, an] of aMap) {
    const bn = bMap.get(id);
    if (!bn) {
      // Only in A → "added" relative to B, "removed" relative to A's reference
      forA.added.add(id);
      forB.removed.add(id);
    } else {
      const same =
        an.label === bn.label &&
        an.kind === bn.kind &&
        JSON.stringify(an.badges ?? null) === JSON.stringify(bn.badges ?? null);
      if (!same) {
        forA.changed.add(id);
        forB.changed.add(id);
      }
    }
  }
  for (const [id] of bMap) {
    if (!aMap.has(id)) {
      forB.added.add(id);
      forA.removed.add(id);
    }
  }
  return { forA, forB };
}
