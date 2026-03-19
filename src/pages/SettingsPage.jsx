import React from 'react';
import { Link } from 'react-router-dom';
import './SettingsPage.css';

export default function SettingsPage() {
  return (
    <div className="nexus-content">
      <p className="nexus-breadcrumb">Настройки</p>
      <h1 className="nexus-page-title">Администрирование</h1>
      <div className="settings-grid">
        <Link to="/workers" className="settings-tile">
          <span className="settings-tile-icon">👤</span>
          <span className="settings-tile-label">Работники</span>
        </Link>
        <Link to="/prices" className="settings-tile">
          <span className="settings-tile-icon">📋</span>
          <span className="settings-tile-label">Тарифы и зоны</span>
        </Link>
        <Link to="/discounts" className="settings-tile">
          <span className="settings-tile-icon">🏷️</span>
          <span className="settings-tile-label">Скидки</span>
        </Link>
        <Link to="/packages" className="settings-tile">
          <span className="settings-tile-icon">🎟️</span>
          <span className="settings-tile-label">Пакеты</span>
        </Link>
        <Link to="/computers/edit" className="settings-tile">
          <span className="settings-tile-icon">🖥️</span>
          <span className="settings-tile-label">Параметры ПК</span>
        </Link>
        <Link to="/revenue" className="settings-tile">
          <span className="settings-tile-icon">💰</span>
          <span className="settings-tile-label">Доходы</span>
        </Link>
        <Link to="/shifts" className="settings-tile">
          <span className="settings-tile-icon">📅</span>
          <span className="settings-tile-label">Смены</span>
        </Link>
      </div>
    </div>
  );
}
