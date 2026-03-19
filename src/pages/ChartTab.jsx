import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useDashboard } from '../context/DashboardContext';
import { useAuth } from '../context/AuthContext';
import './TabPages.css';

export default function ChartTab() {
  const { isOwner } = useAuth();
  const { summary, loading } = useDashboard();

  if (!isOwner) {
    return (
      <div className="tab-page">
        <h1 className="tab-title">График дохода</h1>
        <p className="tab-desc">Эта вкладка доступна только владельцу клуба.</p>
      </div>
    );
  }

  if (loading && !summary.length) {
    return <div className="tab-loading">Загрузка...</div>;
  }

  const data = summary.map((s) => ({ ...s, total: Number(s.total) }));

  return (
    <div className="tab-page">
      <h1 className="tab-title">График дохода</h1>
      <div className="card chart-card">
        <ResponsiveContainer width="100%" height={360}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="date" stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)' }} />
            <YAxis stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)' }} />
            <Tooltip
              contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
              labelStyle={{ color: 'var(--text)' }}
              formatter={(v) => [`${Number(v).toLocaleString('ru-RU')} ₽`, 'Доход']}
            />
            <Line type="monotone" dataKey="total" stroke="var(--accent)" strokeWidth={2} dot={{ fill: 'var(--accent)' }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
