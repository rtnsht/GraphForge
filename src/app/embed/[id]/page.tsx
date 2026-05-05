import { notFound } from "next/navigation";
import { shareStore } from "@/lib/store";
import { SharedGraphView } from "@/components/graph/shared-graph-view";

export const dynamic = "force-dynamic";

export default async function EmbedPage({ params }: { params: Promise<{ id: string }> }) {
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
    <div className="h-screen w-screen bg-background overflow-hidden">
      <SharedGraphView data={data} className="h-full w-full p-2" />
    </div>
  );
}
