import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, X } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { notificationApi } from '../api/client';
import { initials } from '../utils/format';

const AppShell = ({ navItems, notificationsPath, portalLabel, portalSubtitle }) => {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const loadUnread = useCallback(async (activeRef) => {
    try {
      const { data } = await notificationApi.list({ limit: 1 });
      if (!activeRef || activeRef.current) setUnreadCount(data.data.unreadCount || 0);
    } catch {
      // Badge is non-critical; ignore failures.
    }
  }, []);

  useEffect(() => {
    const activeRef = { current: true };
    loadUnread(activeRef);
    return () => {
      activeRef.current = false;
    };
  }, [location.pathname, loadUnread]);

  useEffect(() => {
    const handleRefresh = () => loadUnread();
    window.addEventListener('aquawatch:notifications-changed', handleRefresh);
    return () => {
      window.removeEventListener('aquawatch:notifications-changed', handleRefresh);
    };
  }, [loadUnread]);

  const activeItem = [...navItems]
    .sort((a, b) => b.to.length - a.to.length)
    .find(
      (item) =>
        location.pathname === item.to ||
        location.pathname.startsWith(`${item.to}/`)
    );

  const handleLogout = async () => {
    await logout();
    toast.success('You have been logged out.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
        <div className="sidebar-header">
          <Logo to={user?.role === 'admin' ? '/admin' : '/app'} />
        </div>

        <nav className="sidebar-nav" aria-label={`${portalLabel} navigation`}>
          <span className="nav-section-label">{portalLabel}</span>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `nav-link${isActive ? ' active' : ''}`
                }
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.to === notificationsPath && unreadCount > 0 ? (
                  <span className="nav-count">{unreadCount}</span>
                ) : null}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="avatar">{initials(user?.name)}</div>
            <div className="sidebar-user-meta">
              <strong>{user?.name}</strong>
              <span>{user?.role}</span>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={handleLogout}
              title="Log out"
              aria-label="Log out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div
        className={`sidebar-overlay${sidebarOpen ? ' visible' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <div className="main-area">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn mobile-toggle"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label="Toggle navigation menu"
          >
            {sidebarOpen ? <X size={19} /> : <Menu size={19} />}
          </button>

          <div className="topbar-page">
            <strong>{activeItem ? activeItem.label : portalLabel}</strong>
            <span>{portalSubtitle}</span>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => navigate(notificationsPath)}
              aria-label="View notifications"
              title="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 ? (
                <span className="dot">{unreadCount > 9 ? '9+' : unreadCount}</span>
              ) : null}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleLogout}
            >
              <LogOut size={15} /> Log out
            </button>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppShell;
