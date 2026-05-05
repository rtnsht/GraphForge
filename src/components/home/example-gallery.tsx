"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EXAMPLES } from "@/lib/graph/examples";
import { useGraphStore } from "@/lib/store/graph-store";
import { nanoid } from "nanoid";
import { toast } from "sonner";
import { Brain, Workflow, Network, Server, FileCode2, GitBranch } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

const TAG_ICONS = {
  model: Brain,
  agent: Workflow,
  knowledge: Network,
  infra: Server,
  code: FileCode2,
};

export function ExampleGallery() {
  const addView = useGraphStore((s) => s.addView);
  const clearViews = useGraphStore((s) => s.clearViews);
  const [loading, setLoading] = useState<string | null>(null);

  const load = async (id: string) => {
    const ex = EXAMPLES.find((e) => e.id === id);
    if (!ex) return;
    setLoading(id);
    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ input: ex.input, parserId: ex.format }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: import("@/lib/graph/types").GraphForgeData;
        error?: string;
      };
      if (!json.ok || !json.data) throw new Error(json.error ?? "Failed");
      clearViews();
      addView({ id: nanoid(8), title: ex.name, data: json.data, level: 1 });
      toast.success(`Loaded "${ex.name}"`);
      requestAnimationFrame(() => {
        document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {EXAMPLES.map((ex) => {
        const Icon = (ex.tag && TAG_ICONS[ex.tag]) ?? GitBranch;
        const isLoading = loading === ex.id;
        return (
          <button
            key={ex.id}
            onClick={() => load(ex.id)}
            disabled={isLoading}
            className="group text-left"
          >
            <Card
              className={cn(
                "h-full overflow-hidden border-border/60 bg-card/50 transition-all duration-300",
                "group-hover:border-primary/60 group-hover:shadow-xl group-hover:shadow-primary/10 group-hover:-translate-y-0.5",
                isLoading && "opacity-60"
              )}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  {ex.tag && (
                    <Badge variant="outline" className="text-[10px] capitalize">
                      {ex.tag}
                    </Badge>
                  )}
                </div>
                <CardTitle className="mt-3 text-sm">{ex.name}</CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  {ex.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {ex.format} {isLoading ? "· loading…" : ""}
                </span>
              </CardContent>
            </Card>
          </button>
        );
      })}
    </div>
  );
}
