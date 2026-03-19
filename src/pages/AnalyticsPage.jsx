import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchRevenueStats, fetchRevenueByHour, fetchClients, fetchSessionStats } from '../api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import Breadcrumb from '../components/Breadcrumb';
import './AnalyticsPage.css';

const COLORS = ['var(--accent)', '#2ea043', '#d29922'];

export default function AnalyticsPage() {
  const { isOwner } = useAuth();
  const [stats, setStats] = useState(null);
  const [byHour, setByHour] = useState([]);
  const [clients, setClients] = useState([]);
  const [sessionsDay, setSessionsDay] = useState(0);
  const [avgCheckDay, setAvgCheckDay] = useState(0);

  useEffect(() => {
    if (!isOwner) return;
    fetchRevenueStats(24 * 30).then(setStats).catch(() => setStats({ total: 0, byZone: [] }));
    fetchRevenueByHour(24 * 30).then(setByHour).catch(() => setByHour([]));
  }, [isOwner]);

  useEffect(() => {
    if (!isOwner) return;
    const loadTopGuests = () => fetchClients().then(setClients).catch(() => setClients([]));
    loadTopGuests();
    const t = setInterval(loadTopGuests, 5000);
    return () => clearInterval(t);
  }, [isOwner]);

  useEffect(() => {
    if (!isOwner) return;
    const loadDayMetrics = async () => {
      try {
        const [revenueDay, sessions] = await Promise.all([
          fetchRevenueStats(24),
          fetchSessionStats(24),
        ]);
        const sessionCount = Number(sessions?.total) || 0;
        const totalRevenue = Number(revenueDay?.total) || 0;
        setSessionsDay(sessionCount);
        setAvgCheckDay(sessionCount > 0 ? Math.round(totalRevenue / sessionCount) : 0);
      } catch {
        setSessionsDay(0);
        setAvgCheckDay(0);
      }
    };
    loadDayMetrics();
    const t = setInterval(loadDayMetrics, 60000);
    return () => clearInterval(t);
  }, [isOwner]);

  const topClients = [...clients]
    .sort((a, b) => (b.total_charged || 0) - (a.total_charged || 0))
    .slice(0, 5)
    .map((c, i) => ({ name: c.nickname || c.name, sum: c.total_charged || 0, num: i + 1 }));

  const monthData = (byHour || []).reduce((acc, r) => {
    const month = r.hour ? r.hour.slice(0, 7) : '';
    if (!month) return acc;
    const existing = acc.find((x) => x.month === month);
    if (existing) existing.total += Number(r.total);
    else acc.push({ month, total: Number(r.total) });
    return acc;
  }, []);
  const lastMonths = monthData.slice(-5);

  const occupancyData = stats?.byZone?.length
    ? stats.byZone.map((z, i) => ({ name: z.zone || 'Без зоны', value: Number(z.total) }))
    : [{ name: 'Занято', value: 70 }, { name: 'Свободно', value: 30 }];

  if (!isOwner) {
    return (
      <div className="nexus-content">
        <Breadcrumb />
        <p className="tab-desc">Доступно только владельцу.</p>
      </div>
    );
  }

  return (
    <div className="nexus-content">
      <p className="nexus-breadcrumb">Аналитика</p>
      <h1 className="nexus-page-title">Аналитика</h1>
      <div className="analytics-grid">
        <div className="nexus-card chart-card wide">
          <h3>Выручка за 5 месяцев</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={lastMonths.length ? lastMonths : [{ month: '-', total: 0 }]}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)' }} />
              <YAxis stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)' }} />
              <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)' }} formatter={(v) => [`${Number(v).toLocaleString('ru-RU')} ₽`, '']} />
              <Bar dataKey="total" fill="var(--accent)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="nexus-card chart-card">
          <h3>Загруженность клуба</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={occupancyData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label={({ name, value }) => `${name}: ${value}`}
              >
                {occupancyData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip formatter={(v) => Number(v).toLocaleString('ru-RU')} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="nexus-card top-guests">
          <h3>Топ гостей по расходам</h3>
          <ul>
            {topClients.map((c) => (
              <li key={c.num}>
                <span className="top-num">{c.num}</span>
                <span className="top-name">{c.name}</span>
                <span className="top-sum">{Number(c.sum).toLocaleString('ru-RU')} ₽</span>
              </li>
            ))}
            {!topClients.length && <li>Нет данных</li>}
          </ul>
        </div>
        <div className="nexus-card metric-small">
          <h3>Средний чек</h3>
          <div className="metric-big">{Number(avgCheckDay || 0).toLocaleString('ru-RU')} ₽</div>
          <div className="metric-sub">За последний день (обновляется каждую минуту)</div>
        </div>
        <div className="nexus-card metric-small">
          <h3>Количество сессий</h3>
          <div className="metric-big">{Number(sessionsDay || 0).toLocaleString('ru-RU')}</div>
          <div className="metric-sub">Реальные посещения за день</div>
        </div>
        <div className="nexus-card metric-small">
          <h3>Популярный тариф</h3>
          <div className="metric-big">Стандарт</div>
          <div className="metric-sub">145 сессий</div>
        </div>
      </div>
    </div>
  );
}
