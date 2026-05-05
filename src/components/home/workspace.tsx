"use client";

import { useGraphStore } from "@/lib/store/graph-store";
import { GraphWorkspace } from "@/components/graph/graph-workspace";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function Workspace() {
  const views = useGraphStore((s) => s.views);
  const clearViews = useGraphStore((s) => s.clearViews);

  if (views.length === 0) return null;

  return (
    <section id="workspace" className="flex flex-col gap-3 scroll-mt-20">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl md:text-3xl font-semibold">Workspace</h2>
          <p className="text-xs text-muted-foreground mt-1">
            {views.length === 1
              ? "Add a second graph to compare side-by-side."
              : `Comparing ${views.length} graphs in synced view.`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              >
                <Plus className="h-3.5 w-3.5" />
                Add graph
              </Button>
            </TooltipTrigger>
            <TooltipContent>Use the input above to load another graph.</TooltipContent>
          </Tooltip>
          <Button variant="ghost" size="sm" onClick={clearViews}>
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </Button>
        </div>
      </div>
      <div className="rounded-2xl border bg-card/30 p-3 min-h-[600px] flex">
        <GraphWorkspace className="flex-1" />
      </div>
    </section>
  );
}
