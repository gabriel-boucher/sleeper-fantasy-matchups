import { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { FilterSlotName, useFiltersSlotsContext } from '../../context/filtersSlotsContext';

interface FilterPortalProps {
  name: FilterSlotName;
  children: ReactNode;
}

export function FilterPortal({ name, children }: FilterPortalProps) {
  const slot = useFiltersSlotsContext().slots[name];
  return slot ? createPortal(children, slot) : null;
}
