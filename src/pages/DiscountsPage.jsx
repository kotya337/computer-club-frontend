import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { fetchClients, fetchDiscounts, addDiscount, updateDiscount, deleteDiscount, updateClient } from '../api';
import './GuestsPage.css';

export default function DiscountsPage() {
  const { isOwner } = useAuth();
  const { setError } = useDashboard();
  const [discounts, setDiscounts] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', percent: 10 });
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    Promise.all([fetchDiscounts(), fetchClients()])
      .then(([d, c]) => {
        setDiscounts(d);
        setClients(c);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  const discountOptions = useMemo(() => {
    const base = [
      { id: '0', label: 'Без скидки (0%)', percent: 0 },
      ...discounts.map((d) => ({ id: String(d.id), label: `${d.name} (${d.percent}%)`, percent: d.percent })),
    ];
    return base;
  }, [discounts]);

  function handleCreate(e) {
    e.preventDefault();
    if (!isOwner) return;
    setSaving(true);
    addDiscount({ name: form.name, percent: Number(form.percent) })
      .then(() => {
        setForm({ name: '', percent: 10 });
        load();
      })
      .catch((e2) => setError(e2.message))
      .finally(() => setSaving(false));
  }

  function handleDelete(id) {
    if (!isOwner) return;
    if (!confirm('Удалить скидку?')) return;
    deleteDiscount(id).then(load).catch((e) => setError(e.message));
  }

  function applyClientDiscount(client, percent) {
    setSaving(true);
    updateClient(client.id, {
      name: client.name,
      nickname: client.nickname,
      phone: client.phone,
      total_minutes: client.total_minutes,
      total_paid: client.total_paid,
      discount_percent: percent,
    })
      .then(load)
      .catch((e) => setError(e.message))
      .finally(() => setSaving(false));
  }

  if (loading && !discounts.length) {
    return <div className="tab-loading">Загрузка...</div>;
  }

  return (
    <div className="nexus-content">
      <p className="nexus-breadcrumb">Настройки &gt; Скидки</p>
      <div className="page-head-row">
        <h1 className="nexus-page-title">Скидки</h1>
      </div>

      {isOwner && (
        <div className="nexus-card" style={{ marginBottom: 16 }}>
          <h3 style={{ marginTop: 0 }}>Создать скидку</h3>
          <form onSubmit={handleCreate} style={{ display: 'grid', gap: 12, gridTemplateColumns: '2fr 1fr auto' }}>
            <input
              placeholder="Название (например, VIP)"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
            <input
              type="number"
              min="0"
              max="100"
              placeholder="%"
              value={form.percent}
              onChange={(e) => setForm((f) => ({ ...f, percent: e.target.value }))}
              required
            />
            <button type="submit" disabled={saving}>
              {saving ? '…' : 'Добавить'}
            </button>
          </form>
        </div>
      )}

      <div className="nexus-card table-card" style={{ marginBottom: 16 }}>
        <div className="table-wrap">
          <table className="guests-table">
            <thead>
              <tr>
                <th>Название</th>
                <th>Процент</th>
                {isOwner && <th>Действия</th>}
              </tr>
            </thead>
            <tbody>
              {discounts.length === 0 ? (
                <tr>
                  <td colSpan={isOwner ? 3 : 2} style={{ color: 'var(--text-muted)', padding: 16 }}>
                    Скидок пока нет.
                  </td>
                </tr>
              ) : (
                discounts.map((d) => (
                  <tr key={d.id}>
                    <td><strong>{d.name}</strong></td>
                    <td>{d.percent}%</td>
                    {isOwner && (
                      <td>
                        <button
                          type="button"
                          className="btn-open-guest"
                          style={{ background: 'transparent', border: '1px solid var(--danger)', color: 'var(--danger)' }}
                          onClick={() => handleDelete(d.id)}
                        >
                          Удалить
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="nexus-card table-card">
        <h3 style={{ marginTop: 0 }}>Назначить скидку гостю</h3>
        <div className="table-wrap">
          <table className="guests-table">
            <thead>
              <tr>
                <th>Гость</th>
                <th>Телефон</th>
                <th>Текущая скидка</th>
                <th>Назначить</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.nickname || c.name}</strong></td>
                  <td>{c.phone || '—'}</td>
                  <td>{Number(c.discount_percent || 0)}%</td>
                  <td>
                    <select
                      value={String(c.discount_percent || 0)}
                      onChange={(e) => applyClientDiscount(c, Number(e.target.value))}
                      disabled={saving}
                    >
                      {/* используем проценты как значение, чтобы не требовать скидку-id */}
                      {discountOptions
                        .map((o) => o.percent)
                        .filter((v, i, arr) => arr.indexOf(v) === i)
                        .sort((a, b) => a - b)
                        .map((p) => (
                          <option key={p} value={String(p)}>{p}%</option>
                        ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ color: 'var(--text-muted)', margin: '12px 0 0', fontSize: '0.85rem' }}>
          Скидка влияет на списания во время сессии (симуляция и ручное завершение).
        </p>
      </div>
    </div>
  );
}

