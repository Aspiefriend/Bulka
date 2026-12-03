export function toJsDate(value) {
  if (!value) return null;

  if (typeof value.toDate === 'function') return value.toDate();

  if (
    typeof value === 'object' &&
    ('seconds' in value || '_seconds' in value)
  ) {
    const secs = value.seconds ?? value._seconds;
    const nanos = value.nanoseconds ?? value._nanoseconds ?? 0;
    return new Date(secs * 1000 + Math.floor(nanos / 1_000_000));
  }

  if (typeof value === 'number') return new Date(value);

  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDateTime(value) {
  const d = toJsDate(value);
  if (!d) return '—';
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTime(value) {
  const d = toJsDate(value);
  if (!d) return '—';
  return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}
