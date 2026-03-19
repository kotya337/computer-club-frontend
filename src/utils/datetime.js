function parseDateLike(value) {
  if (!value) return null;
  const raw = String(value).trim();
  if (!raw) return null;

  // SQLite datetime('now') usually returns "YYYY-MM-DD HH:mm:ss".
  // Convert to a local datetime-compatible string.
  const normalized = raw.includes(' ') ? raw.replace(' ', 'T') : raw;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatLocalTime(value) {
  const d = parseDateLike(value);
  if (!d) return '';
  return d.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatLocalDateTime(value) {
  const d = parseDateLike(value);
  if (!d) return '';
  return d.toLocaleString('ru-RU', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}
