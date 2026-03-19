import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { DashboardProvider } from './context/DashboardContext';
import Login from './pages/Login';
import AppLayout from './components/AppLayout';
import DashboardPage from './pages/DashboardPage';
import PCListPage from './pages/PCListPage';
import GuestsPage from './pages/GuestsPage';
import BookingCalendarPage from './pages/BookingCalendarPage';
import BookingListPage from './pages/BookingListPage';
import AnalyticsPage from './pages/AnalyticsPage';
import LogsPage from './pages/LogsPage';
import SettingsPage from './pages/SettingsPage';
import DiscountsPage from './pages/DiscountsPage';
import PackagesPage from './pages/PackagesPage';
import BlacklistPage from './pages/BlacklistPage';
import RevenueTab from './pages/RevenueTab';
import ChartTab from './pages/ChartTab';
import ShiftsTab from './pages/ShiftsTab';
import ComputersTab from './pages/ComputersTab';
import WorkersTab from './pages/WorkersTab';
import ClientsTab from './pages/ClientsTab';
import PricesTab from './pages/PricesTab';
import StatsTab from './pages/StatsTab';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ padding: 48, textAlign: 'center' }}>Загрузка...</div>;
  if (!user) return <Navigate to="/login" state={{ from: { pathname: '/' } }} replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardProvider>
              <AppLayout />
            </DashboardProvider>
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="computers" element={<PCListPage />} />
        <Route path="clients" element={<GuestsPage />} />
        <Route path="clients/full" element={<ClientsTab />} />
        <Route path="booking/calendar" element={<BookingCalendarPage />} />
        <Route path="booking/list" element={<BookingListPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="logs" element={<LogsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="discounts" element={<DiscountsPage />} />
        <Route path="packages" element={<PackagesPage />} />
        <Route path="blacklist" element={<BlacklistPage />} />
        <Route path="revenue" element={<RevenueTab />} />
        <Route path="chart" element={<ChartTab />} />
        <Route path="shifts" element={<ShiftsTab />} />
        <Route path="computers/edit" element={<ComputersTab />} />
        <Route path="workers" element={<WorkersTab />} />
        <Route path="prices" element={<PricesTab />} />
        <Route path="stats" element={<StatsTab />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

