import type {
  GraphForgeData,
  ParseContext,
  ParseResult,
  ParserAdapter,
} from "./types";
import { JsonGraphParser } from "./parsers/json";
import { MermaidParser } from "./parsers/mermaid";
import { DotParser } from "./parsers/dot";
import { CytoscapeParser } from "./parsers/cytoscape";
import { GraphMLParser } from "./parsers/graphml";
import { CodeDependencyParser } from "./parsers/code";
import { HuggingFaceParser } from "./parsers/huggingface";

/**
 * The pluggable parser engine.  Order matters: the first parser whose
 * `detect()` returns true claims the input.  HF is checked LAST in
 * auto-detect mode because its detector is broad (any "owner/name" pair).
 */
export const PARSERS: ParserAdapter[] = [
  CytoscapeParser,
  JsonGraphParser,
  MermaidParser,
  DotParser,
  GraphMLParser,
  CodeDependencyParser,
  HuggingFaceParser,
];

export const PARSER_BY_ID: Record<string, ParserAdapter> = Object.fromEntries(
  PARSERS.map((p) => [p.id, p])
);

export const DEFAULT_LIMITS: ParseContext = {
  maxNodes: 5000,
  maxBytes: 5 * 1024 * 1024, // 5 MB
};

export interface ParseEngineOptions extends Partial<ParseContext> {
  /** force a specific parser id; otherwise auto-detect */
  parserId?: string;
}

export async function detectParser(raw: string): Promise<ParserAdapter | null> {
  for (const p of PARSERS) {
    try {
      if (p.detect(raw)) return p;
    } catch {
      // ignore
    }
  }
  return null;
}

export async function parseGraph(
  raw: string,
  opts: ParseEngineOptions = {}
): Promise<ParseResult> {
  const ctx: ParseContext = {
    maxNodes: opts.maxNodes ?? DEFAULT_LIMITS.maxNodes,
    maxBytes: opts.maxBytes ?? DEFAULT_LIMITS.maxBytes,
    signal: opts.signal,
  };
  const parser = opts.parserId
    ? PARSER_BY_ID[opts.parserId]
    : await detectParser(raw);
  if (!parser) {
    return {
      ok: false,
      error:
        "Could not auto-detect format. Try selecting a parser explicitly (JSON, Mermaid, DOT, GraphML, Cytoscape, Hugging Face).",
    };
  }
  try {
    return await parser.parse(raw, ctx);
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export type { GraphForgeData };
