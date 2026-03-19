import React, { useState, useEffect } from 'react';
import {
  fetchWorkers,
  addWorker,
  updateWorker,
  deleteWorker,
} from '../api';
import { useAuth } from '../context/AuthContext';
import './TabPages.css';

const emptyForm = {
  name: '',
  position: '',
  phone: '',
  email: '',
  notes: '',
};

export default function WorkersTab() {
  const { isOwner } = useAuth();
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);

  function load() {
    setLoading(true);
    setError('');
    fetchWorkers()
      .then(setWorkers)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  function handleSubmit(e) {
    e.preventDefault();
    if (!isOwner) return;
    if (!form.name.trim() || !form.position.trim()) return;
    const promise = editing
      ? updateWorker(editing.id, form)
      : addWorker(form);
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
    if (!confirm('Удалить работника из списка?')) return;
    deleteWorker(id).then(load).catch((e) => setError(e.message));
  }

  function startEdit(w) {
    if (!isOwner) return;
    setEditing(w);
    setForm({
      name: w.name || '',
      position: w.position || '',
      phone: w.phone || '',
      email: w.email || '',
      notes: w.notes || '',
    });
  }

  if (loading && !workers.length) {
    return <div className="tab-loading">Загрузка...</div>;
  }

  return (
    <div className="tab-page">
      <h1 className="tab-title">Работники</h1>
      {error && (
        <div className="tab-error" onClick={() => setError('')}>{error}</div>
      )}
      <p className="tab-desc">Информация о сотрудниках: должность, телефон, email и др.</p>
      {isOwner && (
        <form className="worker-form card" onSubmit={handleSubmit}>
          <input
            placeholder="ФИО"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
          />
          <input
            placeholder="Должность"
            value={form.position}
            onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))}
            required
          />
          <input
            type="tel"
            placeholder="Телефон"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
          />
          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          />
          <input
            placeholder="Заметки"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            className="worker-notes"
          />
          <button type="submit">{editing ? 'Сохранить' : 'Добавить работника'}</button>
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
                <th>Должность</th>
                <th>Телефон</th>
                <th>Email</th>
                <th>Заметки</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {workers.map((w) => (
                <tr key={w.id}>
                  <td><strong>{w.name}</strong></td>
                  <td>{w.position}</td>
                  <td>{w.phone ? <a href={`tel:${w.phone}`}>{w.phone}</a> : '—'}</td>
                  <td>{w.email ? <a href={`mailto:${w.email}`}>{w.email}</a> : '—'}</td>
                  <td>{w.notes || '—'}</td>
                  <td>
                    {isOwner && (
                      <>
                        <button type="button" className="secondary small" onClick={() => startEdit(w)}>
                          Изменить
                        </button>
                        <button type="button" className="danger small" onClick={() => handleDelete(w.id)}>
                          Удалить
                        </button>
                      </>
                    )}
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
