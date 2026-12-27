import { create } from "zustand";
import { machines } from "./machines";

type Rack = {
  selected: string | null;
  /** How many machines are up, counted from the bottom of the rack. */
  up: number;
  mains: boolean;
  /** Seconds the last recovery took. */
  recovery: number | null;
  select: (id: string | null) => void;
  pullPlug: () => void;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const useRack = create<Rack>((set, get) => ({
  selected: null,
  up: machines.length,
  mains: true,
  recovery: null,
  select: (id) => set({ selected: id === get().selected ? null : id }),
  pullPlug: async () => {
    if (get().up < machines.length || !get().mains) return;
    const start = performance.now();
    set({ up: 0, mains: false, recovery: null, selected: null });
    await wait(1600);
    for (let up = 1; up <= machines.length; up++) {
      set({ up });
      await wait(320);
    }
    set({ mains: true, recovery: (performance.now() - start) / 1000 });
  },
}));

export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
