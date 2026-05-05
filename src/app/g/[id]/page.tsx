import { notFound } from "next/navigation";
import { shareStore } from "@/lib/store";
import { SiteHeader } from "@/components/site-header";
import { SharedGraphView } from "@/components/graph/shared-graph-view";

export const dynamic = "force-dynamic";

export default async function SharedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = await shareStore().get(id);
  if (!entry) notFound();
  let data;
  try {
    data = JSON.parse(entry.payload);
  } catch {
    notFound();
  }
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 container py-6 flex flex-col gap-3">
        <div>
          <h1 className="text-xl font-semibold">{data.name ?? "Shared graph"}</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Shared graph · {data.nodes?.length ?? 0} nodes · {data.edges?.length ?? 0} edges
          </p>
        </div>
        <div className="flex-1 rounded-2xl border bg-card/30 p-3 min-h-[680px] flex">
          <SharedGraphView data={data} className="flex-1" />
        </div>
      </main>
    </div>
  );
}
