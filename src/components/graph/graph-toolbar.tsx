"use client";

import { useGraphStore } from "@/lib/store/graph-store";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  GitCompareArrows,
  Search,
  X,
  ZoomIn,
  Download,
  Share2,
  Code2,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export function GraphToolbar({
  onShare,
  onExport,
  onEmbed,
  className,
}: {
  onShare?: () => void;
  onExport?: () => void;
  onEmbed?: () => void;
  className?: string;
}) {
  const views = useGraphStore((s) => s.views);
  const level = useGraphStore((s) => s.level);
  const setLevel = useGraphStore((s) => s.setLevel);
  const search = useGraphStore((s) => s.search);
  const setSearch = useGraphStore((s) => s.setSearch);
  const diffMode = useGraphStore((s) => s.diffMode);
  const toggleDiff = useGraphStore((s) => s.toggleDiff);
  const maxLevel = views.reduce((m, v) => Math.max(m, v.data.maxLevel), 1);

  return (
    <TooltipProvider delayDuration={150}>
      <div
        className={cn(
          "glass flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2 shadow-lg",
          className
        )}
      >
        <div className="flex items-center gap-2 min-w-[260px] max-w-[340px] flex-1">
          <ZoomIn className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground">
            Detail
          </span>
          <Slider
            min={1}
            max={Math.max(maxLevel, 1)}
            step={1}
            value={[Math.min(level, maxLevel)]}
            onValueChange={(v) => setLevel(v[0] ?? 1)}
            className="flex-1"
          />
          <Badge variant="outline" className="font-mono text-[10px]">
            L{level}/{maxLevel}
          </Badge>
        </div>

        <div className="relative flex-1 min-w-[180px] max-w-[260px]">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search nodes…"
            className="h-8 pl-8 pr-7 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          {views.length >= 2 && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={diffMode ? "default" : "ghost"}
                  size="sm"
                  onClick={toggleDiff}
                  className="h-8 px-2.5"
                >
                  <GitCompareArrows className="h-3.5 w-3.5" />
                  <span className="text-xs">Diff</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Highlight added / removed / changed nodes</TooltipContent>
            </Tooltip>
          )}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onExport}>
                <Download className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Export JSON</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onShare}>
                <Share2 className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Create share link</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onEmbed}>
                <Code2 className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Embed snippet</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </TooltipProvider>
  );
}
