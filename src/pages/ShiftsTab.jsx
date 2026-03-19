import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { addShift, updateShift, deleteShift } from '../api';
import './TabPages.css';

const emptyForm = {
  worker_name: '',
  date: new Date().toISOString().slice(0, 10),
  start_time: '09:00',
  end_time: '18:00',
  position: '',
};

export default function ShiftsTab() {
  const { isOwner } = useAuth();
  const { shifts, loading, load, setError } = useDashboard();
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.worker_name) return;
    const promise = editing
      ? updateShift(editing.id, form)
      : addShift(form);
    promise
      .then(() => {
        setEditing(null);
        setForm(emptyForm);
        load();
      })
      .catch((e) => setError(e.message));
  }

  function handleDelete(id) {
    if (!confirm('Удалить смену?')) return;
    deleteShift(id).then(load).catch((e) => setError(e.message));
  }

  function startEdit(shift) {
    setEditing(shift);
    setForm({
      worker_name: shift.worker_name,
      date: shift.date,
      start_time: shift.start_time,
      end_time: shift.end_time,
      position: shift.position || '',
    });
  }

  if (loading && !shifts.length) {
    return <div className="tab-loading">Загрузка...</div>;
  }

  return (
    <div className="tab-page">
      <h1 className="tab-title">Смены работников</h1>
      <form className="shift-form card" onSubmit={handleSubmit}>
        <input
          placeholder="Имя работника"
          value={form.worker_name}
          onChange={(e) => setForm((f) => ({ ...f, worker_name: e.target.value }))}
          required
        />
        <input
          type="date"
          value={form.date}
          onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
        />
        <input
          type="time"
          value={form.start_time}
          onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))}
        />
        <input
          type="time"
          value={form.end_time}
          onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))}
        />
        <input
          placeholder="Должность"
          value={form.position}
          onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))}
        />
        <button type="submit">{editing ? 'Сохранить' : 'Добавить смену'}</button>
        {editing && (
          <button type="button" className="secondary" onClick={() => { setEditing(null); setForm(emptyForm); }}>
            Отмена
          </button>
        )}
      </form>
      <div className="card table-card">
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
                    <button type="button" className="secondary small" onClick={() => startEdit(s)}>
                      Изменить
                    </button>
                    {isOwner && (
                      <button type="button" className="danger small" onClick={() => handleDelete(s.id)}>
                        Удалить
                      </button>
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
