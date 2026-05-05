import { notFound } from "next/navigation";
import { fetchHFConfig, buildGraphFromConfig } from "@/lib/graph/parsers/huggingface";
import { SiteHeader } from "@/components/site-header";
import { SharedGraphView } from "@/components/graph/shared-graph-view";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 600;

const RESERVED = new Set(["g", "embed", "api", "docs", "_next", "favicon.ico"]);

export default async function HFShortcut({
  params,
}: {
  params: Promise<{ owner: string; repo: string }>;
}) {
  const { owner, repo } = await params;
  if (RESERVED.has(owner)) notFound();
  if (!/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(repo)) notFound();

  let data;
  try {
    const cfg = await fetchHFConfig(`${owner}/${repo}`);
    data = buildGraphFromConfig(cfg, `${owner}/${repo}`);
  } catch {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 container py-6 flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">
              {owner}/<span className="text-gradient">{repo}</span>
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Auto-rendered from <code className="font-mono">config.json</code> · {data.nodes.length} nodes · {data.edges.length} edges
            </p>
          </div>
          <Link
            href={`https://huggingface.co/${owner}/${repo}`}
            target="_blank"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            View on Hugging Face <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
        <div className="flex-1 rounded-2xl border bg-card/30 p-3 min-h-[680px] flex">
          <SharedGraphView data={data} className="flex-1" />
        </div>
      </main>
    </div>
  );
}
