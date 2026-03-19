import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchComputers, fetchClients, updateComputer, startSession, endSession } from '../api';
import { useDashboard } from '../context/DashboardContext';
import Breadcrumb from '../components/Breadcrumb';
import './PCListPage.css';

const STATUS_MAP = {
  free: { label: 'Свободен', class: 'status-free', btn: 'Открыть сессию', btnClass: 'btn-open' },
  busy: { label: 'Занят', class: 'status-busy', btn: 'Завершить', btnClass: 'btn-end' },
  repair: { label: 'Ремонт', class: 'status-repair', btn: 'Включить', btnClass: 'btn-power' },
  disabled: { label: 'Отключен', class: 'status-off', btn: 'Включить', btnClass: 'btn-power' },
};

export default function PCListPage() {
  const { setError } = useDashboard();
  const [searchParams] = useSearchParams();
  const qFromUrl = searchParams.get('q') || '';
  const [computers, setComputers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState(qFromUrl);
  const [sessionModal, setSessionModal] = useState({ open: false, pcId: null, pcNumber: null });
  const [guests, setGuests] = useState([]);
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    setSearch((s) => (qFromUrl !== s ? qFromUrl : s));
  }, [qFromUrl]);

  function load() {
    setLoading(true);
    fetchComputers()
      .then(setComputers)
      .catch(() => setComputers([]))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);
  useEffect(() => {
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (sessionModal.open) {
      fetchClients().then(setGuests).catch(() => setGuests([]));
    }
  }, [sessionModal.open]);

  const filtered = computers.filter((c) => {
    if (search && !String(c.number).includes(search)) return false;
    if (filter === 'all') return true;
    if (filter === 'free') return c.status === 'free';
    if (filter === 'busy') return c.status === 'busy';
    if (filter === 'repair') return c.status === 'repair';
    if (filter === 'disabled') return c.status === 'disabled';
    return true;
  });

  const guestsWithBalance = guests.filter((g) => (g.total_paid || 0) - (g.total_charged || 0) > 0);
  const countAll = computers.length;
  const countFree = computers.filter((c) => c.status === 'free').length;
  const countBusy = computers.filter((c) => c.status === 'busy').length;
  const countRepair = computers.filter((c) => c.status === 'repair').length;
  const countDisabled = computers.filter((c) => c.status === 'disabled').length;

  function handlePcAction(pc) {
    const st = STATUS_MAP[pc.status] || STATUS_MAP.free;
    if (st.btnClass === 'btn-power') {
      setActionLoading(pc.id);
      updateComputer(pc.id, { status: 'free' })
        .then(load)
        .catch((e) => setError(e.message))
        .finally(() => setActionLoading(null));
    } else if (st.btnClass === 'btn-end') {
      setActionLoading(pc.id);
      endSession(pc.id)
        .then(load)
        .catch((e) => setError(e.message))
        .finally(() => setActionLoading(null));
    } else {
      setSessionModal({ open: true, pcId: pc.id, pcNumber: pc.number });
    }
  }

  function handleSetStatus(pc, nextStatus, mode) {
    setActionLoading(pc.id);
    updateComputer(pc.id, { status: nextStatus })
      .then(load)
      .catch((e) => setError(e.message || `Не удалось перевести ПК в режим: ${mode}`))
      .finally(() => setActionLoading(null));
  }

  function handleSelectGuest(clientId) {
    if (!sessionModal.pcId) return;
    setActionLoading(sessionModal.pcId);
    startSession(sessionModal.pcId, clientId)
      .then(() => {
        setSessionModal({ open: false, pcId: null, pcNumber: null });
        load();
      })
      .catch((e) => setError(e.message))
      .finally(() => setActionLoading(null));
  }

  if (loading && !computers.length) {
    return (
      <div className="nexus-content">
        <Breadcrumb />
        <div className="tab-loading">Загрузка...</div>
      </div>
    );
  }

  return (
    <div className="nexus-content">
      <p className="nexus-breadcrumb">Рабочее пространство &gt; Список ПК</p>
      <h1 className="nexus-page-title">Список ПК</h1>
      <div className="pc-filters">
        <input
          type="text"
          className="pc-search"
          placeholder="Поиск по номеру ПК..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="pc-pills">
          <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
            Все ({countAll})
          </button>
          <button type="button" className={filter === 'free' ? 'active' : ''} onClick={() => setFilter('free')}>
            Свободны ({countFree})
          </button>
          <button type="button" className={filter === 'busy' ? 'active' : ''} onClick={() => setFilter('busy')}>
            Заняты ({countBusy})
          </button>
          <button type="button" className={filter === 'repair' ? 'active' : ''} onClick={() => setFilter('repair')}>
            Ремонт ({countRepair})
          </button>
          <button type="button" className={filter === 'disabled' ? 'active' : ''} onClick={() => setFilter('disabled')}>
            Отключены ({countDisabled})
          </button>
        </div>
      </div>
      <div className="pc-grid">
        {filtered.map((pc) => {
          const st = STATUS_MAP[pc.status] || STATUS_MAP.free;
          return (
            <div key={pc.id} className={`pc-card ${st.class}`}>
              <div className="pc-card-header">
                <span className="pc-card-title">ПК-{String(pc.number).padStart(2, '0')}</span>
                <span className={`pc-card-status ${st.class}`}>{st.label}</span>
              </div>
              {pc.status === 'busy' && (pc.client_name || pc.client_nickname) && (
                <div className="pc-card-guest">
                  <span>{pc.client_nickname || pc.client_name}</span>
                  <span className="pc-card-time">—</span>
                </div>
              )}
              <button
                type="button"
                className={`pc-card-btn ${st.btnClass}`}
                onClick={() => handlePcAction(pc)}
                disabled={actionLoading === pc.id}
              >
                {actionLoading === pc.id ? '…' : st.btn}
              </button>
              {pc.status !== 'repair' && pc.status !== 'disabled' && (
                <div className="pc-card-secondary-actions">
                  <button
                    type="button"
                    className="pc-card-btn btn-repair"
                    onClick={() => handleSetStatus(pc, 'repair', 'repair')}
                    disabled={actionLoading === pc.id}
                  >
                    Ремонт
                  </button>
                  <button
                    type="button"
                    className="pc-card-btn btn-disable"
                    onClick={() => handleSetStatus(pc, 'disabled', 'disable')}
                    disabled={actionLoading === pc.id}
                  >
                    Отключить
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {sessionModal.open && (
        <div className="modal-overlay" onClick={() => setSessionModal({ open: false, pcId: null, pcNumber: null })}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Открыть сессию на ПК-{String(sessionModal.pcNumber).padStart(2, '0')}</h3>
            <p className="modal-hint">Выберите гостя с положительным балансом:</p>
            <ul className="modal-guest-list">
              {guestsWithBalance.length === 0 ? (
                <li className="modal-empty">Нет гостей с балансом. Добавьте гостя и пополните баланс.</li>
              ) : (
                guestsWithBalance.map((g) => (
                  <li key={g.id}>
                    <button
                      type="button"
                      className="modal-guest-btn"
                      onClick={() => handleSelectGuest(g.id)}
                      disabled={!!actionLoading}
                    >
                      {g.nickname || g.name} — {Number((g.total_paid || 0) - (g.total_charged || 0)).toLocaleString('ru-RU')} ₽
                    </button>
                  </li>
                ))
              )}
            </ul>
            <button type="button" className="modal-close" onClick={() => setSessionModal({ open: false, pcId: null, pcNumber: null })}>
              Отмена
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
