import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useThemeStore } from '../../stores/themeStore';
import { cn } from '../../lib/utils';
import './AppLayout.css';

export function AppLayout() {
  const { darkMode, sidebarCollapsed } = useThemeStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  return (
    <div className={cn('app-layout', sidebarCollapsed && 'sidebar-is-collapsed')}>
      <Sidebar />
      <div
        className={cn('sidebar-mobile-overlay', mobileOpen && 'open')}
        onClick={() => setMobileOpen(false)}
      />
      <main className="main-content">
        <Header onMenuClick={() => setMobileOpen(!mobileOpen)} />
        <div className="content-area">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
