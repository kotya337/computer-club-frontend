import React, { useState, useEffect } from 'react';
import {
  fetchComputers,
  addComputer,
  updateComputer,
  deleteComputer,
} from '../api';
import './TabPages.css';

const STATUS_LABELS = {
  free: 'Свободен',
  busy: 'Занят',
  repair: 'Ремонт',
  disabled: 'Отключен',
};

export default function ComputersTab() {
  const [computers, setComputers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ number: '', status: 'free', specs: '', zone: '', price_per_minute: '5' });
  const [editing, setEditing] = useState(null);

  function load() {
    setLoading(true);
    setError('');
    fetchComputers()
      .then(setComputers)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);
  // Обновлять список каждые 5 сек, чтобы видеть изменения симуляции
  useEffect(() => {
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  function handleSubmit(e) {
    e.preventDefault();
    if (form.number === '') return;
    const payload = {
      number: Number(form.number),
      status: form.status,
      specs: form.specs || undefined,
      zone: form.zone || undefined,
      price_per_minute: form.price_per_minute === '' ? undefined : Number(form.price_per_minute),
    };
    const promise = editing
      ? updateComputer(editing.id, payload)
      : addComputer(payload);
    promise
      .then(() => {
        setEditing(null);
        setForm({ number: '', status: 'free', specs: '', zone: '', price_per_minute: '5' });
        load();
      })
      .catch((e) => setError(e.message));
  }

  function handleDelete(id) {
    if (!confirm('Удалить компьютер из списка?')) return;
    deleteComputer(id).then(load).catch((e) => setError(e.message));
  }

  function startEdit(pc) {
    setEditing(pc);
    setForm({
      number: String(pc.number),
      status: pc.status || 'free',
      specs: pc.specs || '',
      zone: pc.zone || '',
      price_per_minute: pc.price_per_minute != null ? String(pc.price_per_minute) : '5',
    });
  }

  if (loading && !computers.length) {
    return <div className="tab-loading">Загрузка...</div>;
  }

  return (
    <div className="tab-page">
      <h1 className="tab-title">Компьютеры</h1>
      {error && (
        <div className="tab-error" onClick={() => setError('')}>{error}</div>
      )}
      <p className="tab-desc">В клубе {computers.length} компьютеров. Статус: свободен / занят / ремонт / отключен.</p>
      <form className="computer-form card" onSubmit={handleSubmit}>
        <input
          type="number"
          min="1"
          placeholder="Номер ПК"
          value={form.number}
          onChange={(e) => setForm((f) => ({ ...f, number: e.target.value }))}
          required
        />
        <select
          value={form.status}
          onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
        >
          <option value="free">Свободен</option>
          <option value="busy">Занят</option>
          <option value="repair">Ремонт</option>
          <option value="disabled">Отключен</option>
        </select>
        <input
          type="text"
          placeholder="Зона"
          value={form.zone}
          onChange={(e) => setForm((f) => ({ ...f, zone: e.target.value }))}
        />
        <input
          type="number"
          min="0"
          step="0.5"
          placeholder="₽/мин"
          value={form.price_per_minute}
          onChange={(e) => setForm((f) => ({ ...f, price_per_minute: e.target.value }))}
        />
        <input
          type="text"
          placeholder="Описание / характеристики"
          value={form.specs}
          onChange={(e) => setForm((f) => ({ ...f, specs: e.target.value }))}
        />
        <button type="submit">{editing ? 'Сохранить' : 'Добавить ПК'}</button>
        {editing && (
          <button type="button" className="secondary" onClick={() => { setEditing(null); setForm({ number: '', status: 'free', specs: '', zone: '', price_per_minute: '5' }); }}>
            Отмена
          </button>
        )}
      </form>
      <div className="card table-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>№</th>
                <th>Зона</th>
                <th>₽/мин</th>
                <th>Статус</th>
                <th>Описание</th>
                <th>Клиент (если занят)</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {computers.map((pc) => (
                <tr key={pc.id}>
                  <td><strong>ПК №{pc.number}</strong></td>
                  <td>{pc.zone || '—'}</td>
                  <td>{Number(pc.price_per_minute || 0).toFixed(1)}</td>
                  <td>
                    <span className={`status-badge status-${pc.status}`}>
                      {STATUS_LABELS[pc.status] || pc.status}
                    </span>
                  </td>
                  <td>{pc.specs || '—'}</td>
                  <td>
                    {pc.status === 'busy' && pc.current_client_id ? (
                      <div className="computer-client">
                        <div><strong>{pc.client_name || '—'}</strong></div>
                        <div>Ник: {pc.client_nickname || '—'}</div>
                        <div>Тел.: {pc.client_phone ? <a href={`tel:${pc.client_phone}`}>{pc.client_phone}</a> : '—'}</div>
                        <div>Баланс: {Number(pc.client_balance || 0).toLocaleString('ru-RU')} ₽</div>
                      </div>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    <button type="button" className="secondary small" onClick={() => startEdit(pc)}>
                      Изменить
                    </button>
                    <button type="button" className="danger small" onClick={() => handleDelete(pc.id)}>
                      Удалить
                    </button>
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
