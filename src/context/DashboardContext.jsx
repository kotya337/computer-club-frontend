import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  fetchRevenue,
  fetchRevenueSummary,
  fetchShifts,
} from '../api';
import { useAuth } from './AuthContext';

function getMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return {
    from: start.toISOString().slice(0, 10),
    to: now.toISOString().slice(0, 10),
  };
}

const DashboardContext = createContext(null);

export function DashboardProvider({ children }) {
  const [revenue, setRevenue] = useState([]);
  const [summary, setSummary] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { from, to } = getMonthRange();
  const { isOwner } = useAuth();

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    const promises = [
      fetchRevenue({ from, to }),
      isOwner ? fetchRevenueSummary({ from, to }) : Promise.resolve([]),
      fetchShifts({ from, to }),
    ];
    Promise.all(promises)
      .then(([rev, sum, sh]) => {
        setRevenue(rev);
        setSummary(sum);
        setShifts(sh);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [from, to, isOwner]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000); // авто-обновление данных
    return () => clearInterval(t);
  }, [load]);

  const totalRevenue = revenue.reduce((s, r) => s + r.amount, 0);

  return (
    <DashboardContext.Provider
      value={{
        revenue,
        summary,
        shifts,
        loading,
        error,
        setError,
        load,
        totalRevenue,
        dateRange: { from, to },
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard only inside DashboardProvider');
  return ctx;
}
