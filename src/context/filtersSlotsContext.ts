import { createContext, useContext } from 'react';

export type FilterSlotName = 'teamFields' | 'liveWeek' | 'seasonPhase';

export interface FiltersSlots {
  slots: Partial<Record<FilterSlotName, HTMLElement>>;
  setSlot: (name: FilterSlotName, slot: HTMLElement | null) => void;
}

export const FiltersSlotsContext = createContext<FiltersSlots | null>(null);

export function useFiltersSlotsContext(): FiltersSlots {
  const slots = useContext(FiltersSlotsContext);
  if (!slots) throw new Error('useFiltersSlotsContext must be used inside a FiltersSlotsProvider');
  return slots;
}
