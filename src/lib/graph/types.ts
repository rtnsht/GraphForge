/**
 * Universal graph types used across all parsers.
 * All parsers convert their source format into these structures.
 */

export type NodeKind =
  | "module"
  | "layer"
  | "block"
  | "tensor"
  | "param"
  | "input"
  | "output"
  | "expert"
  | "router"
  | "attention"
  | "mlp"
  | "norm"
  | "embedding"
  | "head"
  | "file"
  | "function"
  | "class"
  | "package"
  | "concept"
  | "default";

export type EdgeKind =
  | "data"
  | "residual"
  | "dependency"
  | "control"
  | "weight"
  | "default";

export interface GFBadge {
  label: string;
  variant?:
    | "default"
    | "secondary"
    | "outline"
    | "success"
    | "warning"
    | "info"
    | "violet"
    | "rose";
}

export interface GFNode {
  id: string;
  label: string;
  kind: NodeKind;
  /** parent group id for collapsible sub-graphs */
  parent?: string;
  /** importance / detail level (1=high level, higher=more detailed) */
  level: number;
  badges?: GFBadge[];
  description?: string;
  /** key-value details displayed in the tooltip / side panel */
  meta?: Record<string, string | number | boolean>;
  /** override accent color */
  color?: string;
  /** explicit position (optional — default uses auto layout) */
  position?: { x: number; y: number };
  /** size hint (optional) */
  width?: number;
  height?: number;
}

export interface GFEdge {
  id: string;
  source: string;
  target: string;
  kind: EdgeKind;
  label?: string;
  animated?: boolean;
  level: number;
  meta?: Record<string, string | number | boolean>;
}

export interface GraphForgeData {
  /** display name */
  name: string;
  /** parser id that produced this */
  source: string;
  /** total levels available (1..maxLevel) */
  maxLevel: number;
  nodes: GFNode[];
  edges: GFEdge[];
  meta?: Record<string, string | number | boolean>;
}

export interface ParseContext {
  /** maximum number of nodes a parser is allowed to emit */
  maxNodes: number;
  /** maximum input size in bytes */
  maxBytes: number;
  /** signal for cancellation */
  signal?: AbortSignal;
}

export interface ParseResult {
  ok: boolean;
  data?: GraphForgeData;
  error?: string;
}

export interface ParserAdapter<TInput = unknown> {
  /** stable identifier */
  id: string;
  /** human-readable name */
  name: string;
  /** preview/help text */
  description: string;
  /** quickly say "yes I can handle this" without expensive work */
  detect: (raw: string) => boolean;
  parse: (raw: TInput, ctx: ParseContext) => Promise<ParseResult> | ParseResult;
}
