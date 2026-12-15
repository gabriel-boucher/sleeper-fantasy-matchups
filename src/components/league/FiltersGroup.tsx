import { ReactNode } from 'react';
import { SectionHeader } from '../common/SectionHeader';
import './FiltersGroup.css';

interface FiltersGroupProps {
  title: string;
  className?: string;
  children: ReactNode;
}

export function FiltersGroup({ title, className = '', children }: FiltersGroupProps) {
  return (
    <div className={`filters-group ${className}`}>
      <SectionHeader title={title} level="h3" />
      {children}
    </div>
  );
}
