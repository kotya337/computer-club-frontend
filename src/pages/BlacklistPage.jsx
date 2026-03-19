import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { fetchClients, setClientBlacklisted } from '../api';
import './GuestsPage.css';

export default function BlacklistPage() {
  const { isOwner, isAdmin } = useAuth();
  const { setError } = useDashboard();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);

  function load() {
    setLoading(true);
    fetchClients()
      .then((rows) => setClients(rows.filter((c) => Number(c.blacklisted || 0) === 1)))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  function unban(c) {
    if (!(isOwner || isAdmin)) return;
    setActionId(c.id);
    setClientBlacklisted(c.id, false)
      .then(load)
      .catch((e) => setError(e.message))
      .finally(() => setActionId(null));
  }

  return (
    <div className="nexus-content">
      <p className="nexus-breadcrumb">Работа с гостями &gt; Чёрный список</p>
      <div className="page-head-row">
        <h1 className="nexus-page-title">Чёрный список</h1>
        <Link to="/clients" className="btn-add-guest">К списку гостей</Link>
      </div>

      <div className="nexus-card table-card">
        <div className="table-wrap">
          {loading && !clients.length ? (
            <div className="tab-loading">Загрузка...</div>
          ) : (
            <table className="guests-table">
              <thead>
                <tr>
                  <th>Гость</th>
                  <th>Телефон</th>
                  <th>Причина</th>
                  <th>Дата</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {clients.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--text-muted)', padding: 16 }}>
                      В чёрном списке никого нет.
                    </td>
                  </tr>
                ) : (
                  clients.map((c) => (
                    <tr key={c.id}>
                      <td><strong>{c.nickname || c.name}</strong></td>
                      <td>{c.phone ? <a href={`tel:${c.phone}`}>{c.phone}</a> : '—'}</td>
                      <td>{c.blacklist_reason || '—'}</td>
                      <td>{c.blacklisted_at ? String(c.blacklisted_at).slice(0, 16) : '—'}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-open-guest"
                          style={{ background: 'transparent', border: '1px solid var(--danger)', color: 'var(--danger)' }}
                          onClick={() => unban(c)}
                          disabled={actionId === c.id}
                        >
                          {actionId === c.id ? '…' : 'Разбан'}
                        </button>
                        <Link to="/clients/full" state={{ editClientId: c.id }} className="btn-open-guest" style={{ marginLeft: 8 }}>
                          Открыть
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

