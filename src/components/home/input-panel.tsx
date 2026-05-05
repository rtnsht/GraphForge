"use client";

import { useCallback, useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useGraphStore } from "@/lib/store/graph-store";
import { nanoid } from "nanoid";
import {
  ArrowRight,
  Loader2,
  Sparkles,
  Upload,
  ClipboardPaste,
  Github,
  Brain,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const MAX_FILE = 5 * 1024 * 1024;

export function InputPanel({ className }: { className?: string }) {
  const addView = useGraphStore((s) => s.addView);
  const clearViews = useGraphStore((s) => s.clearViews);

  const [hf, setHf] = useState("");
  const [paste, setPaste] = useState("");
  const [parserId, setParserId] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const submit = useCallback(
    async (input: string, opts?: { parserId?: string; replace?: boolean; title?: string }) => {
      if (!input.trim()) {
        toast.error("Please provide some input");
        return;
      }
      setBusy(true);
      try {
        const res = await fetch("/api/parse", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ input, parserId: opts?.parserId || undefined }),
        });
        const json = (await res.json()) as {
          ok: boolean;
          data?: import("@/lib/graph/types").GraphForgeData;
          error?: string;
        };
        if (!json.ok || !json.data) throw new Error(json.error ?? "Parse failed");
        if (opts?.replace) clearViews();
        addView({
          id: nanoid(8),
          title: opts?.title ?? json.data.name,
          data: json.data,
          level: 1,
        });
        toast.success(`Loaded ${json.data.name}`);
      } catch (e) {
        toast.error((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [addView, clearViews]
  );

  const onFile = async (file: File) => {
    if (file.size > MAX_FILE) {
      toast.error("File too large (5MB max)");
      return;
    }
    const text = await file.text();
    submit(text, { replace: true, title: file.name });
  };

  return (
    <div
      className={cn(
        "glass relative w-full rounded-2xl border p-1.5 shadow-2xl",
        className
      )}
    >
      <Tabs defaultValue="paste" className="w-full">
        <TabsList className="w-full justify-start rounded-xl bg-transparent p-1">
          <TabsTrigger value="paste" className="gap-1.5">
            <ClipboardPaste className="h-3.5 w-3.5" /> Paste
          </TabsTrigger>
          <TabsTrigger value="upload" className="gap-1.5">
            <Upload className="h-3.5 w-3.5" /> Upload
          </TabsTrigger>
          <TabsTrigger value="github" className="gap-1.5">
            <Github className="h-3.5 w-3.5" /> GitHub
          </TabsTrigger>
          <TabsTrigger value="hf" className="gap-1.5">
            <Brain className="h-3.5 w-3.5" /> Hugging Face
          </TabsTrigger>
        </TabsList>

        <TabsContent value="hf" className="px-3 pb-3 pt-1 mt-2">
          <div className="flex flex-col gap-3">
            <p className="text-xs text-muted-foreground">
              Paste a Hugging Face model URL or repo id. We fetch the public{" "}
              <code className="rounded bg-muted px-1 font-mono">config.json</code>{" "}
              only — no weights, no remote code execution.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={hf}
                onChange={(e) => setHf(e.target.value)}
                placeholder="meta-llama/Llama-3.2-1B  or  https://huggingface.co/Qwen/Qwen2.5-0.5B"
                className="font-mono text-xs h-11"
                onKeyDown={(e) => {
                  if (e.key === "Enter") submit(hf, { parserId: "huggingface", replace: true });
                }}
              />
              <Button
                variant="gradient"
                size="lg"
                disabled={busy}
                onClick={() => submit(hf, { parserId: "huggingface", replace: true })}
                className="shrink-0"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Visualize
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                "meta-llama/Llama-3.2-1B",
                "Qwen/Qwen2.5-0.5B",
                "google/gemma-2-2b",
                "openai/clip-vit-base-patch32",
              ].map((q) => (
                <button
                  key={q}
                  onClick={() => {
                    setHf(q);
                    submit(q, { parserId: "huggingface", replace: true });
                  }}
                  className="rounded-md border border-border/60 bg-muted/50 px-2 py-1 text-[10px] font-mono text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="paste" className="px-3 pb-3 pt-1 mt-2">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                Paste JSON, Mermaid, DOT, GraphML, or Cytoscape. Auto-detected.
              </p>
              <select
                value={parserId}
                onChange={(e) => setParserId(e.target.value)}
                className="rounded-md border border-input bg-background/60 px-2 py-1 text-[11px]"
              >
                <option value="">Auto-detect</option>
                <option value="json">JSON Graph</option>
                <option value="mermaid">Mermaid</option>
                <option value="dot">DOT</option>
                <option value="cytoscape">Cytoscape</option>
                <option value="graphml">GraphML</option>
                <option value="code">Code (py/req/pkg)</option>
              </select>
            </div>
            <Textarea
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              placeholder={`flowchart TD\n  A[User] --> B[API]\n  B --> C[(DB)]`}
              className="min-h-[160px] text-xs"
            />
            <div className="flex justify-end">
              <Button
                variant="gradient"
                onClick={() => submit(paste, { parserId, replace: true })}
                disabled={busy}
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                Parse & Render
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="upload" className="px-3 pb-3 pt-1 mt-2">
          <div className="flex flex-col gap-3">
            <p className="text-xs text-muted-foreground">
              Drop a file: <code className="rounded bg-muted px-1 font-mono">.json</code>,{" "}
              <code className="rounded bg-muted px-1 font-mono">.graphml</code>,{" "}
              <code className="rounded bg-muted px-1 font-mono">.dot</code>,{" "}
              <code className="rounded bg-muted px-1 font-mono">.mmd</code>,{" "}
              <code className="rounded bg-muted px-1 font-mono">.py</code>,{" "}
              <code className="rounded bg-muted px-1 font-mono">requirements.txt</code>,{" "}
              <code className="rounded bg-muted px-1 font-mono">package.json</code> — 5 MB max.
            </p>
            <Dropzone
              onFile={onFile}
              onPick={() => fileRef.current?.click()}
            />
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              accept=".json,.graphml,.gml,.xml,.dot,.gv,.mmd,.txt,.py"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onFile(f);
              }}
            />
          </div>
        </TabsContent>

        <TabsContent value="github" className="px-3 pb-3 pt-1 mt-2">
          <GithubInput
            onSubmit={(content, title) =>
              submit(content, { replace: true, title })
            }
            disabled={busy}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Dropzone({ onFile, onPick }: { onFile: (f: File) => void; onPick: () => void }) {
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
      onClick={onPick}
      className={cn(
        "flex h-32 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed cursor-pointer transition-colors",
        over
          ? "border-primary bg-primary/10 text-primary"
          : "border-border/70 text-muted-foreground hover:border-primary/50 hover:text-foreground"
      )}
    >
      <Upload className="h-6 w-6" />
      <span className="text-xs">
        Drop a file here, or click to browse
      </span>
    </div>
  );
}

function GithubInput({
  onSubmit,
  disabled,
}: {
  onSubmit: (content: string, title?: string) => void;
  disabled?: boolean;
}) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const fetchIt = async () => {
    if (!url.trim()) {
      toast.error("Enter a GitHub URL");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/github", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const j = (await res.json()) as {
        ok: boolean;
        content?: string;
        title?: string;
        error?: string;
      };
      if (!j.ok || !j.content) throw new Error(j.error ?? "Failed to fetch");
      onSubmit(j.content, j.title);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">
        Paste a GitHub URL to a file (e.g. a <code className="rounded bg-muted px-1 font-mono">requirements.txt</code>,{" "}
        <code className="rounded bg-muted px-1 font-mono">package.json</code>, Python file or Mermaid diagram).
      </p>
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://github.com/owner/repo/blob/main/package.json"
          className="font-mono text-xs h-11"
        />
        <Button onClick={fetchIt} disabled={busy || disabled} variant="gradient" size="lg">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Github className="h-4 w-4" />}
          Fetch
        </Button>
      </div>
    </div>
  );
}
