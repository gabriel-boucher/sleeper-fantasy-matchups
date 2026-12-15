import { useCallback } from 'react';
import { FilterSlotName, useFiltersSlotsContext } from '../../context/filtersSlotsContext';

interface FilterSlotProps {
  name: FilterSlotName;
  className: string;
}

export function FilterSlot({ name, className }: FilterSlotProps) {
  const { setSlot } = useFiltersSlotsContext();
  const registerSlot = useCallback((slot: HTMLElement | null) => setSlot(name, slot), [name, setSlot]);
  return <div className={className} ref={registerSlot} />;
}
