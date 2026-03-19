import React, { useEffect, useState } from 'react';
import Breadcrumb from '../components/Breadcrumb';
import { fetchEvents } from '../api';
import { useDashboard } from '../context/DashboardContext';
import { formatLocalDateTime } from '../utils/datetime';
import './DashboardPage.css';

export default function LogsPage() {
  const { setError } = useDashboard();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchEvents(100)
      .then(setEvents)
      .catch((e) => {
        console.error(e);
        setEvents([]);
        setError?.(e.message);
      })
      .finally(() => setLoading(false));
  }, [setError]);

  return (
    <div className="nexus-content">
      <Breadcrumb />
      <div className="nexus-card events-card">
        <h3>Логи и контроль</h3>
        {loading && !events.length ? (
          <div className="tab-loading">Загрузка...</div>
        ) : (
          <ul className="events-list">
            {events.length === 0 ? (
              <li className="event-item">
                <span className="event-text" style={{ color: 'var(--text-muted)' }}>
                  Событий пока нет.
                </span>
              </li>
            ) : (
              events.map((e) => (
                <li key={e.id} className={`event-item event-${e.type}`}>
                  <span className="event-tag">{e.type}</span>
                  <span className="event-text">{e.text}</span>
                  <span className="event-time">
                    {formatLocalDateTime(e.created_at)}
                  </span>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
