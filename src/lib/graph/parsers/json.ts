import { z } from "zod";
import type {
  GraphForgeData,
  ParseContext,
  ParseResult,
  ParserAdapter,
} from "../types";

const NodeSchema = z.object({
  id: z.string().min(1).max(256),
  label: z.string().max(256).optional(),
  kind: z.string().max(64).optional(),
  parent: z.string().max(256).optional(),
  level: z.number().int().min(1).max(10).optional(),
  description: z.string().max(2000).optional(),
  badges: z
    .array(
      z.object({
        label: z.string().max(64),
        variant: z
          .enum([
            "default",
            "secondary",
            "outline",
            "success",
            "warning",
            "info",
            "violet",
            "rose",
          ])
          .optional(),
      })
    )
    .max(8)
    .optional(),
  meta: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
  color: z.string().max(32).optional(),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
});

const EdgeSchema = z.object({
  id: z.string().min(1).max(256).optional(),
  source: z.string().min(1).max(256),
  target: z.string().min(1).max(256),
  kind: z.string().max(32).optional(),
  label: z.string().max(128).optional(),
  animated: z.boolean().optional(),
  level: z.number().int().min(1).max(10).optional(),
  meta: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
});

const GraphSchema = z.object({
  name: z.string().max(200).optional(),
  nodes: z.array(NodeSchema).max(5000),
  edges: z.array(EdgeSchema).max(20000),
  maxLevel: z.number().int().min(1).max(10).optional(),
  meta: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
});

const VALID_KINDS = new Set([
  "module",
  "layer",
  "block",
  "tensor",
  "param",
  "input",
  "output",
  "expert",
  "router",
  "attention",
  "mlp",
  "norm",
  "embedding",
  "head",
  "file",
  "function",
  "class",
  "package",
  "concept",
  "default",
]);

const VALID_EDGE_KINDS = new Set([
  "data",
  "residual",
  "dependency",
  "control",
  "weight",
  "default",
]);

export const JsonGraphParser: ParserAdapter<string> = {
  id: "json",
  name: "JSON Graph",
  description:
    "Standard {nodes:[], edges:[]} format. Inputs are validated and sanitized.",
  detect(raw) {
    const t = raw.trim();
    if (!t.startsWith("{") && !t.startsWith("[")) return false;
    return /"nodes"\s*:/.test(t) && /"edges"\s*:|"links"\s*:/.test(t);
  },
  parse(raw, ctx: ParseContext): ParseResult {
    if (raw.length > ctx.maxBytes) {
      return { ok: false, error: "Input exceeds size limit" };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return {
        ok: false,
        error: `Invalid JSON: ${(e as Error).message}`,
      };
    }
    // Normalize "links" → "edges"
    if (
      parsed &&
      typeof parsed === "object" &&
      "links" in parsed &&
      !("edges" in parsed)
    ) {
      (parsed as Record<string, unknown>).edges = (
        parsed as Record<string, unknown>
      ).links;
    }
    const result = GraphSchema.safeParse(parsed);
    if (!result.success) {
      return {
        ok: false,
        error: `Schema error: ${result.error.issues[0]?.message ?? "invalid"}`,
      };
    }
    const g = result.data;
    if (g.nodes.length > ctx.maxNodes) {
      return {
        ok: false,
        error: `Node count ${g.nodes.length} exceeds limit ${ctx.maxNodes}`,
      };
    }
    const ids = new Set<string>();
    for (const n of g.nodes) {
      if (ids.has(n.id)) return { ok: false, error: `Duplicate node id: ${n.id}` };
      ids.add(n.id);
    }
    let maxLevel = g.maxLevel ?? 1;
    for (const n of g.nodes) maxLevel = Math.max(maxLevel, n.level ?? 1);
    for (const e of g.edges) maxLevel = Math.max(maxLevel, e.level ?? 1);

    const data: GraphForgeData = {
      name: g.name ?? "Untitled Graph",
      source: "json",
      maxLevel,
      nodes: g.nodes.map((n) => ({
        id: n.id,
        label: n.label ?? n.id,
        kind: (VALID_KINDS.has(n.kind ?? "default") ? n.kind : "default") as
          | GraphForgeData["nodes"][number]["kind"],
        parent: n.parent,
        level: n.level ?? 1,
        badges: n.badges,
        description: n.description,
        meta: n.meta,
        color: n.color,
        position: n.position,
      })),
      edges: g.edges.map((e, idx) => ({
        id: e.id ?? `e-${idx}-${e.source}-${e.target}`,
        source: e.source,
        target: e.target,
        kind: (VALID_EDGE_KINDS.has(e.kind ?? "default") ? e.kind : "default") as
          | GraphForgeData["edges"][number]["kind"],
        label: e.label,
        animated: e.animated,
        level: e.level ?? 1,
        meta: e.meta,
      })),
      meta: g.meta,
    };
    return { ok: true, data };
  },
};
