import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchClients } from '../api';
import { useAuth } from '../context/AuthContext';
import Breadcrumb from '../components/Breadcrumb';
import './GuestsPage.css';

export default function GuestsPage() {
  const { isOwner } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const qFromUrl = searchParams.get('q') || '';
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState(qFromUrl);

  useEffect(() => {
    setSearch((s) => (qFromUrl !== s ? qFromUrl : s));
  }, [qFromUrl]);

  useEffect(() => {
    setLoading(true);
    const load = () => {
      setLoading(true);
      fetchClients()
        .then(setGuests)
        .catch(() => setGuests([]))
        .finally(() => setLoading(false));
    };
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  const filtered = guests.filter((g) => {
    const matchSearch = !search || (g.nickname && g.nickname.toLowerCase().includes(search.toLowerCase())) || (g.phone && g.phone.includes(search));
    if (!matchSearch) return false;
    if (filter === 'all') return true;
    if (filter === 'lk') return (g.total_paid || 0) - (g.total_charged || 0) > 0;
    if (filter === 'black') return Number(g.blacklisted || 0) === 1;
    return false;
  });

  if (loading && !guests.length) {
    return (
      <div className="nexus-content">
        <Breadcrumb />
        <div className="tab-loading">Загрузка...</div>
      </div>
    );
  }

  return (
    <div className="nexus-content">
      <p className="nexus-breadcrumb">Работа с гостями &gt; Список гостей</p>
      <div className="page-head-row">
        <h1 className="nexus-page-title">Список гостей</h1>
        {isOwner && (
          <Link to="/clients/full" className="btn-add-guest">
            + Добавить гостя
          </Link>
        )}
      </div>
      <div className="guests-filters">
        <input
          type="text"
          className="guests-search"
          placeholder="Поиск по нику или телефону..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="guests-pills">
          <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>Все</button>
          <button type="button" className={filter === 'lk' ? 'active' : ''} onClick={() => setFilter('lk')}>С ЛК</button>
          <button type="button" className={filter === 'black' ? 'active' : ''} onClick={() => setFilter('black')}>Чёрный список</button>
        </div>
      </div>
      <div className="nexus-card table-card">
        <div className="table-wrap">
          <table className="guests-table">
            <thead>
              <tr>
                <th>Никнейм</th>
                <th>Телефон</th>
                <th>Баланс</th>
                <th>Потрачено</th>
                <th>Скидка</th>
                <th>Пакет (мин)</th>
                <th>Статус</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((g) => (
                <tr key={g.id}>
                  <td><strong>{g.nickname || g.name || '—'}</strong></td>
                  <td>{g.phone ? <a href={`tel:${g.phone}`}>{g.phone}</a> : '—'}</td>
                  <td>{Number((g.total_paid || 0) - (g.total_charged || 0)).toLocaleString('ru-RU')} ₽</td>
                  <td>{Number(g.total_charged || 0).toLocaleString('ru-RU')} ₽</td>
                  <td>{Number(g.discount_percent || 0)}%</td>
                  <td>{Number(g.package_minutes_left || 0)}</td>
                  <td>
                    {Number(g.blacklisted || 0) === 1 ? (
                      <span className="status-badge status-busy">Бан</span>
                    ) : (g.total_paid || 0) - (g.total_charged || 0) > 0 ? (
                      <span className="status-badge status-lk">ЛК</span>
                    ) : (
                      <span className="status-badge">—</span>
                    )}
                  </td>
                  <td>
                    <Link to="/clients/full" state={{ editClientId: g.id }} className="btn-open-guest">Открыть</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
