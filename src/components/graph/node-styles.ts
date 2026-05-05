import type { NodeKind } from "@/lib/graph/types";

interface KindStyle {
  ring: string;
  bg: string;
  iconBg: string;
  glow: string;
  label: string;
}

const STYLES: Record<NodeKind, KindStyle> = {
  module: {
    ring: "ring-violet-500/40",
    bg: "from-violet-500/15 to-fuchsia-500/10",
    iconBg: "bg-violet-500/20 text-violet-300",
    glow: "shadow-violet-500/20",
    label: "Module",
  },
  layer: {
    ring: "ring-cyan-500/40",
    bg: "from-cyan-500/15 to-sky-500/10",
    iconBg: "bg-cyan-500/20 text-cyan-300",
    glow: "shadow-cyan-500/20",
    label: "Layer",
  },
  block: {
    ring: "ring-indigo-500/40",
    bg: "from-indigo-500/15 to-violet-500/10",
    iconBg: "bg-indigo-500/20 text-indigo-300",
    glow: "shadow-indigo-500/20",
    label: "Block",
  },
  attention: {
    ring: "ring-fuchsia-500/40",
    bg: "from-fuchsia-500/15 to-pink-500/10",
    iconBg: "bg-fuchsia-500/20 text-fuchsia-300",
    glow: "shadow-fuchsia-500/20",
    label: "Attention",
  },
  mlp: {
    ring: "ring-emerald-500/40",
    bg: "from-emerald-500/15 to-teal-500/10",
    iconBg: "bg-emerald-500/20 text-emerald-300",
    glow: "shadow-emerald-500/20",
    label: "MLP",
  },
  norm: {
    ring: "ring-amber-500/40",
    bg: "from-amber-500/15 to-yellow-500/10",
    iconBg: "bg-amber-500/20 text-amber-300",
    glow: "shadow-amber-500/20",
    label: "Norm",
  },
  embedding: {
    ring: "ring-sky-500/40",
    bg: "from-sky-500/15 to-blue-500/10",
    iconBg: "bg-sky-500/20 text-sky-300",
    glow: "shadow-sky-500/20",
    label: "Embed",
  },
  head: {
    ring: "ring-rose-500/40",
    bg: "from-rose-500/15 to-pink-500/10",
    iconBg: "bg-rose-500/20 text-rose-300",
    glow: "shadow-rose-500/20",
    label: "Head",
  },
  router: {
    ring: "ring-orange-500/40",
    bg: "from-orange-500/15 to-red-500/10",
    iconBg: "bg-orange-500/20 text-orange-300",
    glow: "shadow-orange-500/20",
    label: "Router",
  },
  expert: {
    ring: "ring-purple-500/40",
    bg: "from-purple-500/15 to-violet-500/10",
    iconBg: "bg-purple-500/20 text-purple-300",
    glow: "shadow-purple-500/20",
    label: "Expert",
  },
  tensor: {
    ring: "ring-zinc-500/40",
    bg: "from-zinc-500/15 to-zinc-500/5",
    iconBg: "bg-zinc-500/20 text-zinc-300",
    glow: "shadow-zinc-500/20",
    label: "Tensor",
  },
  param: {
    ring: "ring-zinc-500/40",
    bg: "from-zinc-500/15 to-zinc-500/5",
    iconBg: "bg-zinc-500/20 text-zinc-300",
    glow: "shadow-zinc-500/20",
    label: "Param",
  },
  input: {
    ring: "ring-emerald-500/50",
    bg: "from-emerald-500/20 to-cyan-500/15",
    iconBg: "bg-emerald-500/30 text-emerald-200",
    glow: "shadow-emerald-500/30",
    label: "Input",
  },
  output: {
    ring: "ring-rose-500/50",
    bg: "from-rose-500/20 to-orange-500/15",
    iconBg: "bg-rose-500/30 text-rose-200",
    glow: "shadow-rose-500/30",
    label: "Output",
  },
  file: {
    ring: "ring-blue-500/40",
    bg: "from-blue-500/15 to-indigo-500/10",
    iconBg: "bg-blue-500/20 text-blue-300",
    glow: "shadow-blue-500/20",
    label: "File",
  },
  function: {
    ring: "ring-teal-500/40",
    bg: "from-teal-500/15 to-emerald-500/10",
    iconBg: "bg-teal-500/20 text-teal-300",
    glow: "shadow-teal-500/20",
    label: "Function",
  },
  class: {
    ring: "ring-cyan-500/40",
    bg: "from-cyan-500/15 to-blue-500/10",
    iconBg: "bg-cyan-500/20 text-cyan-300",
    glow: "shadow-cyan-500/20",
    label: "Class",
  },
  package: {
    ring: "ring-violet-500/40",
    bg: "from-violet-500/15 to-purple-500/10",
    iconBg: "bg-violet-500/20 text-violet-300",
    glow: "shadow-violet-500/20",
    label: "Package",
  },
  concept: {
    ring: "ring-pink-500/40",
    bg: "from-pink-500/15 to-fuchsia-500/10",
    iconBg: "bg-pink-500/20 text-pink-300",
    glow: "shadow-pink-500/20",
    label: "Concept",
  },
  default: {
    ring: "ring-zinc-500/30",
    bg: "from-zinc-500/10 to-zinc-500/5",
    iconBg: "bg-zinc-500/20 text-zinc-300",
    glow: "shadow-zinc-500/10",
    label: "Node",
  },
};

export function styleForKind(kind: NodeKind): KindStyle {
  return STYLES[kind] ?? STYLES.default;
}
