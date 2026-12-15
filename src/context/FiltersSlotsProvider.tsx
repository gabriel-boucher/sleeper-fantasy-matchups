import { ReactNode, useCallback, useMemo, useState } from 'react';
import { FilterSlotName, FiltersSlots, FiltersSlotsContext } from './filtersSlotsContext';

interface FiltersSlotsProviderProps {
  children: ReactNode;
}

export function FiltersSlotsProvider({ children }: FiltersSlotsProviderProps) {
  const [slots, setSlots] = useState<FiltersSlots['slots']>({});
  const setSlot = useCallback((name: FilterSlotName, slot: HTMLElement | null) => {
    setSlots(current => (current[name] === (slot ?? undefined) ? current : { ...current, [name]: slot ?? undefined }));
  }, []);
  const value = useMemo(() => ({ slots, setSlot }), [slots, setSlot]);
  return <FiltersSlotsContext.Provider value={value}>{children}</FiltersSlotsContext.Provider>;
}
