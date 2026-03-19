import React, { useState, useEffect } from 'react';
import { fetchRevenueStats, fetchRevenueByHour } from '../api';
import { useAuth } from '../context/AuthContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './TabPages.css';

const REFRESH_MS = 10 * 60 * 1000; // 10 минут
const HOURS = 24;

export default function StatsTab() {
  const { isOwner } = useAuth();
  const [stats, setStats] = useState(null);
  const [byHour, setByHour] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load() {
    setError('');
    Promise.all([
      fetchRevenueStats(HOURS),
      fetchRevenueByHour(HOURS),
    ])
      .then(([s, h]) => {
        setStats(s);
        setByHour((h || []).map((r) => ({ ...r, total: Number(r.total) })));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);
  useEffect(() => {
    const t = setInterval(load, REFRESH_MS);
    return () => clearInterval(t);
  }, []);

  if (!isOwner) {
    return (
      <div className="tab-page">
        <h1 className="tab-title">Статистика доходов</h1>
        <p className="tab-desc">Доступно только владельцу.</p>
      </div>
    );
  }

  if (loading && !stats) {
    return <div className="tab-loading">Загрузка...</div>;
  }

  return (
    <div className="tab-page">
      <h1 className="tab-title">Статистика доходов</h1>
      {error && (
        <div className="tab-error" onClick={() => setError('')}>{error}</div>
      )}
      <p className="tab-desc">
        Общий доход и по зонам за последние {HOURS} ч. График — динамика по часам. Обновление каждые 10 мин.
      </p>
      <div className="stats-blocks">
        <div className="card stats-total">
          <div className="stats-total-label">Общий доход</div>
          <div className="stats-total-value">
            {Number(stats?.total || 0).toLocaleString('ru-RU')} ₽
          </div>
        </div>
        <div className="card stats-by-zone">
          <div className="stats-by-zone-label">Доход по зонам</div>
          <ul className="stats-zone-list">
            {(stats?.byZone || []).map((z) => (
              <li key={z.zone || 'без зоны'}>
                <span>{z.zone || 'Без зоны'}</span>
                <strong>{Number(z.total || 0).toLocaleString('ru-RU')} ₽</strong>
              </li>
            ))}
            {(!stats?.byZone || stats.byZone.length === 0) && (
              <li>Нет данных за период</li>
            )}
          </ul>
        </div>
      </div>
      <div className="card chart-card">
        <h3>Динамика заработка по часам</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={byHour}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="hour" stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
            <YAxis stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)' }} />
            <Tooltip
              contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
              formatter={(v) => [`${Number(v).toLocaleString('ru-RU')} ₽`, 'Доход']}
            />
            <Bar dataKey="total" fill="var(--accent)" name="Доход" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
