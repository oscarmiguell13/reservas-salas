import { toMinutes } from '../dates.js';

const OPEN = 8 * 60;
const CLOSE = 20 * 60;
const SPAN = CLOSE - OPEN;

function percent(minutes) {
  return ((Math.min(Math.max(minutes, OPEN), CLOSE) - OPEN) / SPAN) * 100;
}

// Faixa com a ocupação de uma sala ao longo do dia (08:00–20:00)
export default function DayStrip({ booked, isToday = true }) {
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const pastWidth = isToday ? percent(nowMinutes) : 0;

  // Horas inteiras ainda livres, para o resumo em texto
  const startHour = isToday ? Math.max(8, now.getHours() + 1) : 8;
  let freeHours = 0;
  for (let h = startHour; h < 20; h++) {
    const s = h * 60;
    const taken = booked.some(
      (b) => toMinutes(b.start_time) < s + 60 && toMinutes(b.end_time) > s
    );
    if (!taken) freeHours++;
  }

  const summary =
    freeHours === 0
      ? 'Sem horas livres hoje'
      : `${freeHours} ${freeHours === 1 ? 'hora livre' : 'horas livres'} hoje`;

  return (
    <div className="daystrip">
      <p className={`daystrip-summary ${freeHours === 0 ? 'is-full' : ''}`}>{summary}</p>
      <div className="daystrip-track" aria-hidden="true">
        {pastWidth > 0 && <div className="daystrip-past" style={{ width: `${pastWidth}%` }} />}
        {booked.map((b) => {
          const left = percent(toMinutes(b.start_time));
          const width = percent(toMinutes(b.end_time)) - left;
          return (
            <div
              key={`${b.start_time}-${b.end_time}`}
              className="daystrip-busy"
              style={{ left: `${left}%`, width: `${width}%` }}
            />
          );
        })}
      </div>
      <div className="daystrip-scale" aria-hidden="true">
        <span>08h</span>
        <span>14h</span>
        <span>20h</span>
      </div>
    </div>
  );
}
