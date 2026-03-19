import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  fetchRevenue,
  fetchRevenueSummary,
  addRevenue,
  deleteRevenue,
  fetchShifts,
  addShift,
  updateShift,
  deleteShift,
} from '../api';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import './Dashboard.css';

function getMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return {
    from: start.toISOString().slice(0, 10),
    to: now.toISOString().slice(0, 10),
  };
}

export default function Dashboard() {
  const { user, logout, isOwner } = useAuth();
  const [revenue, setRevenue] = useState([]);
  const [summary, setSummary] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revenueForm, setRevenueForm] = useState({ date: new Date().toISOString().slice(0, 10), amount: '', description: '' });
  const [shiftForm, setShiftForm] = useState({
    worker_name: '',
    date: new Date().toISOString().slice(0, 10),
    start_time: '09:00',
    end_time: '18:00',
    position: '',
  });
  const [editingShift, setEditingShift] = useState(null);

  const { from, to } = getMonthRange();

  function load() {
    setLoading(true);
    setError('');
    Promise.all([
      fetchRevenue({ from, to }),
      fetchRevenueSummary({ from, to }),
      fetchShifts({ from, to }),
    ])
      .then(([rev, sum, sh]) => {
        setRevenue(rev);
        setSummary(sum);
        setShifts(sh);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, [from, to]);

  const totalRevenue = revenue.reduce((s, r) => s + r.amount, 0);

  function handleAddRevenue(e) {
    e.preventDefault();
    if (!revenueForm.amount) return;
    addRevenue({
      date: revenueForm.date,
      amount: Number(revenueForm.amount),
      description: revenueForm.description || undefined,
    })
      .then(() => {
        setRevenueForm({ date: new Date().toISOString().slice(0, 10), amount: '', description: '' });
        load();
      })
      .catch((e) => setError(e.message));
  }

  function handleDeleteRevenue(id) {
    if (!confirm('Удалить запись?')) return;
    deleteRevenue(id).then(load).catch((e) => setError(e.message));
  }

  function handleSaveShift(e) {
    e.preventDefault();
    if (!shiftForm.worker_name) return;
    const promise = editingShift
      ? updateShift(editingShift.id, shiftForm)
      : addShift(shiftForm);
    promise
      .then(() => {
        setEditingShift(null);
        setShiftForm({ worker_name: '', date: new Date().toISOString().slice(0, 10), start_time: '09:00', end_time: '18:00', position: '' });
        load();
      })
      .catch((e) => setError(e.message));
  }

  function handleDeleteShift(id) {
    if (!confirm('Удалить смену?')) return;
    deleteShift(id).then(load).catch((e) => setError(e.message));
  }

  function startEditShift(shift) {
    setEditingShift(shift);
    setShiftForm({
      worker_name: shift.worker_name,
      date: shift.date,
      start_time: shift.start_time,
      end_time: shift.end_time,
      position: shift.position || '',
    });
  }

  if (loading && !revenue.length) {
    return (
      <div className="dashboard">
        <div className="dashboard-loading">Загрузка...</div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>Панель управления — Клуб</h1>
        <div className="header-right">
          <span className="user-badge">
            {user?.name || user?.login} ({user?.role === 'owner' ? 'Владелец' : 'Администратор'})
          </span>
          <button type="button" className="secondary" onClick={logout}>
            Выйти
          </button>
        </div>
      </header>

      {error && (
        <div className="dashboard-error" onClick={() => setError('')}>
          {error} (нажмите, чтобы закрыть)
        </div>
      )}

      <section className="dashboard-section card">
        <h2>Выручка</h2>
        <div className="revenue-total">
          Итого за период: <strong>{totalRevenue.toLocaleString('ru-RU')} ₽</strong>
        </div>
        {isOwner && (
          <form className="revenue-form" onSubmit={handleAddRevenue}>
            <input
              type="date"
              value={revenueForm.date}
              onChange={(e) => setRevenueForm((f) => ({ ...f, date: e.target.value }))}
            />
            <input
              type="number"
              placeholder="Сумма"
              value={revenueForm.amount}
              onChange={(e) => setRevenueForm((f) => ({ ...f, amount: e.target.value }))}
              min="0"
              step="0.01"
            />
            <input
              type="text"
              placeholder="Описание"
              value={revenueForm.description}
              onChange={(e) => setRevenueForm((f) => ({ ...f, description: e.target.value }))}
            />
            <button type="submit">Добавить</button>
          </form>
        )}
        <div className="chart-wrap">
          <h3>График дохода</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={summary.map((s) => ({ ...s, total: Number(s.total) }))}>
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
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Дата</th>
                <th>Сумма</th>
                <th>Описание</th>
                {isOwner && <th></th>}
              </tr>
            </thead>
            <tbody>
              {revenue.map((r) => (
                <tr key={r.id}>
                  <td>{r.date}</td>
                  <td>{Number(r.amount).toLocaleString('ru-RU')} ₽</td>
                  <td>{r.description || '—'}</td>
                  {isOwner && (
                    <td>
                      <button type="button" className="danger small" onClick={() => handleDeleteRevenue(r.id)}>
                        Удалить
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="dashboard-section card">
        <h2>Смены работников</h2>
        <form className="shift-form" onSubmit={handleSaveShift}>
          <input
            placeholder="Имя работника"
            value={shiftForm.worker_name}
            onChange={(e) => setShiftForm((f) => ({ ...f, worker_name: e.target.value }))}
            required
          />
          <input
            type="date"
            value={shiftForm.date}
            onChange={(e) => setShiftForm((f) => ({ ...f, date: e.target.value }))}
          />
          <input
            type="time"
            value={shiftForm.start_time}
            onChange={(e) => setShiftForm((f) => ({ ...f, start_time: e.target.value }))}
          />
          <input
            type="time"
            value={shiftForm.end_time}
            onChange={(e) => setShiftForm((f) => ({ ...f, end_time: e.target.value }))}
          />
          <input
            placeholder="Должность"
            value={shiftForm.position}
            onChange={(e) => setShiftForm((f) => ({ ...f, position: e.target.value }))}
          />
          <button type="submit">{editingShift ? 'Сохранить' : 'Добавить смену'}</button>
          {editingShift && (
            <button type="button" className="secondary" onClick={() => setEditingShift(null)}>
              Отмена
            </button>
          )}
        </form>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Сотрудник</th>
                <th>Дата</th>
                <th>Начало</th>
                <th>Конец</th>
                <th>Должность</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {shifts.map((s) => (
                <tr key={s.id}>
                  <td>{s.worker_name}</td>
                  <td>{s.date}</td>
                  <td>{s.start_time}</td>
                  <td>{s.end_time}</td>
                  <td>{s.position || '—'}</td>
                  <td>
                    <button type="button" className="secondary small" onClick={() => startEditShift(s)}>
                      Изменить
                    </button>
                    {isOwner && (
                      <button type="button" className="danger small" onClick={() => handleDeleteShift(s.id)}>
                        Удалить
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
