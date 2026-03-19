import React from 'react';
import { useLocation } from 'react-router-dom';

const pathNames = {
  '': 'Dashboard',
  'computers': 'Список ПК',
  'clients': 'Список гостей',
  'discounts': 'Скидки',
  'packages': 'Пакеты',
  'blacklist': 'Чёрный список',
  'booking': 'Бронирование',
  'calendar': 'Календарь',
  'list': 'Список бронирований',
  'analytics': 'Аналитика',
  'logs': 'Логи и контроль',
  'settings': 'Настройки',
  'revenue': 'Выручка',
  'chart': 'График дохода',
  'shifts': 'Смены',
  'workers': 'Работники',
  'prices': 'Прайс-лист',
  'stats': 'Статистика',
};

export default function Breadcrumb() {
  const loc = useLocation();
  const path = loc.pathname.replace(/^\//, '').split('/').filter(Boolean);
  const crumbs = path.map((p, i) => pathNames[p] || p);
  const title = crumbs[crumbs.length - 1] || 'Dashboard';
  const breadcrumbText = crumbs.length ? crumbs.join(' > ') : 'Dashboard';

  return (
    <>
      <p className="nexus-breadcrumb">{breadcrumbText}</p>
      <h1 className="nexus-page-title">{title}</h1>
    </>
  );
}
