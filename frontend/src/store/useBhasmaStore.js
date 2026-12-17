import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const useBhasmaStore = create(
  persist(
    (set) => ({
      mode: "markitdown",
      autoDownload: false,
      setMode: (mode) => set({ mode }),
      setAutoDownload: (autoDownload) => set({ autoDownload }),
    }),
    {
      name: "bhasma-preferences",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
