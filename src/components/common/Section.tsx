import { ReactNode } from 'react';
import './Section.css';

interface SectionProps {
  title: ReactNode;
  titleHint?: string;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Section({ title, titleHint, actions, className = '', children }: SectionProps) {
  return (
    <section className={`section ${className}`}>
      <div className="section-header">
        <h2 className="section-title" title={titleHint}>{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}
