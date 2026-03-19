import React from 'react';
import { Link } from 'react-router-dom';
import { useDashboard } from '../context/DashboardContext';
import './Overview.css';

export default function Overview() {
  const { revenue, shifts, loading, totalRevenue, error } = useDashboard();

  if (loading && !revenue.length) {
    return <div className="tab-loading">Загрузка...</div>;
  }

  const recentRevenue = revenue.slice(0, 5);
  const recentShifts = shifts.slice(0, 5);

  return (
    <div className="tab-page">
      <h1 className="tab-title">Сводка</h1>
      <div className="overview-cards">
        <div className="overview-card card">
          <div className="overview-card-value">{totalRevenue.toLocaleString('ru-RU')} ₽</div>
          <div className="overview-card-label">Выручка за период</div>
          <Link to="/revenue" className="overview-card-link">Подробнее →</Link>
        </div>
        <div className="overview-card card">
          <div className="overview-card-value">{revenue.length}</div>
          <div className="overview-card-label">Записей о доходах</div>
          <Link to="/revenue" className="overview-card-link">К выручке →</Link>
        </div>
        <div className="overview-card card">
          <div className="overview-card-value">{shifts.length}</div>
          <div className="overview-card-label">Смен в расписании</div>
          <Link to="/shifts" className="overview-card-link">К сменам →</Link>
        </div>
      </div>
      <div className="overview-tables">
        <div className="card overview-block">
          <h2>Последние поступления</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Сумма</th>
                  <th>Описание</th>
                </tr>
              </thead>
              <tbody>
                {recentRevenue.length ? recentRevenue.map((r) => (
                  <tr key={r.id}>
                    <td>{r.date}</td>
                    <td>{Number(r.amount).toLocaleString('ru-RU')} ₽</td>
                    <td>{r.description || '—'}</td>
                  </tr>
                )) : (
                  <tr><td colSpan="3">Нет данных</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card overview-block">
          <h2>Ближайшие смены</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Сотрудник</th>
                  <th>Дата</th>
                  <th>Время</th>
                </tr>
              </thead>
              <tbody>
                {recentShifts.length ? recentShifts.map((s) => (
                  <tr key={s.id}>
                    <td>{s.worker_name}</td>
                    <td>{s.date}</td>
                    <td>{s.start_time} – {s.end_time}</td>
                  </tr>
                )) : (
                  <tr><td colSpan="3">Нет данных</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
