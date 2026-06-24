import { create } from "zustand";

interface WorkspaceState {
  activeId: string | null;
  setActiveId: (id: string | null) => void;
}

/**
 * Global workspace store.
 *
 * Shares the currently selected workspace ID across all pages
 * (dashboard, detail, navbar) without prop-drilling.
 */
export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  activeId: null,
  setActiveId: (id) => set({ activeId: id }),
}));
