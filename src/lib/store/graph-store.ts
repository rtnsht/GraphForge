"use client";

import { create } from "zustand";
import type { GraphForgeData } from "@/lib/graph/types";

export interface GraphView {
  id: string;
  title: string;
  data: GraphForgeData;
  level: number;
}

interface GraphState {
  views: GraphView[];
  level: number;          // synchronized detail level
  search: string;
  selectedId: string | null;
  diffMode: boolean;

  setViews: (views: GraphView[]) => void;
  addView: (view: GraphView) => void;
  removeView: (id: string) => void;
  clearViews: () => void;
  setLevel: (level: number) => void;
  setSearch: (s: string) => void;
  selectNode: (id: string | null) => void;
  toggleDiff: () => void;
}

export const useGraphStore = create<GraphState>((set) => ({
  views: [],
  level: 1,
  search: "",
  selectedId: null,
  diffMode: false,

  setViews: (views) => set({ views }),
  addView: (view) => set((s) => ({ views: [...s.views, view] })),
  removeView: (id) => set((s) => ({ views: s.views.filter((v) => v.id !== id) })),
  clearViews: () => set({ views: [], selectedId: null }),
  setLevel: (level) => set({ level }),
  setSearch: (search) => set({ search }),
  selectNode: (id) => set({ selectedId: id }),
  toggleDiff: () => set((s) => ({ diffMode: !s.diffMode })),
}));
