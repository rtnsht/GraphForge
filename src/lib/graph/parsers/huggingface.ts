import type {
  GFEdge,
  GFNode,
  GraphForgeData,
  ParseContext,
  ParseResult,
  ParserAdapter,
} from "../types";
import { formatNumber } from "../../utils";

/**
 * HuggingFace model parser.
 *
 * Strategy:
 *   1. Fetch ONLY the model's `config.json` from the public HF endpoint.
 *      We never download weights and never execute Python. `trust_remote_code`
 *      is irrelevant since we don't import the model — we synthesize the
 *      architecture from the declared config using a curated family map.
 *   2. Map well-known `model_type` values → architecture builder.
 *   3. Fall back to a "generic transformer" template if the family is unknown.
 *
 * Input: a `repo_id` like "meta-llama/Llama-3.2-1B" OR an HF URL.
 */

const HF_HOST = "https://huggingface.co";

interface HFConfig {
  model_type?: string;
  architectures?: string[];
  hidden_size?: number;
  num_hidden_layers?: number;
  num_attention_heads?: number;
  num_key_value_heads?: number;
  intermediate_size?: number;
  vocab_size?: number;
  max_position_embeddings?: number;
  rms_norm_eps?: number;
  rope_theta?: number;
  num_local_experts?: number;
  num_experts_per_tok?: number;
  num_experts?: number;
  tie_word_embeddings?: boolean;
  hidden_act?: string;
  // ViT / CLIP
  image_size?: number;
  patch_size?: number;
  num_channels?: number;
  // CLIP
  text_config?: HFConfig;
  vision_config?: HFConfig;
  projection_dim?: number;
  [k: string]: unknown;
}

export function normalizeRepoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  // URL form
  const urlMatch = trimmed.match(
    /^https?:\/\/(?:www\.)?(?:huggingface\.co|hf\.co)\/([\w.-]+\/[\w.-]+)/i
  );
  if (urlMatch) return urlMatch[1];
  // Bare repo_id
  if (/^[\w.-]+\/[\w.-]+$/.test(trimmed)) return trimmed;
  return null;
}

export async function fetchHFConfig(
  repoId: string,
  signal?: AbortSignal
): Promise<HFConfig> {
  const url = `${HF_HOST}/${repoId}/resolve/main/config.json`;
  const res = await fetch(url, {
    headers: { accept: "application/json" },
    signal,
    // server-side only — never proxy this through the user's browser to avoid CORS surprises
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch HF config for ${repoId} (${res.status})`);
  }
  // Cap response size at 2MB
  const text = await res.text();
  if (text.length > 2_000_000) throw new Error("HF config exceeds 2MB cap");
  return JSON.parse(text) as HFConfig;
}

/* ----------------------------------------------------------------- */
/* Architecture builders                                              */
/* ----------------------------------------------------------------- */

interface BuildOut {
  nodes: GFNode[];
  edges: GFEdge[];
  maxLevel: number;
}

function id(...parts: (string | number)[]): string {
  return parts.join(".");
}

function pushEdge(
  edges: GFEdge[],
  source: string,
  target: string,
  kind: GFEdge["kind"] = "data",
  level = 1,
  opts: Partial<GFEdge> = {}
) {
  edges.push({
    id: `e-${edges.length}-${source}-${target}`,
    source,
    target,
    kind,
    level,
    animated: opts.animated,
    label: opts.label,
  });
}

function buildDecoderTransformer(
  cfg: HFConfig,
  prefix: string,
  family: "llama" | "gemma" | "qwen" | "mistral" | "phi" | "deepseek" | "generic"
): BuildOut {
  const nodes: GFNode[] = [];
  const edges: GFEdge[] = [];
  const layers = cfg.num_hidden_layers ?? 12;
  const hidden = cfg.hidden_size ?? 0;
  const heads = cfg.num_attention_heads ?? 0;
  const kvHeads = cfg.num_key_value_heads ?? heads;
  const intermediate = cfg.intermediate_size ?? hidden * 4;
  const vocab = cfg.vocab_size ?? 0;
  const isMoE = (cfg.num_local_experts ?? cfg.num_experts ?? 0) > 0;
  const numExperts = cfg.num_local_experts ?? cfg.num_experts ?? 0;
  const expertsPerTok = cfg.num_experts_per_tok ?? 0;

  const inputId = id(prefix, "input");
  nodes.push({
    id: inputId,
    label: "Input Tokens",
    kind: "input",
    level: 1,
    badges: vocab ? [{ label: `vocab ${formatNumber(vocab)}`, variant: "info" }] : undefined,
  });

  const embId = id(prefix, "embed");
  nodes.push({
    id: embId,
    label: "Token Embedding",
    kind: "embedding",
    level: 1,
    badges: hidden ? [{ label: `d=${hidden}`, variant: "default" }] : undefined,
    description: "Embed input ids into hidden_size vectors.",
  });
  pushEdge(edges, inputId, embId);

  let prev = embId;
  // Always a "stack" group at level 1; expand into L blocks at level ≥ 2; expand into details at level ≥ 3.
  const stackId = id(prefix, "stack");
  nodes.push({
    id: stackId,
    label: `${family.toUpperCase()} Decoder Stack`,
    kind: "module",
    level: 1,
    badges: [
      { label: `L=${layers}`, variant: "violet" },
      ...(heads ? [{ label: `H=${heads}`, variant: "info" } as const] : []),
      ...(isMoE ? [{ label: `MoE ${numExperts}`, variant: "rose" } as const] : []),
    ],
    description: `${layers} transformer decoder blocks${
      isMoE ? ` with ${numExperts} experts (${expertsPerTok}/tok)` : ""
    }.`,
  });
  pushEdge(edges, prev, stackId);
  prev = stackId;

  // Level 2: each block
  for (let i = 0; i < layers; i++) {
    const blockId = id(prefix, "block", i);
    nodes.push({
      id: blockId,
      label: `Block ${i}`,
      kind: "block",
      level: 2,
      parent: stackId,
      description: `Decoder layer ${i}`,
    });

    // Level 3: sublayers
    const inNorm = id(prefix, "block", i, "norm1");
    const attn = id(prefix, "block", i, "attn");
    const outNorm = id(prefix, "block", i, "norm2");
    const mlpId = id(prefix, "block", i, "mlp");
    const res1 = id(prefix, "block", i, "res1");
    const res2 = id(prefix, "block", i, "res2");

    nodes.push({
      id: inNorm,
      label: family === "llama" || family === "qwen" || family === "deepseek" ? "RMSNorm" : "LayerNorm",
      kind: "norm",
      level: 3,
      parent: blockId,
    });
    nodes.push({
      id: attn,
      label: kvHeads !== heads ? "GQA Self-Attention" : "Self-Attention",
      kind: "attention",
      level: 3,
      parent: blockId,
      badges: [
        { label: `Q=${heads}`, variant: "info" },
        { label: `KV=${kvHeads}`, variant: "info" },
      ],
      description: `Q heads=${heads}, KV heads=${kvHeads}, head dim=${
        hidden && heads ? hidden / heads : "?"
      }`,
    });
    nodes.push({
      id: res1,
      label: "+",
      kind: "default",
      level: 3,
      parent: blockId,
    });
    nodes.push({
      id: outNorm,
      label: family === "llama" || family === "qwen" ? "RMSNorm" : "LayerNorm",
      kind: "norm",
      level: 3,
      parent: blockId,
    });

    if (isMoE) {
      const router = id(prefix, "block", i, "router");
      nodes.push({
        id: router,
        label: "Router (TopK)",
        kind: "router",
        level: 3,
        parent: blockId,
        badges: [{ label: `top ${expertsPerTok}/${numExperts}`, variant: "warning" }],
      });
      pushEdge(edges, outNorm, router);
      for (let e = 0; e < Math.min(numExperts, 32); e++) {
        const expId = id(prefix, "block", i, "expert", e);
        nodes.push({
          id: expId,
          label: `Expert ${e}`,
          kind: "expert",
          level: 4,
          parent: blockId,
          badges: [{ label: `ffn=${formatNumber(intermediate)}`, variant: "secondary" }],
        });
        pushEdge(edges, router, expId, "weight", 4, { animated: true });
        pushEdge(edges, expId, res2, "data", 4);
      }
      nodes.push({
        id: res2,
        label: "+",
        kind: "default",
        level: 3,
        parent: blockId,
      });
    } else {
      nodes.push({
        id: mlpId,
        label: family === "gemma" ? "GeGLU" : family === "phi" ? "GELU" : "SwiGLU",
        kind: "mlp",
        level: 3,
        parent: blockId,
        badges: [{ label: `ffn=${formatNumber(intermediate)}`, variant: "secondary" }],
      });
      pushEdge(edges, outNorm, mlpId);
      nodes.push({
        id: res2,
        label: "+",
        kind: "default",
        level: 3,
        parent: blockId,
      });
      pushEdge(edges, mlpId, res2);
    }

    pushEdge(edges, prev, inNorm, "data", 2);
    pushEdge(edges, inNorm, attn);
    pushEdge(edges, attn, res1);
    pushEdge(edges, prev, res1, "residual", 3, { animated: true, label: "residual" });
    pushEdge(edges, res1, outNorm);
    pushEdge(edges, res1, res2, "residual", 3, { animated: true, label: "residual" });

    prev = res2;
  }

  const finalNorm = id(prefix, "final_norm");
  nodes.push({
    id: finalNorm,
    label: "Final RMSNorm",
    kind: "norm",
    level: 1,
  });
  pushEdge(edges, prev, finalNorm);

  const lmHead = id(prefix, "lm_head");
  nodes.push({
    id: lmHead,
    label: "LM Head",
    kind: "head",
    level: 1,
    badges: vocab ? [{ label: `→ ${formatNumber(vocab)}`, variant: "info" }] : undefined,
    description: cfg.tie_word_embeddings
      ? "Tied to input embedding."
      : "Linear projection to vocab.",
  });
  pushEdge(edges, finalNorm, lmHead);

  const out = id(prefix, "output");
  nodes.push({ id: out, label: "Logits", kind: "output", level: 1 });
  pushEdge(edges, lmHead, out);

  return { nodes, edges, maxLevel: isMoE ? 4 : 3 };
}

function buildVisionTransformer(cfg: HFConfig, prefix: string): BuildOut {
  const nodes: GFNode[] = [];
  const edges: GFEdge[] = [];
  const layers = cfg.num_hidden_layers ?? 12;
  const hidden = cfg.hidden_size ?? 0;
  const heads = cfg.num_attention_heads ?? 0;
  const intermediate = cfg.intermediate_size ?? hidden * 4;
  const patch = cfg.patch_size ?? 16;
  const imgSize = cfg.image_size ?? 224;

  const input = id(prefix, "input");
  nodes.push({
    id: input,
    label: "Image",
    kind: "input",
    level: 1,
    badges: [{ label: `${imgSize}×${imgSize}`, variant: "info" }],
  });

  const patchEmbed = id(prefix, "patch_embed");
  nodes.push({
    id: patchEmbed,
    label: "Patch Embed",
    kind: "embedding",
    level: 1,
    badges: [{ label: `${patch}×${patch}`, variant: "default" }],
  });
  pushEdge(edges, input, patchEmbed);

  const stack = id(prefix, "stack");
  nodes.push({
    id: stack,
    label: "ViT Encoder",
    kind: "module",
    level: 1,
    badges: [{ label: `L=${layers}`, variant: "violet" }],
  });
  pushEdge(edges, patchEmbed, stack);

  let prev = stack;
  for (let i = 0; i < layers; i++) {
    const block = id(prefix, "block", i);
    nodes.push({ id: block, label: `Block ${i}`, kind: "block", level: 2, parent: stack });
    const attn = id(prefix, "block", i, "attn");
    const mlp = id(prefix, "block", i, "mlp");
    nodes.push({
      id: attn,
      label: "Self-Attention",
      kind: "attention",
      level: 3,
      parent: block,
      badges: [{ label: `H=${heads}`, variant: "info" }],
    });
    nodes.push({
      id: mlp,
      label: "MLP (GELU)",
      kind: "mlp",
      level: 3,
      parent: block,
      badges: [{ label: `ffn=${formatNumber(intermediate)}`, variant: "secondary" }],
    });
    pushEdge(edges, prev, block, "data", 2);
    pushEdge(edges, attn, mlp);
    prev = block;
  }

  const head = id(prefix, "head");
  nodes.push({
    id: head,
    label: "Pooler / Head",
    kind: "head",
    level: 1,
  });
  pushEdge(edges, prev, head);

  return { nodes, edges, maxLevel: 3 };
}

function buildCLIP(cfg: HFConfig): BuildOut {
  const nodes: GFNode[] = [];
  const edges: GFEdge[] = [];
  const text = cfg.text_config ?? {};
  const vision = cfg.vision_config ?? {};
  const proj = cfg.projection_dim ?? 0;

  const t = buildDecoderTransformer(
    { ...text, model_type: "clip-text" } as HFConfig,
    "text",
    "generic"
  );
  const v = buildVisionTransformer(vision, "vision");
  nodes.push(...t.nodes, ...v.nodes);
  edges.push(...t.edges, ...v.edges);

  const projT = "text.proj";
  const projV = "vision.proj";
  nodes.push({
    id: projT,
    label: "Text Projection",
    kind: "head",
    level: 1,
    badges: proj ? [{ label: `→${proj}`, variant: "default" }] : undefined,
  });
  nodes.push({
    id: projV,
    label: "Vision Projection",
    kind: "head",
    level: 1,
    badges: proj ? [{ label: `→${proj}`, variant: "default" }] : undefined,
  });
  pushEdge(edges, "text.lm_head", projT);
  pushEdge(edges, "vision.head", projV);

  nodes.push({
    id: "contrastive",
    label: "Contrastive Loss",
    kind: "output",
    level: 1,
    description: "Cosine similarity between aligned text/image embeddings.",
  });
  pushEdge(edges, projT, "contrastive");
  pushEdge(edges, projV, "contrastive");

  return { nodes, edges, maxLevel: Math.max(t.maxLevel, v.maxLevel) };
}

/* ----------------------------------------------------------------- */
/* Family detection                                                  */
/* ----------------------------------------------------------------- */

function familyOf(modelType: string | undefined): "llama" | "gemma" | "qwen" | "mistral" | "phi" | "deepseek" | "generic" {
  if (!modelType) return "generic";
  const t = modelType.toLowerCase();
  if (t.includes("llama")) return "llama";
  if (t.includes("gemma")) return "gemma";
  if (t.includes("qwen")) return "qwen";
  if (t.includes("mistral") || t.includes("mixtral")) return "mistral";
  if (t.includes("phi")) return "phi";
  if (t.includes("deepseek")) return "deepseek";
  return "generic";
}

export function buildGraphFromConfig(cfg: HFConfig, repoId: string): GraphForgeData {
  const mt = (cfg.model_type ?? "").toLowerCase();
  let out: BuildOut;
  if (mt === "clip" || (cfg.text_config && cfg.vision_config)) {
    out = buildCLIP(cfg);
  } else if (mt === "vit" || mt === "deit" || mt === "beit" || cfg.patch_size) {
    out = buildVisionTransformer(cfg, "vit");
  } else {
    out = buildDecoderTransformer(cfg, "model", familyOf(mt));
  }
  return {
    name: repoId,
    source: "huggingface",
    maxLevel: out.maxLevel,
    nodes: out.nodes,
    edges: out.edges,
    meta: {
      model_type: cfg.model_type ?? "unknown",
      hidden_size: cfg.hidden_size ?? 0,
      num_hidden_layers: cfg.num_hidden_layers ?? 0,
      num_attention_heads: cfg.num_attention_heads ?? 0,
      vocab_size: cfg.vocab_size ?? 0,
    },
  };
}

export const HuggingFaceParser: ParserAdapter<string> = {
  id: "huggingface",
  name: "Hugging Face",
  description:
    "Fetches the model's config.json from huggingface.co (no weights, no remote code) and synthesizes its architecture.",
  detect(raw) {
    return !!normalizeRepoId(raw);
  },
  async parse(raw, ctx: ParseContext): Promise<ParseResult> {
    const repoId = normalizeRepoId(raw);
    if (!repoId) return { ok: false, error: "Not a recognizable HF repo id or URL." };
    try {
      const cfg = await fetchHFConfig(repoId, ctx.signal);
      const data = buildGraphFromConfig(cfg, repoId);
      if (data.nodes.length > ctx.maxNodes) {
        return { ok: false, error: `Graph exceeds node limit (${ctx.maxNodes})` };
      }
      return { ok: true, data };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  },
};
