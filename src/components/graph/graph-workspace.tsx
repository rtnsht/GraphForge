"use client";

import { useCallback, useMemo, useState } from "react";
import { useGraphStore } from "@/lib/store/graph-store";
import { GraphCanvas } from "./graph-canvas";
import { GraphToolbar } from "./graph-toolbar";
import { NodeDetailsPanel } from "./node-details-panel";
import { diffGraphs } from "@/lib/graph/diff";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function GraphWorkspace({ className }: { className?: string }) {
  const views = useGraphStore((s) => s.views);
  const removeView = useGraphStore((s) => s.removeView);
  const level = useGraphStore((s) => s.level);
  const search = useGraphStore((s) => s.search);
  const selectNode = useGraphStore((s) => s.selectNode);
  const diffMode = useGraphStore((s) => s.diffMode);

  const diff = useMemo(() => {
    if (!diffMode || views.length < 2) return null;
    return diffGraphs(views[0].data, views[1].data);
  }, [diffMode, views]);

  const [embedOpen, setEmbedOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  const onExport = useCallback(() => {
    const v = views[0];
    if (!v) return;
    const blob = new Blob([JSON.stringify(v.data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${v.title.replace(/[^\w.-]+/g, "_")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported graph as JSON");
  }, [views]);

  const onShare = useCallback(async () => {
    const v = views[0];
    if (!v) return;
    try {
      const res = await fetch("/api/share", {
        method: "POST",
        body: JSON.stringify(v.data),
        headers: { "content-type": "application/json" },
      });
      const json = (await res.json()) as { ok: boolean; id?: string; error?: string };
      if (!json.ok || !json.id) throw new Error(json.error ?? "Share failed");
      const url = `${window.location.origin}/g/${json.id}`;
      setShareUrl(url);
      setShareOpen(true);
      try {
        await navigator.clipboard.writeText(url);
        toast.success("Share link copied to clipboard");
      } catch {
        toast.success("Share link created");
      }
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, [views]);

  if (views.length === 0) return null;

  return (
    <div className={cn("flex h-full w-full flex-col gap-3", className)}>
      <div className="flex items-center justify-between gap-3">
        <GraphToolbar
          onShare={onShare}
          onExport={onExport}
          onEmbed={() => setEmbedOpen(true)}
          className="flex-1"
        />
      </div>
      <div className={cn("grid flex-1 gap-3", views.length >= 2 ? "grid-cols-2" : "grid-cols-1")}>
        {views.map((v, i) => (
          <div key={v.id} className="relative flex flex-col gap-2 rounded-xl border bg-card/50 overflow-hidden">
            <div className="flex items-center justify-between border-b border-border/60 px-3 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex h-2 w-2 rounded-full bg-primary animate-pulse-glow" />
                <span className="truncate text-sm font-medium">{v.title}</span>
                <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                  {v.data.nodes.length}n · {v.data.edges.length}e
                </span>
              </div>
              {views.length > 1 && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => removeView(v.id)}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
            <div className="relative flex-1 min-h-[480px]">
              <GraphCanvas
                data={v.data}
                level={level}
                search={search}
                onSelect={selectNode}
                diff={
                  diff
                    ? i === 0
                      ? diff.forA
                      : diff.forB
                    : undefined
                }
              />
            </div>
          </div>
        ))}
      </div>
      <NodeDetailsPanel className="fixed top-24 right-6 z-30" />

      <Dialog open={embedOpen} onOpenChange={setEmbedOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Embed this graph</DialogTitle>
            <DialogDescription>
              Drop the iframe below into your site or notebook. The graph keeps full
              interactivity (zoom, pan, search, granularity slider).
            </DialogDescription>
          </DialogHeader>
          <EmbedSnippet />
        </DialogContent>
      </Dialog>

      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share link</DialogTitle>
            <DialogDescription>
              Anyone with this URL can view this exact graph for the next 7 days.
            </DialogDescription>
          </DialogHeader>
          {shareUrl && (
            <div className="font-mono text-xs rounded-md border bg-muted p-3 break-all select-all">
              {shareUrl}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EmbedSnippet() {
  const [copied, setCopied] = useState(false);
  const [shareId, setShareId] = useState<string | null>(null);
  const v = useGraphStore((s) => s.views[0]);

  const create = async () => {
    if (!v) return;
    const res = await fetch("/api/share", {
      method: "POST",
      body: JSON.stringify(v.data),
      headers: { "content-type": "application/json" },
    });
    const j = (await res.json()) as { ok: boolean; id?: string };
    if (j.ok && j.id) setShareId(j.id);
  };

  const url = shareId
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/embed/${shareId}`
    : "";
  const snippet = url
    ? `<iframe src="${url}" width="100%" height="600" frameborder="0" style="border-radius:12px;border:1px solid #2a2a2a"></iframe>`
    : "";

  return (
    <div className="flex flex-col gap-3">
      {!shareId ? (
        <Button onClick={create} variant="gradient" size="lg">
          Generate embed link
        </Button>
      ) : (
        <>
          <pre className="select-all rounded-md border bg-muted p-3 text-[11px] font-mono leading-relaxed whitespace-pre-wrap break-all">
            {snippet}
          </pre>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(snippet);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied!" : "Copy snippet"}
          </Button>
        </>
      )}
    </div>
  );
}
