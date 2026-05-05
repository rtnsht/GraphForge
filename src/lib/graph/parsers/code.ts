import type {
  GFEdge,
  GFNode,
  ParseContext,
  ParseResult,
  ParserAdapter,
} from "../types";

/**
 * Best-effort dependency / structure parser for:
 *   - Python source files (top-level imports → graph)
 *   - requirements.txt (each pkg as a node, parent = root)
 *   - package.json (name + dependencies)
 *
 * Strictly text-based.  No code execution, no AST evaluation.
 */
const PY_IMPORT_RE = /^(?:from\s+([\w.]+)\s+import|import\s+([\w.,\s]+))/gm;
const PY_DEF_RE = /^\s*(?:async\s+)?def\s+([A-Za-z_]\w*)\s*\(/gm;
const PY_CLASS_RE = /^\s*class\s+([A-Za-z_]\w*)\s*[\(:]/gm;

function detectKind(raw: string): "python" | "requirements" | "package_json" | null {
  const t = raw.trim();
  if (t.startsWith("{") && /"dependencies"\s*:|"devDependencies"\s*:/.test(t) && /"name"\s*:/.test(t)) {
    return "package_json";
  }
  if (/^[\w.\-_]+\s*(?:[<>=!~]=?\s*[\w.+\-]+)?\s*$/m.test(t) && !t.includes("def ")) {
    // looks like requirements.txt
    if (t.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith("#")).every((l) => /^[\w.\-_]/.test(l))) {
      return "requirements";
    }
  }
  if (/\bdef\s+\w+\s*\(/.test(t) || /^\s*import\s+\w/m.test(t) || /^\s*from\s+\w/m.test(t)) {
    return "python";
  }
  return null;
}

export const CodeDependencyParser: ParserAdapter<string> = {
  id: "code",
  name: "Code Dependency",
  description: "Parses Python files (imports/classes/funcs), requirements.txt, or package.json into a graph.",
  detect(raw) {
    return detectKind(raw) !== null;
  },
  parse(raw, ctx: ParseContext): ParseResult {
    if (raw.length > ctx.maxBytes) {
      return { ok: false, error: "Input exceeds size limit" };
    }
    const kind = detectKind(raw);
    if (!kind) return { ok: false, error: "Unrecognized code format" };

    if (kind === "package_json") {
      let parsed: { name?: string; dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
      try {
        parsed = JSON.parse(raw);
      } catch (e) {
        return { ok: false, error: `Invalid JSON: ${(e as Error).message}` };
      }
      const root = parsed.name ?? "package";
      const nodes: GFNode[] = [{ id: root, label: root, kind: "package", level: 1 }];
      const edges: GFEdge[] = [];
      const add = (deps: Record<string, string> | undefined, kind: GFNode["kind"], variant: "default" | "info") => {
        if (!deps) return;
        for (const [name, ver] of Object.entries(deps)) {
          if (nodes.length >= ctx.maxNodes) break;
          nodes.push({
            id: name,
            label: name,
            kind,
            level: 1,
            badges: [{ label: ver, variant }],
          });
          edges.push({
            id: `e-${edges.length}-${root}-${name}`,
            source: root,
            target: name,
            kind: "dependency",
            level: 1,
          });
        }
      };
      add(parsed.dependencies, "package", "info");
      add(parsed.devDependencies, "package", "default");
      return {
        ok: true,
        data: { name: root, source: "code", maxLevel: 1, nodes, edges },
      };
    }

    if (kind === "requirements") {
      const root = "requirements.txt";
      const nodes: GFNode[] = [{ id: root, label: root, kind: "file", level: 1 }];
      const edges: GFEdge[] = [];
      for (const line of raw.split(/\r?\n/)) {
        const t = line.trim();
        if (!t || t.startsWith("#")) continue;
        const name = t.split(/[<>=!~ ]/)[0];
        if (!name) continue;
        if (nodes.length >= ctx.maxNodes) break;
        nodes.push({ id: name, label: name, kind: "package", level: 1 });
        edges.push({
          id: `e-${edges.length}-${root}-${name}`,
          source: root,
          target: name,
          kind: "dependency",
          level: 1,
        });
      }
      return {
        ok: true,
        data: { name: root, source: "code", maxLevel: 1, nodes, edges },
      };
    }

    // Python source
    const nodes: GFNode[] = [];
    const edges: GFEdge[] = [];
    const fileId = "module";
    nodes.push({ id: fileId, label: "module", kind: "file", level: 1 });

    const seenDeps = new Set<string>();
    let m: RegExpExecArray | null;
    PY_IMPORT_RE.lastIndex = 0;
    while ((m = PY_IMPORT_RE.exec(raw)) !== null) {
      const pkgs = m[1] ? [m[1]] : (m[2] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
      for (const p of pkgs) {
        const top = p.split(".")[0].split(" as ")[0];
        if (!top || seenDeps.has(top)) continue;
        seenDeps.add(top);
        if (nodes.length >= ctx.maxNodes) break;
        nodes.push({ id: `pkg:${top}`, label: top, kind: "package", level: 1 });
        edges.push({
          id: `e-${edges.length}-${fileId}-${top}`,
          source: fileId,
          target: `pkg:${top}`,
          kind: "dependency",
          level: 1,
        });
      }
    }

    PY_CLASS_RE.lastIndex = 0;
    while ((m = PY_CLASS_RE.exec(raw)) !== null) {
      if (nodes.length >= ctx.maxNodes) break;
      const name = m[1];
      const nid = `class:${name}`;
      nodes.push({ id: nid, label: name, kind: "class", level: 2, parent: fileId });
      edges.push({
        id: `e-${edges.length}-${fileId}-${nid}`,
        source: fileId,
        target: nid,
        kind: "control",
        level: 2,
      });
    }

    PY_DEF_RE.lastIndex = 0;
    while ((m = PY_DEF_RE.exec(raw)) !== null) {
      if (nodes.length >= ctx.maxNodes) break;
      const name = m[1];
      const nid = `def:${name}`;
      nodes.push({ id: nid, label: name, kind: "function", level: 2, parent: fileId });
      edges.push({
        id: `e-${edges.length}-${fileId}-${nid}`,
        source: fileId,
        target: nid,
        kind: "control",
        level: 2,
      });
    }

    return {
      ok: true,
      data: {
        name: "Python Module",
        source: "code",
        maxLevel: 2,
        nodes,
        edges,
      },
    };
  },
};
