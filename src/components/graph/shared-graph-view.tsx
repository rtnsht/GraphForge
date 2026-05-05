"use client";

import { useEffect } from "react";
import { useGraphStore } from "@/lib/store/graph-store";
import { GraphWorkspace } from "./graph-workspace";
import { nanoid } from "nanoid";
import type { GraphForgeData } from "@/lib/graph/types";

export function SharedGraphView({
  data,
  className,
}: {
  data: GraphForgeData;
  className?: string;
}) {
  const setViews = useGraphStore((s) => s.setViews);
  useEffect(() => {
    setViews([{ id: nanoid(8), title: data.name, data, level: 1 }]);
    return () => setViews([]);
  }, [data, setViews]);
  return <GraphWorkspace className={className} />;
}
