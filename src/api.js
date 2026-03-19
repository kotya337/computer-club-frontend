const API = '/api';

function getToken() {
  return localStorage.getItem('token');
}

function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.dispatchEvent(new CustomEvent('auth:logout'));
}

function checkResponse(res) {
  if (res.status === 401) {
    clearAuth();
    throw new Error('Сессия истекла. Войдите снова.');
  }
}

async function apiFetch(url, options = {}) {
  try {
    return await fetch(url, options);
  } catch (e) {
    if (e.name === 'TypeError' && e.message.includes('fetch')) {
      throw new Error('Сервер недоступен. Запустите бэкенд: в папке backend выполните npm run dev');
    }
    throw e;
  }
}

export async function login(login, password) {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Ошибка входа');
  return data;
}

export async function fetchRevenue(params = {}) {
  const q = new URLSearchParams(params).toString();
  const res = await apiFetch(`${API}/revenue?${q}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось загрузить выручку');
  return res.json();
}

export async function fetchRevenueSummary(params = {}) {
  const q = new URLSearchParams(params).toString();
  const res = await apiFetch(`${API}/revenue/summary?${q}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось загрузить сводку');
  return res.json();
}

export async function fetchRevenueStats(hours = 24) {
  const res = await apiFetch(`${API}/revenue/stats?hours=${hours}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось загрузить статистику');
  return res.json();
}

export async function fetchRevenueByHour(hours = 24) {
  const res = await apiFetch(`${API}/revenue/by-hour?hours=${hours}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось загрузить данные по часам');
  return res.json();
}

export async function addRevenue(record) {
  const res = await apiFetch(`${API}/revenue`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(record),
  });
  checkResponse(res);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Ошибка добавления');
  return data;
}

export async function deleteRevenue(id) {
  const res = await apiFetch(`${API}/revenue/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось удалить');
  return res.json();
}

export async function fetchShifts(params = {}) {
  const q = new URLSearchParams(params).toString();
  const res = await apiFetch(`${API}/shifts?${q}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось загрузить смены');
  return res.json();
}

export async function addShift(shift) {
  const res = await apiFetch(`${API}/shifts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(shift),
  });
  checkResponse(res);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Ошибка добавления смены');
  return data;
}

export async function updateShift(id, shift) {
  const res = await apiFetch(`${API}/shifts/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(shift),
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Ошибка обновления смены');
  return res.json();
}

export async function deleteShift(id) {
  const res = await apiFetch(`${API}/shifts/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось удалить смену');
  return res.json();
}

// Компьютеры
export async function fetchComputers() {
  const res = await apiFetch(`${API}/computers`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось загрузить компьютеры');
  return res.json();
}

export async function addComputer(data) {
  const res = await apiFetch(`${API}/computers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });
  checkResponse(res);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Ошибка добавления');
  return out;
}

export async function updateComputer(id, data) {
  const res = await apiFetch(`${API}/computers/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Ошибка обновления');
  return res.json();
}

export async function deleteComputer(id) {
  const res = await apiFetch(`${API}/computers/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось удалить');
  return res.json();
}

export async function startSession(computerId, clientId) {
  const res = await apiFetch(`${API}/computers/${computerId}/start-session`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({ client_id: clientId }),
  });
  checkResponse(res);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Ошибка открытия сессии');
  return data;
}

export async function endSession(computerId) {
  const res = await apiFetch(`${API}/computers/${computerId}/end-session`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Ошибка завершения сессии');
  return data;
}

// Работники
export async function fetchWorkers() {
  const res = await apiFetch(`${API}/workers`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось загрузить работников');
  return res.json();
}

export async function addWorker(data) {
  const res = await apiFetch(`${API}/workers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });
  checkResponse(res);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Ошибка добавления');
  return out;
}

export async function updateWorker(id, data) {
  const res = await apiFetch(`${API}/workers/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Ошибка обновления');
  return res.json();
}

export async function deleteWorker(id) {
  const res = await apiFetch(`${API}/workers/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось удалить');
  return res.json();
}

// Клиенты
export async function fetchClients() {
  const res = await apiFetch(`${API}/clients`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось загрузить клиентов');
  return res.json();
}

export async function addClient(data) {
  const res = await apiFetch(`${API}/clients`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });
  checkResponse(res);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Ошибка добавления');
  return out;
}

export async function updateClient(id, data) {
  const res = await apiFetch(`${API}/clients/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Ошибка обновления');
  return res.json();
}

export async function deleteClient(id) {
  const res = await apiFetch(`${API}/clients/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось удалить');
  return res.json();
}

// Бронирования
export async function fetchBookings(date) {
  const url = date ? `${API}/bookings?date=${encodeURIComponent(date)}` : `${API}/bookings`;
  const res = await apiFetch(url, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось загрузить брони');
  return res.json();
}

export async function addBooking(data) {
  const res = await apiFetch(`${API}/bookings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });
  checkResponse(res);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Ошибка создания брони');
  return out;
}

export async function deleteBooking(id) {
  const res = await apiFetch(`${API}/bookings/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Не удалось отменить бронь');
  return res.json();
}

// События / логи
export async function fetchEvents(limit = 50) {
  const res = await apiFetch(`${API}/events?limit=${limit}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось загрузить события');
  return res.json();
}

export async function fetchSessionStats(hours = 24) {
  const res = await apiFetch(`${API}/events/stats/sessions?hours=${hours}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось загрузить статистику сессий');
  return res.json();
}

// Скидки
export async function fetchDiscounts() {
  const res = await apiFetch(`${API}/discounts`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось загрузить скидки');
  return res.json();
}

export async function addDiscount(data) {
  const res = await apiFetch(`${API}/discounts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });
  checkResponse(res);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Ошибка добавления скидки');
  return out;
}

export async function updateDiscount(id, data) {
  const res = await apiFetch(`${API}/discounts/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });
  checkResponse(res);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Ошибка обновления скидки');
  return out;
}

export async function deleteDiscount(id) {
  const res = await apiFetch(`${API}/discounts/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Ошибка удаления скидки');
  return out;
}

// Пакеты
export async function fetchPackages() {
  const res = await apiFetch(`${API}/packages`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  if (!res.ok) throw new Error('Не удалось загрузить пакеты');
  return res.json();
}

export async function addPackage(data) {
  const res = await apiFetch(`${API}/packages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });
  checkResponse(res);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Ошибка добавления пакета');
  return out;
}

export async function updatePackage(id, data) {
  const res = await apiFetch(`${API}/packages/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });
  checkResponse(res);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Ошибка обновления пакета');
  return out;
}

export async function deletePackage(id) {
  const res = await apiFetch(`${API}/packages/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  checkResponse(res);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Ошибка удаления пакета');
  return out;
}

// Клиент: пополнение / покупка пакета
export async function topupClient(clientId, data) {
  const res = await apiFetch(`${API}/clients/${clientId}/topup`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });
  checkResponse(res);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Ошибка пополнения');
  return out;
}

export async function buyPackageForClient(clientId, packageId) {
  const res = await apiFetch(`${API}/clients/${clientId}/buy-package`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({ package_id: packageId }),
  });
  checkResponse(res);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Ошибка покупки пакета');
  return out;
}

export async function setClientBlacklisted(clientId, blacklisted, reason) {
  const res = await apiFetch(`${API}/clients/${clientId}/blacklist`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({ blacklisted: !!blacklisted, reason }),
  });
  checkResponse(res);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Ошибка изменения статуса');
  return out;
}
