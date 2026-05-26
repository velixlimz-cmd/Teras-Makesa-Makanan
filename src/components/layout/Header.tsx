import { Bell, Moon, Sun, Menu, LogOut } from 'lucide-react';
import { useThemeStore } from '../../stores/themeStore';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useEffect, useState } from 'react';
import type { Notification } from '../../types/database';
import './Header.css';

interface HeaderProps {
  onMenuClick?: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const { darkMode, toggleDarkMode } = useThemeStore();
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotif, setShowNotif] = useState(false);

  useEffect(() => {
    loadNotifications();
    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        () => loadNotifications()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadNotifications = async () => {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('is_read', false)
      .order('created_at', { ascending: false })
      .limit(10);
    if (data) setNotifications(data as Notification[]);
  };

  const markRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    loadNotifications();
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const unread = notifications.length;

  return (
    <header className="header glass">
      <div className="header-left">
        <button type="button" className="header-menu-btn" onClick={onMenuClick}>
          <Menu size={22} />
        </button>
        <div>
          <div className="header-greeting">Selamat datang 👋</div>
          <div className="header-user">{profile?.full_name || 'User'}</div>
        </div>
      </div>

      <div className="header-actions">
        <button
          type="button"
          className="header-icon-btn"
          onClick={toggleDarkMode}
          aria-label="Toggle theme"
        >
          {darkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        <div className="notif-wrapper">
          <button
            type="button"
            className="header-icon-btn"
            onClick={() => setShowNotif(!showNotif)}
          >
            <Bell size={20} />
            {unread > 0 && <span className="notif-badge">{unread}</span>}
          </button>
          {showNotif && (
            <div className="notif-dropdown glass">
              <div className="notif-title">Notifikasi</div>
              {notifications.length === 0 ? (
                <p className="notif-empty">Tidak ada notifikasi baru</p>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    className="notif-item"
                    onClick={() => markRead(n.id)}
                  >
                    <strong>{n.title}</strong>
                    <span>{n.message}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <button type="button" className="header-icon-btn logout" onClick={handleLogout}>
          <LogOut size={20} />
        </button>
      </div>
    </header>
  );
}
