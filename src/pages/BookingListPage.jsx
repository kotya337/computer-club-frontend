import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchBookings, deleteBooking } from '../api';
import { useDashboard } from '../context/DashboardContext';
import './GuestsPage.css';

export default function BookingListPage() {
  const { setError } = useDashboard();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelId, setCancelId] = useState(null);

  function load() {
    setLoading(true);
    fetchBookings()
      .then(setList)
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  function handleCancel(id) {
    if (!confirm('Отменить эту бронь?')) return;
    setCancelId(id);
    deleteBooking(id)
      .then(load)
      .catch((e) => setError(e.message))
      .finally(() => setCancelId(null));
  }

  return (
    <div className="nexus-content">
      <p className="nexus-breadcrumb">Бронирование &gt; Список бронирований</p>
      <div className="page-head-row">
        <h1 className="nexus-page-title">Список бронирований</h1>
        <Link to="/booking/calendar" className="btn-add-guest">+ Создать бронь</Link>
      </div>
      <div className="nexus-card table-card">
        <div className="table-wrap">
          {loading && !list.length ? (
            <div className="tab-loading">Загрузка...</div>
          ) : (
            <table className="guests-table">
              <thead>
                <tr>
                  <th>ПК</th>
                  <th>Дата</th>
                  <th>Время</th>
                  <th>Гость</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {list.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--text-muted)', padding: '24px' }}>
                      Нет бронирований. <Link to="/booking/calendar">Создать бронь</Link>
                    </td>
                  </tr>
                ) : (
                  list.map((b) => (
                    <tr key={b.id}>
                      <td>ПК-{String(b.computer_number).padStart(2, '0')}</td>
                      <td>{b.date}</td>
                      <td>{b.start_time} – {b.end_time}</td>
                      <td>{b.client_nickname || b.client_name}</td>
                      <td>
                        <Link to="/booking/calendar" className="btn-open-guest" style={{ marginRight: 8 }}>
                          Календарь
                        </Link>
                        <button
                          type="button"
                          className="btn-open-guest"
                          style={{ background: 'transparent', color: 'var(--danger)', border: '1px solid var(--danger)' }}
                          onClick={() => handleCancel(b.id)}
                          disabled={cancelId === b.id}
                        >
                          {cancelId === b.id ? '…' : 'Отменить'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
