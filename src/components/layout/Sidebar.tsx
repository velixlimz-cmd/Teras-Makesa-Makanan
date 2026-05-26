import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingCart,
  Package,
  Users,
  BarChart3,
  Settings,
  ChevronLeft,
  Shield,
} from 'lucide-react';
import { useThemeStore } from '../../stores/themeStore';
import { useAuth } from '../../contexts/AuthContext';
import { cn } from '../../lib/utils';
import './Sidebar.css';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'kasir'] },
  { to: '/pos', icon: ShoppingCart, label: 'Kasir / POS', roles: ['admin', 'kasir'] },
  { to: '/menu', icon: UtensilsCrossed, label: 'Menu & Produk', roles: ['admin'] },
  { to: '/orders', icon: Package, label: 'Order Online', roles: ['admin', 'kasir'] },
  { to: '/customers', icon: Users, label: 'Pelanggan', roles: ['admin', 'kasir'] },
  { to: '/reports', icon: BarChart3, label: 'Laporan', roles: ['admin'] },
  { to: '/settings', icon: Settings, label: 'Pengaturan', roles: ['admin'] },
];

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useThemeStore();
  const { profile, isAdmin } = useAuth();

  const filteredNav = navItems.filter((item) =>
    item.roles.includes(profile?.role || 'kasir')
  );

  return (
    <motion.aside
      className={cn('sidebar glass', sidebarCollapsed && 'sidebar-collapsed')}
      animate={{ width: sidebarCollapsed ? 72 : 260 }}
      transition={{ duration: 0.25 }}
    >
      <div className="sidebar-brand">
        <div className="brand-icon">🍽️</div>
        {!sidebarCollapsed && (
          <div>
            <div className="brand-name">Kasir</div>
            <div className="brand-sub">Makanan Pro</div>
          </div>
        )}
      </div>

      <nav className="sidebar-nav">
        {filteredNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn('sidebar-link', isActive && 'sidebar-link-active')
            }
            title={item.label}
          >
            <item.icon size={20} />
            {!sidebarCollapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
        {isAdmin && !sidebarCollapsed && (
          <div className="sidebar-admin-badge">
            <Shield size={14} />
            <span>Admin</span>
          </div>
        )}
      </nav>

      <button type="button" className="sidebar-toggle" onClick={toggleSidebar}>
        <ChevronLeft
          size={18}
          style={{ transform: sidebarCollapsed ? 'rotate(180deg)' : undefined }}
        />
      </button>
    </motion.aside>
  );
}
