import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { fetchEvents } from '../api';
import { formatLocalTime } from '../utils/datetime';
import './AppLayout.css';

const nav = [
  { to: '/', end: true, label: 'Dashboard', icon: '▦' },
  {
    group: 'Рабочее пространство',
    icon: '🖥️',
    items: [
      { to: '/computers', label: 'Список ПК', icon: '▢' },
    ],
  },
  {
    group: 'Работа с гостями',
    icon: '👥',
    items: [
      { to: '/clients', label: 'Список гостей', icon: '▢' },
      { to: '/discounts', label: 'Скидки', icon: '▢' },
      { to: '/packages', label: 'Пакеты', icon: '▢' },
      { to: '/blacklist', label: 'Чёрный список', icon: '▢' },
    ],
  },
  {
    group: 'Бронирование',
    icon: '📅',
    items: [
      { to: '/booking/calendar', label: 'Календарь', icon: '▢' },
      { to: '/booking/list', label: 'Список бронирований', icon: '▢' },
    ],
  },
  { to: '/analytics', end: true, label: 'Аналитика', icon: '▤' },
  { to: '/logs', end: true, label: 'Логи и контроль', icon: '▤' },
  { to: '/settings', end: true, label: 'Настройки', icon: '⚙' },
];

function SidebarNav() {
  const location = useLocation();
  const [openGroups, setOpenGroups] = useState({ 'Рабочее пространство': true, 'Работа с гостями': true, 'Бронирование': true });

  const toggle = (group) => {
    setOpenGroups((o) => ({ ...o, [group]: !o[group] }));
  };

  return (
    <nav className="sidebar-nav">
      {nav.map((item) => {
        if (item.to) {
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              <span className="sidebar-link-label">{item.label}</span>
            </NavLink>
          );
        }
        const open = openGroups[item.group] !== false;
        return (
          <div key={item.group} className="sidebar-group">
            <button
              type="button"
              className="sidebar-group-btn"
              onClick={() => toggle(item.group)}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              <span className="sidebar-link-label">{item.group}</span>
              <span className="sidebar-arrow">{open ? '▼' : '▶'}</span>
            </button>
            {open && (
              <div className="sidebar-sub">
                {item.items.map((sub) => (
                  <NavLink
                    key={sub.to}
                    to={sub.to}
                    className={({ isActive }) => `sidebar-link sub ${isActive ? 'active' : ''}`}
                  >
                    <span className="sidebar-link-icon">{sub.icon}</span>
                    <span className="sidebar-link-label">{sub.label}</span>
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { error, setError } = useDashboard();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const notifRef = useRef(null);

  const lastSeenId = Number(localStorage.getItem('lastSeenEventId') || 0);
  const unreadCount = useMemo(
    () => events.filter((e) => Number(e.id) > lastSeenId).length,
    [events, lastSeenId],
  );

  function markAllSeen() {
    const maxId = events.reduce((m, e) => Math.max(m, Number(e.id) || 0), 0);
    localStorage.setItem('lastSeenEventId', String(maxId));
    // форсим пересчёт unread через смену состояния
    setEvents((prev) => [...prev]);
  }

  useEffect(() => {
    const onDocClick = (e) => {
      if (!notifOpen) return;
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [notifOpen]);

  useEffect(() => {
    const load = () => {
      setEventsLoading(true);
      fetchEvents(50)
        .then(setEvents)
        .catch((e) => setError?.(e.message))
        .finally(() => setEventsLoading(false));
    };
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [setError]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchQuery.trim();
    const path = location.pathname;
    if (path.startsWith('/clients')) {
      navigate(q ? `/clients?q=${encodeURIComponent(q)}` : '/clients');
    } else if (path.startsWith('/computers')) {
      navigate(q ? `/computers?q=${encodeURIComponent(q)}` : '/computers');
    } else {
      navigate(q ? `/clients?q=${encodeURIComponent(q)}` : '/clients');
    }
  }

  return (
    <div className="nexus-layout">
      <header className="nexus-header">
        <div className="header-left">
          <h1 className="header-brand">NEXUS Admin</h1>
        </div>
        <div className="header-right">
          <form onSubmit={handleSearchSubmit} className="header-search-form">
            <input
              type="text"
              className="header-search"
              placeholder="Поиск..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </form>
          <div className="notif-wrap" ref={notifRef}>
            <button
              type="button"
              className="header-icon"
              aria-label="Уведомления"
              onClick={() => {
                setNotifOpen((v) => !v);
                // при открытии считаем, что пользователь увидел уведомления
                if (!notifOpen) markAllSeen();
              }}
            >
              🔔
              {unreadCount > 0 && <span className="notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
            </button>

            {notifOpen && (
              <div className="notif-pop">
                <div className="notif-head">
                  <strong>Уведомления</strong>
                  <button type="button" className="notif-link" onClick={() => { setNotifOpen(false); navigate('/logs'); }}>
                    Все логи
                  </button>
                </div>
                <div className="notif-body">
                  {eventsLoading && events.length === 0 ? (
                    <div className="notif-empty">Загрузка…</div>
                  ) : events.length === 0 ? (
                    <div className="notif-empty">Пока нет событий.</div>
                  ) : (
                    <ul className="notif-list">
                      {events.map((e) => (
                        <li key={e.id} className={`notif-item event-${e.type}`}>
                          <span className="notif-tag">{e.type}</span>
                          <span className="notif-text">{e.text}</span>
                          <span className="notif-time">{formatLocalTime(e.created_at)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
          <button type="button" className="header-exit" onClick={logout}>
            Выход
          </button>
        </div>
      </header>
      <aside className="nexus-sidebar">
        <SidebarNav />
      </aside>
      <main className="nexus-main">
        {error && (
          <div className="app-error" onClick={() => setError('')} role="button">
            {error}
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}
