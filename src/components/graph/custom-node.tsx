"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { styleForKind } from "./node-styles";
import type { GFBadge, NodeKind } from "@/lib/graph/types";
import {
  Boxes,
  Layers,
  Zap,
  Sigma,
  Type,
  ArrowDownToLine,
  ArrowUpFromLine,
  Package,
  GitBranch,
  Share2,
  Sparkles,
  FileCode2,
  Network,
  Brackets,
} from "lucide-react";

const ICON: Record<NodeKind, React.ComponentType<{ className?: string }>> = {
  module: Boxes,
  layer: Layers,
  block: Boxes,
  attention: Network,
  mlp: Zap,
  norm: Sigma,
  embedding: Type,
  head: Sparkles,
  router: GitBranch,
  expert: Brackets,
  tensor: Layers,
  param: Layers,
  input: ArrowDownToLine,
  output: ArrowUpFromLine,
  file: FileCode2,
  function: Zap,
  class: Boxes,
  package: Package,
  concept: Share2,
  default: Boxes,
};

export interface CustomNodeData {
  label: string;
  kind: NodeKind;
  badges?: GFBadge[];
  description?: string;
  meta?: Record<string, string | number | boolean>;
  highlighted?: boolean;
  dimmed?: boolean;
  diff?: "added" | "removed" | "changed";
  level: number;
}

export const CustomNode = memo(function CustomNode({
  data,
  selected,
}: NodeProps) {
  const d = data as unknown as CustomNodeData;
  const kind = d.kind ?? "default";
  const s = styleForKind(kind);
  const Icon = ICON[kind] ?? Boxes;
  const diffRing =
    d.diff === "added"
      ? "ring-emerald-500/70"
      : d.diff === "removed"
      ? "ring-rose-500/70"
      : d.diff === "changed"
      ? "ring-amber-500/70"
      : "";
  return (
    <div
      className={cn(
        "node-shadow group relative min-w-[180px] max-w-[260px] rounded-xl border border-border/60 bg-gradient-to-br backdrop-blur-sm ring-1 ring-inset transition-all",
        s.bg,
        s.ring,
        s.glow,
        d.highlighted && "ring-2 ring-primary shadow-xl shadow-primary/40 scale-[1.03]",
        d.dimmed && "opacity-30",
        selected && "ring-2 ring-primary",
        diffRing && `ring-2 ${diffRing}`,
      )}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-primary/60 !border-background !w-2 !h-2"
      />
      <div className="flex items-start gap-2.5 p-3">
        <div className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-md", s.iconBg)}>
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[13px] font-semibold text-foreground">
              {d.label}
            </span>
            <span className="shrink-0 text-[9px] uppercase tracking-wider text-muted-foreground">
              {s.label}
            </span>
          </div>
          {d.badges && d.badges.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {d.badges.slice(0, 4).map((b, i) => (
                <Badge
                  key={i}
                  variant={b.variant ?? "default"}
                  className="text-[9px] py-0 px-1.5 font-mono"
                >
                  {b.label}
                </Badge>
              ))}
            </div>
          )}
          {d.description && (
            <p className="line-clamp-2 text-[10px] leading-tight text-muted-foreground">
              {d.description}
            </p>
          )}
        </div>
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-primary/60 !border-background !w-2 !h-2"
      />
    </div>
  );
});
