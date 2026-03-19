import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { fetchPackages, addPackage, deletePackage, fetchClients, buyPackageForClient } from '../api';
import './GuestsPage.css';

export default function PackagesPage() {
  const { isOwner } = useAuth();
  const { setError } = useDashboard();
  const [packages, setPackages] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', minutes: 60, price: 300, description: '' });
  const [buy, setBuy] = useState({ clientId: '', packageId: '' });

  function load() {
    setLoading(true);
    Promise.all([fetchPackages(), fetchClients()])
      .then(([p, c]) => {
        setPackages(p);
        setClients(c);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  const activePackages = useMemo(() => packages.filter((p) => p.active !== 0), [packages]);

  function handleCreate(e) {
    e.preventDefault();
    if (!isOwner) return;
    setSaving(true);
    addPackage({
      name: form.name,
      minutes: Number(form.minutes),
      price: Number(form.price),
      description: form.description || undefined,
      active: 1,
    })
      .then(() => {
        setForm({ name: '', minutes: 60, price: 300, description: '' });
        load();
      })
      .catch((e2) => setError(e2.message))
      .finally(() => setSaving(false));
  }

  function handleDelete(id) {
    if (!isOwner) return;
    if (!confirm('Удалить пакет?')) return;
    deletePackage(id).then(load).catch((e) => setError(e.message));
  }

  function handleBuy(e) {
    e.preventDefault();
    if (!buy.clientId || !buy.packageId) return;
    setSaving(true);
    buyPackageForClient(buy.clientId, Number(buy.packageId))
      .then(() => {
        setBuy({ clientId: '', packageId: '' });
        load();
      })
      .catch((e2) => setError(e2.message))
      .finally(() => setSaving(false));
  }

  if (loading && !packages.length) return <div className="tab-loading">Загрузка...</div>;

  return (
    <div className="nexus-content">
      <p className="nexus-breadcrumb">Настройки &gt; Пакеты</p>
      <div className="page-head-row">
        <h1 className="nexus-page-title">Пакеты</h1>
      </div>

      {isOwner && (
        <div className="nexus-card" style={{ marginBottom: 16 }}>
          <h3 style={{ marginTop: 0 }}>Создать пакет</h3>
          <form onSubmit={handleCreate} style={{ display: 'grid', gap: 12, gridTemplateColumns: '2fr 1fr 1fr' }}>
            <input
              placeholder="Название (например, VIP 2 часа)"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
            <input
              type="number"
              min="1"
              placeholder="Минуты"
              value={form.minutes}
              onChange={(e) => setForm((f) => ({ ...f, minutes: e.target.value }))}
              required
            />
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Цена (₽)"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              required
            />
            <input
              placeholder="Описание (необязательно)"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              style={{ gridColumn: '1 / -1' }}
            />
            <button type="submit" disabled={saving} style={{ gridColumn: '1 / -1' }}>
              {saving ? '…' : 'Добавить пакет'}
            </button>
          </form>
        </div>
      )}

      <div className="nexus-card table-card" style={{ marginBottom: 16 }}>
        <div className="table-wrap">
          <table className="guests-table">
            <thead>
              <tr>
                <th>Пакет</th>
                <th>Минуты</th>
                <th>Цена</th>
                <th>Статус</th>
                {isOwner && <th>Действия</th>}
              </tr>
            </thead>
            <tbody>
              {packages.length === 0 ? (
                <tr>
                  <td colSpan={isOwner ? 5 : 4} style={{ color: 'var(--text-muted)', padding: 16 }}>
                    Пакетов пока нет.
                  </td>
                </tr>
              ) : (
                packages.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong>{p.description ? <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{p.description}</div> : null}</td>
                    <td>{p.minutes}</td>
                    <td>{Number(p.price || 0).toLocaleString('ru-RU')} ₽</td>
                    <td>{p.active !== 0 ? <span className="status-badge status-lk">активен</span> : <span className="status-badge">выкл</span>}</td>
                    {isOwner && (
                      <td>
                        <button
                          type="button"
                          className="btn-open-guest"
                          style={{ background: 'transparent', border: '1px solid var(--danger)', color: 'var(--danger)' }}
                          onClick={() => handleDelete(p.id)}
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

      <div className="nexus-card">
        <h3 style={{ marginTop: 0 }}>Продать пакет гостю</h3>
        <form onSubmit={handleBuy} style={{ display: 'grid', gap: 12, gridTemplateColumns: '2fr 2fr auto' }}>
          <select value={buy.clientId} onChange={(e) => setBuy((b) => ({ ...b, clientId: e.target.value }))} required>
            <option value="">Выберите гостя…</option>
            {clients.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.nickname || c.name} (остаток пакета: {Number(c.package_minutes_left || 0)} мин)
              </option>
            ))}
          </select>
          <select value={buy.packageId} onChange={(e) => setBuy((b) => ({ ...b, packageId: e.target.value }))} required>
            <option value="">Выберите пакет…</option>
            {activePackages.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.name} — {p.minutes} мин / {Number(p.price || 0).toLocaleString('ru-RU')} ₽
              </option>
            ))}
          </select>
          <button type="submit" disabled={saving}>{saving ? '…' : 'Оформить'}</button>
        </form>
        <p style={{ color: 'var(--text-muted)', margin: '12px 0 0', fontSize: '0.85rem' }}>
          При покупке пакета минуты начисляются гостю, а деньги учитываются как выручка (зона: «Пакеты»).
        </p>
      </div>
    </div>
  );
}

