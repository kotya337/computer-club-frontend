import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { addRevenue, deleteRevenue } from '../api';
import './TabPages.css';

export default function RevenueTab() {
  const { isOwner } = useAuth();
  const { revenue, loading, totalRevenue, load, setError } = useDashboard();
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    amount: '',
    description: '',
  });

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.amount) return;
    addRevenue({
      date: form.date,
      amount: Number(form.amount),
      description: form.description || undefined,
    })
      .then(() => {
        setForm({ date: new Date().toISOString().slice(0, 10), amount: '', description: '' });
        load();
      })
      .catch((e) => setError(e.message));
  }

  function handleDelete(id) {
    if (!confirm('Удалить запись?')) return;
    deleteRevenue(id).then(load).catch((e) => setError(e.message));
  }

  if (loading && !revenue.length) {
    return <div className="tab-loading">Загрузка...</div>;
  }

  return (
    <div className="tab-page">
      <h1 className="tab-title">Выручка</h1>
      <div className="tab-total">
        Итого за период: <strong>{totalRevenue.toLocaleString('ru-RU')} ₽</strong>
      </div>
      {isOwner && (
        <form className="revenue-form card" onSubmit={handleSubmit}>
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          />
          <input
            type="number"
            placeholder="Сумма"
            value={form.amount}
            onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
            min="0"
            step="0.01"
          />
          <input
            type="text"
            placeholder="Описание"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
          <button type="submit">Добавить</button>
        </form>
      )}
      <div className="card table-card">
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
                      <button type="button" className="danger small" onClick={() => handleDelete(r.id)}>
                        Удалить
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
