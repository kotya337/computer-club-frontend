import React, { useMemo, useState, useEffect } from 'react';
import { useDashboard } from '../context/DashboardContext';
import { fetchComputers, fetchEvents, fetchRevenue, fetchSessionStats } from '../api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { BarChart, Bar } from 'recharts';
import Breadcrumb from '../components/Breadcrumb';
import { formatLocalTime } from '../utils/datetime';
import './DashboardPage.css';

function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function DashboardPage() {
  const { revenue, summary, loading, setError } = useDashboard();
  const [computers, setComputers] = useState([]);
  const [events, setEvents] = useState([]);
  const [avgCheckLive, setAvgCheckLive] = useState(0);

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const todayRows = revenue.filter((r) => r.date === today);
  const yesterdayRows = revenue.filter((r) => r.date === yesterday);
  const revenueToday = todayRows.reduce((s, r) => s + r.amount, 0);
  const revenueYesterday = yesterdayRows.reduce((s, r) => s + r.amount, 0);
  const sessionsToday = todayRows.length;
  const sessionsYesterday = yesterdayRows.length;
  useEffect(() => {
    const loadComputers = () => fetchComputers().then(setComputers).catch(() => setComputers([]));
    loadComputers();
    const t = setInterval(loadComputers, 5000);
    return () => clearInterval(t);
  }, []);
  const busy = computers.filter((c) => c.status === 'busy').length;
  const totalPc = computers.length || 10;
  const occupancy = totalPc ? Math.round((busy / totalPc) * 100) : 0;
  const avgCheck = sessionsToday > 0 ? Math.round(revenueToday / sessionsToday) : 0;
  const avgCheckYesterday = sessionsYesterday > 0 ? Math.round(revenueYesterday / sessionsYesterday) : 0;

  function pctDelta(current, previous) {
    if (!previous) return null;
    return Math.round(((current - previous) / previous) * 100);
  }

  const revDelta = pctDelta(revenueToday, revenueYesterday);
  const sessionsDelta = pctDelta(sessionsToday, sessionsYesterday);
  const avgDelta = pctDelta(avgCheck, avgCheckYesterday);

  function deltaView(delta) {
    if (delta == null) return { text: '—', cls: '' };
    if (delta === 0) return { text: '0% от вчера', cls: '' };
    return { text: `${delta > 0 ? '+' : ''}${delta}% от вчера`, cls: delta > 0 ? 'positive' : 'negative' };
  }

  const revDeltaView = deltaView(revDelta);
  const sessionsDeltaView = deltaView(sessionsDelta);
  const avgDeltaView = deltaView(avgDelta);

  useEffect(() => {
    const loadEvents = () => {
      fetchEvents(20)
        .then(setEvents)
        .catch((e) => {
          console.error(e);
          setEvents([]);
          setError?.(e.message);
        });
    };
    loadEvents();
    const t = setInterval(loadEvents, 5000);
    return () => clearInterval(t);
  }, [setError]);

  const weekData = (summary.slice(-7) || []).map((s) => ({ ...s, total: Number(s.total), date: s.date?.slice(5) || s.date }));

  useEffect(() => {
    const loadAvgCheckLive = async () => {
      try {
        const [dayRevenueRows, sessionStats] = await Promise.all([
          fetchRevenue({ from: today, to: today }),
          fetchSessionStats(24),
        ]);
        const total = (dayRevenueRows || []).reduce((s, r) => s + (Number(r.amount) || 0), 0);
        const sessions = Number(sessionStats?.total) || 0;
        setAvgCheckLive(sessions > 0 ? Math.round(total / sessions) : 0);
      } catch (e) {
        setAvgCheckLive(avgCheck);
        setError?.(e.message);
      }
    };

    loadAvgCheckLive();
    const t = setInterval(loadAvgCheckLive, 60000);
    return () => clearInterval(t);
  }, [today, avgCheck, setError]);

  // Реальные "тарифы" на Dashboard = зоны (новые зоны появятся автоматически)
  const zoneStats = useMemo(() => {
    const from = addDays(today, -6); // последние 7 дней включая сегодня
    const rows = revenue.filter((r) => r.date >= from && r.date <= today);
    const map = new Map();
    for (const r of rows) {
      const zone = (r.zone && String(r.zone).trim()) ? String(r.zone).trim() : 'Без зоны';
      const prev = map.get(zone) || { zone, sessions: 0, total: 0 };
      prev.sessions += 1;
      prev.total += Number(r.amount) || 0;
      map.set(zone, prev);
    }
    const items = Array.from(map.values()).sort((a, b) => (b.sessions - a.sessions) || (b.total - a.total));
    const totalSessions = items.reduce((s, x) => s + x.sessions, 0);
    const topZone = items[0]?.zone || null;
    const topZoneShare = totalSessions && items[0] ? Math.round((items[0].sessions / totalSessions) * 100) : 0;
    return { items, totalSessions, topZone, topZoneShare };
  }, [revenue, today]);

  const tariffData = zoneStats.items.slice(0, 6).map((z) => ({ name: z.zone, value: z.sessions }));

  if (loading && !revenue.length) {
    return (
      <div className="nexus-content">
        <Breadcrumb />
        <div className="tab-loading">Загрузка...</div>
      </div>
    );
  }

  return (
    <div className="nexus-content">
      <Breadcrumb />
      <div className="dashboard-metrics">
        <div className="metric-card">
          <span className="metric-icon">₽</span>
          <div className="metric-label">Выручка сегодня</div>
          <div className="metric-value">{revenueToday.toLocaleString('ru-RU')} ₽</div>
          <div className={`metric-sub ${revDeltaView.cls}`}>{revDeltaView.text}</div>
        </div>
        <div className="metric-card">
          <span className="metric-icon">🕐</span>
          <div className="metric-label">Сессии сегодня</div>
          <div className="metric-value">{sessionsToday}</div>
          <div className={`metric-sub ${sessionsDeltaView.cls}`}>{sessionsDeltaView.text}</div>
        </div>
        <div className="metric-card">
          <span className="metric-icon">🖥️</span>
          <div className="metric-label">Загруженность</div>
          <div className="metric-value">{occupancy}%</div>
          <div className="metric-sub">{busy} из {totalPc} ПК заняты</div>
        </div>
        <div className="metric-card">
          <span className="metric-icon">👤</span>
          <div className="metric-label">Средний чек</div>
          <div className="metric-value">{avgCheckLive} ₽</div>
          <div className={`metric-sub ${avgDeltaView.cls}`}>{avgDeltaView.text}</div>
        </div>
      </div>
      <div className="dashboard-charts">
        <div className="nexus-card chart-card">
          <h3>Выручка за неделю</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={weekData.length ? weekData : [{ date: today.slice(5), total: 0 }]}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <YAxis stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)' }} />
              <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)' }} formatter={(v) => [`${Number(v).toLocaleString('ru-RU')} ₽`, '']} />
              <Line type="monotone" dataKey="total" stroke="var(--accent)" strokeWidth={2} dot={{ fill: 'var(--accent)' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="nexus-card chart-card">
          <h3>
            Топ тарифов
            {zoneStats.topZone && (
              <span style={{ marginLeft: 10, color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 400 }}>
                Чаще всего: {zoneStats.topZone} ({zoneStats.topZoneShare}%)
              </span>
            )}
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={tariffData.length ? tariffData : [{ name: '—', value: 0 }]} layout="vertical" margin={{ left: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis type="number" stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)' }} />
              <YAxis type="category" dataKey="name" stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} width={60} />
              <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)' }} />
              <Bar dataKey="value" fill="var(--accent)" name="Сессий" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="nexus-card events-card">
        <h3>Последние события</h3>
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
                  {formatLocalTime(e.created_at)}
                </span>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
