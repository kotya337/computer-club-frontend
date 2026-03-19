import React, { useState, useEffect } from 'react';
import { fetchBookings, addBooking, fetchComputers, fetchClients } from '../api';
import { useDashboard } from '../context/DashboardContext';
import './BookingCalendarPage.css';

const HOURS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'];

function timeToSlot(t) {
  if (!t) return 0;
  const [h, m] = t.split(':').map(Number);
  const minutesFrom8 = (h - 8) * 60 + (m || 0);
  return Math.max(0, Math.floor(minutesFrom8 / 60));
}

function timeToMinutes(t) {
  if (!t) return 0;
  const [h, m] = t.split(':').map(Number);
  return (Number(h) || 0) * 60 + (Number(m) || 0);
}

export default function BookingCalendarPage() {
  const { setError } = useDashboard();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [computers, setComputers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    computer_id: '',
    client_id: '',
    date: '',
    start_time: '10:00',
    end_time: '11:00',
  });
  const [saving, setSaving] = useState(false);

  const sortedPcs = [...computers].sort((a, b) => Number(a.number) - Number(b.number));
  const visiblePcs = sortedPcs;
  const isUnavailablePc = (pc) => pc?.status === 'repair' || pc?.status === 'disabled' || pc?.status === 'offline';
  const isRepairPc = (pc) => pc?.status === 'repair';
  const isDisabledPc = (pc) => pc?.status === 'disabled' || pc?.status === 'offline';
  const pcIdToRow = {};
  visiblePcs.forEach((c, i) => { pcIdToRow[c.id] = i; });

  function load() {
    setLoading(true);
    Promise.all([
      fetchComputers().then(setComputers).catch(() => setComputers([])),
      fetchBookings(date).then(setBookings).catch(() => setBookings([])),
    ]).finally(() => setLoading(false));
  }

  useEffect(load, [date]);
  useEffect(() => {
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [date]);

  useEffect(() => {
    if (modalOpen) fetchClients().then(setClients).catch(() => setClients([]));
  }, [modalOpen]);

  useEffect(() => {
    if (modalOpen && clients.length && !form.client_id)
      setForm((f) => ({ ...f, client_id: String(clients[0].id) }));
  }, [modalOpen, clients]);

  function openCreateModal() {
    const firstAvailablePc = visiblePcs.find((pc) => !isUnavailablePc(pc));
    setForm({
      computer_id: String(firstAvailablePc?.id || ''),
      client_id: String(clients[0]?.id || ''),
      date,
      start_time: '10:00',
      end_time: '11:00',
    });
    setModalOpen(true);
  }

  function handleCreateSubmit(e) {
    e.preventDefault();
    if (!form.computer_id || !form.client_id) return;
    const selectedPc = visiblePcs.find((pc) => String(pc.id) === String(form.computer_id));
    if (selectedPc && isUnavailablePc(selectedPc)) {
      setError('Нельзя создать бронь: выбранный ПК в ремонте или отключен.');
      return;
    }
    setSaving(true);
    addBooking({
      computer_id: Number(form.computer_id),
      client_id: Number(form.client_id),
      date: form.date,
      start_time: form.start_time,
      end_time: form.end_time,
    })
      .then(() => {
        setModalOpen(false);
        load();
      })
      .catch((e) => setError(e.message))
      .finally(() => setSaving(false));
  }

  const dateLabel = date === new Date().toISOString().slice(0, 10) ? 'Сегодня' : date;

  const bookingSlots = bookings.map((b) => {
    const row = pcIdToRow[b.computer_id];
    if (row == null) return null;
    const startSlot = timeToSlot(b.start_time);
    const endSlot = timeToSlot(b.end_time);
    return {
      row,
      startSlot,
      endSlot,
      id: b.id,
      start_time: b.start_time,
      end_time: b.end_time,
      startMinute: timeToMinutes(b.start_time),
      endMinute: timeToMinutes(b.end_time),
    };
  }).filter(Boolean);

  const getBookingForCell = (pcIndex, hourIndex) => {
    const cellStartMinute = (8 + hourIndex) * 60;
    const cellEndMinute = cellStartMinute + 60;
    return bookingSlots.find((s) => (
      s.row === pcIndex
      && s.startMinute < cellEndMinute
      && s.endMinute > cellStartMinute
    )) || null;
  };

  return (
    <div className="nexus-content">
      <p className="nexus-breadcrumb">Бронирование &gt; Календарь</p>
      <div className="page-head-row">
        <h1 className="nexus-page-title">Календарь бронирования</h1>
        <button type="button" className="btn-primary" onClick={openCreateModal}>
          + Создать бронь
        </button>
      </div>
      <div className="calendar-toolbar">
        <input
          type="date"
          className="calendar-date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <span className="calendar-today">{dateLabel}</span>
      </div>
      <div className="calendar-legend" aria-label="Легенда статусов ПК">
        <span className="legend-item">
          <span className="legend-dot repair" />
          Ремонт
        </span>
        <span className="legend-item">
          <span className="legend-dot disabled" />
          Отключен
        </span>
      </div>
      {loading && !visiblePcs.length ? (
        <div className="tab-loading">Загрузка...</div>
      ) : (
        <div className="nexus-card calendar-wrap">
          <div className="calendar-grid">
            <div className="calendar-corner">ПК / Время</div>
            {HOURS.map((h) => (
              <div key={h} className="calendar-header-cell">{h}</div>
            ))}
            {visiblePcs.map((pc, pcIndex) => (
              <React.Fragment key={pc.id}>
                <div
                  className={`calendar-row-label ${isRepairPc(pc) ? 'pc-repair' : ''} ${isDisabledPc(pc) ? 'pc-disabled' : ''}`}
                >
                  ПК-{String(pc.number).padStart(2, '0')}
                </div>
                {HOURS.map((_, hourIndex) => {
                  const booking = getBookingForCell(pcIndex, hourIndex);
                  const booked = !!booking;
                  const isBookingStart = booked && booking.startSlot === hourIndex;
                  const isBookingEnd = booked && booking.endSlot === (hourIndex + 1);
                  const unavailable = isUnavailablePc(pc);
                  return (
                    <div
                      key={`${pcIndex}-${hourIndex}`}
                      className={`calendar-cell ${booked ? 'booked' : ''} ${isBookingStart ? 'booked-start' : ''} ${isBookingEnd ? 'booked-end' : ''} ${unavailable ? 'unavailable' : ''} ${isRepairPc(pc) ? 'pc-repair' : ''} ${isDisabledPc(pc) ? 'pc-disabled' : ''}`}
                    >
                      {unavailable
                        ? (isRepairPc(pc) ? 'Ремонт' : 'Отключен')
                        : (isBookingStart ? `${booking.start_time}–${booking.end_time}` : (booked ? 'Бронь' : ''))}
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Создать бронь</h3>
            <form onSubmit={handleCreateSubmit}>
              <label>
                ПК
                <select
                  value={form.computer_id}
                  onChange={(e) => setForm((f) => ({ ...f, computer_id: e.target.value }))}
                  required
                >
                  {visiblePcs.map((c) => (
                    <option key={c.id} value={c.id} disabled={isUnavailablePc(c)}>
                      ПК-{String(c.number).padStart(2, '0')}
                      {isRepairPc(c) ? ' (ремонт)' : ''}
                      {isDisabledPc(c) ? ' (отключен)' : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Гость
                <select
                  value={form.client_id}
                  onChange={(e) => setForm((f) => ({ ...f, client_id: e.target.value }))}
                  required
                >
                  {clients.length === 0 ? (
                    <option value="">Загрузка гостей…</option>
                  ) : (
                    clients.map((c) => (
                      <option key={c.id} value={String(c.id)}>{c.nickname || c.name}</option>
                    ))
                  )}
                </select>
              </label>
              <label>
                Дата
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  required
                />
              </label>
              <label>
                Время начала
                <select
                  value={form.start_time}
                  onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))}
                >
                  {HOURS.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </label>
              <label>
                Время конца
                <select
                  value={form.end_time}
                  onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))}
                >
                  {HOURS.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </label>
              <div className="modal-actions">
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Сохранение…' : 'Создать'}
                </button>
                <button type="button" className="modal-close" onClick={() => setModalOpen(false)}>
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
