import { ReactNode } from 'react';
import './SidebarLayout.css';

interface SidebarLayoutProps {
  sidebar: ReactNode;
  children: ReactNode;
}

export function SidebarLayout({ sidebar, children }: SidebarLayoutProps) {
  return (
    <div className="sidebar-layout">
      <div className="sidebar-layout-sidebar">{sidebar}</div>
      <div className="sidebar-layout-main">{children}</div>
    </div>
  );
}
