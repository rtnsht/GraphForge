"use client";

import { useMemo } from "react";
import { useGraphStore } from "@/lib/store/graph-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { styleForKind } from "./node-styles";

export function NodeDetailsPanel({ className }: { className?: string }) {
  const selectedId = useGraphStore((s) => s.selectedId);
  const selectNode = useGraphStore((s) => s.selectNode);
  const views = useGraphStore((s) => s.views);
  const node = useMemo(() => {
    if (!selectedId) return null;
    for (const v of views) {
      const n = v.data.nodes.find((x) => x.id === selectedId);
      if (n) return { node: n, view: v };
    }
    return null;
  }, [selectedId, views]);

  if (!node) return null;
  const s = styleForKind(node.node.kind);

  return (
    <div
      className={cn(
        "glass animate-slide-up flex w-[340px] flex-col gap-3 rounded-xl border p-4 shadow-2xl",
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className={cn("h-2 w-2 rounded-full", s.iconBg.replace("text-", "bg-").split(" ")[0])} />
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.label}</span>
          </div>
          <h3 className="text-sm font-semibold">{node.node.label}</h3>
          <span className="font-mono text-[10px] text-muted-foreground">{node.node.id}</span>
        </div>
        <Button variant="ghost" size="icon" onClick={() => selectNode(null)} className="h-7 w-7 -mr-1 -mt-1">
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
      {node.node.badges && node.node.badges.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {node.node.badges.map((b, i) => (
            <Badge key={i} variant={b.variant ?? "default"} className="text-[10px]">
              {b.label}
            </Badge>
          ))}
        </div>
      )}
      {node.node.description && (
        <p className="text-xs text-muted-foreground leading-relaxed">{node.node.description}</p>
      )}
      {node.node.meta && Object.keys(node.node.meta).length > 0 && (
        <div className="flex flex-col gap-1 rounded-md border border-border/50 bg-muted/40 p-2.5">
          {Object.entries(node.node.meta).map(([k, v]) => (
            <div key={k} className="flex items-center justify-between text-[11px]">
              <span className="font-mono text-muted-foreground">{k}</span>
              <span className="font-mono text-foreground">{String(v)}</span>
            </div>
          ))}
        </div>
      )}
      <div className="border-t border-border/50 pt-2 text-[10px] text-muted-foreground">
        From <span className="font-mono">{node.view.title}</span> · level {node.node.level}
      </div>
    </div>
  );
}
