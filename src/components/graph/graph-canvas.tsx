"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type OnNodesChange,
  type OnEdgesChange,
  useNodesState,
  useEdgesState,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { CustomNode } from "./custom-node";
import { layoutGraph } from "@/lib/graph/layout";
import type { GFEdge, GFNode, GraphForgeData } from "@/lib/graph/types";
import { useGraphStore } from "@/lib/store/graph-store";
import { styleForKind } from "./node-styles";

const nodeTypes = { custom: CustomNode };

interface CanvasProps {
  data: GraphForgeData;
  level: number;
  search: string;
  onSelect?: (id: string | null) => void;
  diff?: { added: Set<string>; removed: Set<string>; changed: Set<string> };
}

function GraphCanvasInner({ data, level, search, onSelect, diff }: CanvasProps) {
  const { fitView } = useReactFlow();
  const filtered = useMemo(() => filterByLevel(data, level), [data, level]);
  const positioned = useMemo(
    () => layoutGraph(filtered.nodes, filtered.edges, { direction: "TB" }),
    [filtered.nodes, filtered.edges]
  );
  const lower = search.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!lower) return null;
    const set = new Set<string>();
    for (const n of positioned) {
      if (
        n.label.toLowerCase().includes(lower) ||
        n.id.toLowerCase().includes(lower)
      ) {
        set.add(n.id);
      }
    }
    return set;
  }, [lower, positioned]);

  const initialNodes = useMemo<Node[]>(() => {
    return positioned.map((n) => {
      const highlighted = matches ? matches.has(n.id) : false;
      const dimmed = matches !== null && !highlighted;
      const diffMark = diff?.added.has(n.id)
        ? "added"
        : diff?.removed.has(n.id)
        ? "removed"
        : diff?.changed.has(n.id)
        ? "changed"
        : undefined;
      return {
        id: n.id,
        type: "custom",
        position: n.position ?? { x: 0, y: 0 },
        data: {
          label: n.label,
          kind: n.kind,
          badges: n.badges,
          description: n.description,
          meta: n.meta,
          level: n.level,
          highlighted,
          dimmed,
          diff: diffMark,
        },
      };
    });
  }, [positioned, matches, diff]);

  const initialEdges = useMemo<Edge[]>(() => {
    return filtered.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: e.kind === "residual" ? "smoothstep" : "default",
      animated: !!e.animated,
      label: e.label,
      style: edgeStyle(e),
      labelStyle: { fill: "var(--foreground)", fontSize: 10 },
      labelBgStyle: { fill: "hsl(var(--background))", opacity: 0.8 },
    }));
  }, [filtered.edges]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Sync when source data changes
  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
    requestAnimationFrame(() => fitView({ duration: 400, padding: 0.2 }));
  }, [initialNodes, initialEdges, setNodes, setEdges, fitView]);

  const lastFitRef = useRef<number>(0);
  useEffect(() => {
    const now = Date.now();
    if (now - lastFitRef.current < 200) return;
    lastFitRef.current = now;
    const t = setTimeout(() => fitView({ duration: 400, padding: 0.2 }), 50);
    return () => clearTimeout(t);
  }, [level, fitView]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange as OnNodesChange}
      onEdgesChange={onEdgesChange as OnEdgesChange}
      nodeTypes={nodeTypes}
      onNodeClick={(_, n) => onSelect?.(n.id)}
      onPaneClick={() => onSelect?.(null)}
      fitView
      fitViewOptions={{ padding: 0.2 }}
      minZoom={0.05}
      maxZoom={4}
      proOptions={{ hideAttribution: true }}
      defaultEdgeOptions={{ style: { strokeWidth: 1.5 } }}
    >
      <Background
        variant={BackgroundVariant.Dots}
        gap={24}
        size={1.4}
        className="!bg-background"
      />
      <Controls
        position="bottom-right"
        showInteractive={false}
      />
      <MiniMap
        position="bottom-left"
        nodeColor={(n) => {
          const k = (n.data as { kind?: string })?.kind ?? "default";
          const ring = styleForKind(k as never).ring;
          // crude mapping ring → solid color
          if (ring.includes("violet")) return "#8b5cf6";
          if (ring.includes("cyan")) return "#06b6d4";
          if (ring.includes("emerald")) return "#10b981";
          if (ring.includes("rose")) return "#f43f5e";
          if (ring.includes("amber")) return "#f59e0b";
          if (ring.includes("orange")) return "#f97316";
          if (ring.includes("indigo")) return "#6366f1";
          if (ring.includes("fuchsia")) return "#d946ef";
          if (ring.includes("sky")) return "#0ea5e9";
          if (ring.includes("teal")) return "#14b8a6";
          return "#a1a1aa";
        }}
        nodeStrokeWidth={2}
        zoomable
        pannable
        maskColor="hsl(var(--background) / 0.6)"
      />
    </ReactFlow>
  );
}

export function GraphCanvas(props: CanvasProps) {
  return (
    <ReactFlowProvider>
      <GraphCanvasInner {...props} />
    </ReactFlowProvider>
  );
}

function filterByLevel(data: GraphForgeData, level: number): { nodes: GFNode[]; edges: GFEdge[] } {
  const visibleNodeIds = new Set<string>();
  const nodes = data.nodes.filter((n) => {
    if (n.level <= level) {
      visibleNodeIds.add(n.id);
      return true;
    }
    return false;
  });
  // Re-parent: if a node's parent isn't visible at this level, drop the parent reference
  const finalNodes = nodes.map((n) => (n.parent && visibleNodeIds.has(n.parent) ? n : { ...n, parent: undefined }));
  const edges = data.edges.filter(
    (e) => e.level <= level && visibleNodeIds.has(e.source) && visibleNodeIds.has(e.target)
  );
  return { nodes: finalNodes, edges };
}

function edgeStyle(e: GFEdge): React.CSSProperties {
  switch (e.kind) {
    case "residual":
      return { stroke: "hsl(263 90% 70%)", strokeWidth: 1.8, strokeDasharray: "4 3" };
    case "weight":
      return { stroke: "hsl(190 95% 60%)", strokeWidth: 1.6 };
    case "control":
      return { stroke: "hsl(45 90% 60%)", strokeWidth: 1.6, strokeDasharray: "2 2" };
    case "dependency":
      return { stroke: "hsl(160 80% 55%)", strokeWidth: 1.6 };
    default:
      return { strokeWidth: 1.5 };
  }
}

