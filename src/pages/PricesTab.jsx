import React, { useState, useEffect } from 'react';
import { fetchComputers, updateComputer } from '../api';
import { useAuth } from '../context/AuthContext';
import './TabPages.css';

export default function PricesTab() {
  const { isOwner } = useAuth();
  const [computers, setComputers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [editRow, setEditRow] = useState({ zone: '', price_per_minute: '' });

  function load() {
    setLoading(true);
    setError('');
    fetchComputers()
      .then(setComputers)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  function startEdit(pc) {
    if (!isOwner) return;
    setEditing(pc.id);
    setEditRow({
      zone: pc.zone || '',
      price_per_minute: pc.price_per_minute != null ? String(pc.price_per_minute) : '5',
    });
  }

  function saveEdit() {
    if (!editing) return;
    const pc = computers.find((c) => c.id === editing);
    if (!pc) return;
    updateComputer(editing, {
      number: pc.number,
      status: pc.status,
      specs: pc.specs,
      zone: editRow.zone || undefined,
      price_per_minute: editRow.price_per_minute === '' ? undefined : Number(editRow.price_per_minute),
    })
      .then(() => { setEditing(null); load(); })
      .catch((e) => setError(e.message));
  }

  if (loading && !computers.length) {
    return <div className="tab-loading">Загрузка...</div>;
  }

  return (
    <div className="tab-page">
      <h1 className="tab-title">Прайс-лист</h1>
      {error && (
        <div className="tab-error" onClick={() => setError('')}>{error}</div>
      )}
      <p className="tab-desc">
        Тарифы по зонам/компьютерам. Деньги списываются с баланса посетителя за проведённое время.
      </p>
      <div className="card table-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ПК</th>
                <th>Зона</th>
                <th>₽/мин</th>
                <th>₽/час</th>
                {isOwner && <th></th>}
              </tr>
            </thead>
            <tbody>
              {computers.map((pc) => (
                <tr key={pc.id}>
                  <td><strong>№{pc.number}</strong></td>
                  <td>
                    {editing === pc.id ? (
                      <input
                        value={editRow.zone}
                        onChange={(e) => setEditRow((r) => ({ ...r, zone: e.target.value }))}
                        placeholder="Зона"
                        size={10}
                      />
                    ) : (
                      pc.zone || '—'
                    )}
                  </td>
                  <td>
                    {editing === pc.id ? (
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={editRow.price_per_minute}
                        onChange={(e) => setEditRow((r) => ({ ...r, price_per_minute: e.target.value }))}
                        size={5}
                      />
                    ) : (
                      Number(pc.price_per_minute || 0).toFixed(1)
                    )}
                  </td>
                  <td>{((pc.price_per_minute || 0) * 60).toFixed(0)}</td>
                  {isOwner && (
                    <td>
                      {editing === pc.id ? (
                        <>
                          <button type="button" className="small" onClick={saveEdit}>Сохранить</button>
                          <button type="button" className="secondary small" onClick={() => setEditing(null)}>Отмена</button>
                        </>
                      ) : (
                        <button type="button" className="secondary small" onClick={() => startEdit(pc)}>Изменить</button>
                      )}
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
