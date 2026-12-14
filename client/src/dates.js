// Data local no formato AAAA-MM-DD (hoje + n dias)
export function localDate(daysFromToday = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return d.toLocaleDateString('sv-SE');
}

// "2026-12-15" -> objeto Date à meia-noite local (sem problemas de fuso horário)
function parseDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// "2026-12-15" -> "ter., 15 dez."
export function shortDate(dateStr) {
  return parseDate(dateStr).toLocaleDateString('pt-PT', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

// "2026-12-15" -> "terça-feira, 15 de dezembro"
export function longDate(dateStr) {
  return parseDate(dateStr).toLocaleDateString('pt-PT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

// "10:00:00" -> "10:00"
export function shortTime(timeStr) {
  return timeStr.slice(0, 5);
}

// "10:30" -> 630
export function toMinutes(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

// 9 -> "09:00"
export function hourLabel(hour) {
  return `${String(hour).padStart(2, '0')}:00`;
}
