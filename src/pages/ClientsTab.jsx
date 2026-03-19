import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
  fetchClients,
  addClient,
  updateClient,
  deleteClient,
  topupClient,
  setClientBlacklisted,
} from '../api';
import { useAuth } from '../context/AuthContext';
import './TabPages.css';

function formatMinutes(minutes) {
  const m = Number(minutes) || 0;
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60);
  const min = m % 60;
  return min ? `${h} ч ${min} мин` : `${h} ч`;
}

const emptyForm = {
  name: '',
  nickname: '',
  phone: '',
  total_minutes: '',
  total_paid: '',
};

export default function ClientsTab() {
  const { isOwner, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const openedEditId = useRef(null);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [topupModal, setTopupModal] = useState({ open: false, client: null });
  const [topupAmount, setTopupAmount] = useState('');
  const [topupMethod, setTopupMethod] = useState('cash');
  const [topupNote, setTopupNote] = useState('');
  const [banModal, setBanModal] = useState({ open: false, client: null });
  const [banReason, setBanReason] = useState('');

  function load() {
    setLoading(true);
    setError('');
    fetchClients()
      .then(setClients)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  const editClientId = location.state?.editClientId;
  useEffect(() => {
    if (editClientId == null || loading || !clients.length || openedEditId.current === editClientId) return;
    const c = clients.find((x) => Number(x.id) === Number(editClientId));
    if (c) {
      setEditing(c);
      setForm({
        name: c.name || '',
        nickname: c.nickname || '',
        phone: c.phone || '',
        total_minutes: c.total_minutes ?? '',
        total_paid: c.total_paid ?? '',
      });
      openedEditId.current = editClientId;
    }
    navigate('/clients/full', { replace: true, state: {} });
  }, [loading, clients, editClientId, navigate]);

  function handleSubmit(e) {
    e.preventDefault();
    if (!isOwner) return;
    if (!form.name.trim()) return;
    const payload = {
      name: form.name.trim(),
      nickname: form.nickname.trim() || undefined,
      phone: form.phone.trim() || undefined,
      total_minutes: form.total_minutes === '' ? 0 : Number(form.total_minutes),
      total_paid: form.total_paid === '' ? 0 : Number(form.total_paid),
    };
    const promise = editing
      ? updateClient(editing.id, payload)
      : addClient(payload);
    promise
      .then(() => {
        setEditing(null);
        setForm(emptyForm);
        load();
      })
      .catch((e) => setError(e.message));
  }

  function handleDelete(id) {
    if (!isOwner) return;
    if (!confirm('Удалить клиента из списка?')) return;
    deleteClient(id).then(load).catch((e) => setError(e.message));
  }

  function startEdit(c) {
    if (!isOwner) return;
    setEditing(c);
    setForm({
      name: c.name || '',
      nickname: c.nickname || '',
      phone: c.phone || '',
      total_minutes: c.total_minutes ?? '',
      total_paid: c.total_paid ?? '',
    });
  }

  function openTopup(c) {
    setTopupModal({ open: true, client: c });
    setTopupAmount('');
    setTopupMethod('cash');
    setTopupNote('');
  }

  function submitTopup(e) {
    e.preventDefault();
    if (!topupModal.client) return;
    const amount = Number(topupAmount);
    if (!amount || amount <= 0) return;
    topupClient(topupModal.client.id, { amount, method: topupMethod, note: topupNote || undefined })
      .then(() => {
        setTopupModal({ open: false, client: null });
        load();
      })
      .catch((e2) => setError(e2.message));
  }

  function openBan(c) {
    setBanModal({ open: true, client: c });
    setBanReason(c.blacklist_reason || '');
  }

  function submitBan(e) {
    e.preventDefault();
    if (!banModal.client) return;
    setClientBlacklisted(banModal.client.id, true, banReason || undefined)
      .then(() => {
        setBanModal({ open: false, client: null });
        load();
      })
      .catch((e2) => setError(e2.message));
  }

  function unban(c) {
    setClientBlacklisted(c.id, false)
      .then(load)
      .catch((e) => setError(e.message));
  }

  if (loading && !clients.length) {
    return <div className="tab-loading">Загрузка...</div>;
  }

  return (
    <div className="tab-page">
      <p className="nexus-breadcrumb" style={{ marginBottom: 8 }}>
        <Link to="/clients" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>← Список гостей</Link>
      </p>
      <h1 className="tab-title">Клиенты</h1>
      {error && (
        <div className="tab-error" onClick={() => setError('')}>{error}</div>
      )}
      <p className="tab-desc">
        ФИО, ник, телефон, время за компьютером и сумма внесённых средств за всё время.
      </p>
      {isOwner && (
        <form className="client-form card" onSubmit={handleSubmit}>
          <input
            placeholder="ФИО"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
          />
          <input
            placeholder="Ник"
            value={form.nickname}
            onChange={(e) => setForm((f) => ({ ...f, nickname: e.target.value }))}
          />
          <input
            type="tel"
            placeholder="Телефон"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
          />
          <input
            type="number"
            min="0"
            placeholder="Время (мин)"
            value={form.total_minutes}
            onChange={(e) => setForm((f) => ({ ...f, total_minutes: e.target.value }))}
          />
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="Внесено (₽)"
            value={form.total_paid}
            onChange={(e) => setForm((f) => ({ ...f, total_paid: e.target.value }))}
          />
          <button type="submit">{editing ? 'Сохранить' : 'Добавить клиента'}</button>
          {editing && (
            <button type="button" className="secondary" onClick={() => { setEditing(null); setForm(emptyForm); }}>
              Отмена
            </button>
          )}
        </form>
      )}
      <div className="card table-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ФИО</th>
                <th>Ник</th>
                <th>Телефон</th>
                <th>Время за компом</th>
                <th>Внесено</th>
                <th>Баланс</th>
                {(isOwner || isAdmin) && <th></th>}
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.nickname || '—'}</td>
                  <td>{c.phone ? <a href={`tel:${c.phone}`}>{c.phone}</a> : '—'}</td>
                  <td>{formatMinutes(c.total_minutes)}</td>
                  <td>{Number(c.total_paid || 0).toLocaleString('ru-RU')} ₽</td>
                  <td>{Number((c.total_paid || 0) - (c.total_charged || 0)).toLocaleString('ru-RU')} ₽</td>
                  {(isOwner || isAdmin) && (
                    <td>
                      <div className="row-actions">
                        <button type="button" className="secondary small" onClick={() => openTopup(c)}>
                          Пополнить
                        </button>

                        {Number(c.blacklisted || 0) === 1 ? (
                          <button type="button" className="secondary small" onClick={() => unban(c)}>
                            Разбан
                          </button>
                        ) : (
                          <button type="button" className="danger small" onClick={() => openBan(c)}>
                            В бан
                          </button>
                        )}

                        {isOwner && (
                          <>
                            <button type="button" className="secondary small" onClick={() => startEdit(c)}>
                              Изменить
                            </button>
                            <button type="button" className="danger small" onClick={() => handleDelete(c.id)}>
                              Удалить
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {topupModal.open && (
        <div className="modal-overlay" onClick={() => setTopupModal({ open: false, client: null })}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Пополнение баланса</h3>
            <p className="modal-hint">
              Гость: <strong>{topupModal.client?.nickname || topupModal.client?.name}</strong>
            </p>
            <form onSubmit={submitTopup}>
              <label>
                Сумма (₽)
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={topupAmount}
                  onChange={(e) => setTopupAmount(e.target.value)}
                  required
                />
              </label>
              <label>
                Способ
                <select value={topupMethod} onChange={(e) => setTopupMethod(e.target.value)}>
                  <option value="cash">Наличные</option>
                  <option value="card">Карта</option>
                  <option value="transfer">Перевод</option>
                </select>
              </label>
              <label>
                Комментарий (необязательно)
                <input
                  value={topupNote}
                  onChange={(e) => setTopupNote(e.target.value)}
                  placeholder="Например: пополнение у стойки"
                />
              </label>
              <div className="modal-actions">
                <button type="submit">Пополнить</button>
                <button type="button" className="modal-close" onClick={() => setTopupModal({ open: false, client: null })}>
                  Отмена
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {banModal.open && (
        <div className="modal-overlay" onClick={() => setBanModal({ open: false, client: null })}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Добавить в чёрный список</h3>
            <p className="modal-hint">
              Гость: <strong>{banModal.client?.nickname || banModal.client?.name}</strong>
            </p>
            <form onSubmit={submitBan}>
              <label>
                Причина (необязательно)
                <input
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  placeholder="Например: нарушение правил"
                />
              </label>
              <div className="modal-actions">
                <button type="submit" className="danger">В бан</button>
                <button type="button" className="modal-close" onClick={() => setBanModal({ open: false, client: null })}>
                  Отмена
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
