import { ReactNode } from 'react';
import './Panel.css';

interface PanelProps {
  label: string;
  children: ReactNode;
}

export function Panel({ label, children }: PanelProps) {
  return <section className="panel panel-stack" aria-label={label}>{children}</section>;
}
