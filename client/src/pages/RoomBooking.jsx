import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import { hourLabel, localDate, longDate, toMinutes } from '../dates.js';
import RoomPlaque from '../components/RoomPlaque.jsx';

const OPENING_HOUR = 8;
const CLOSING_HOUR = 20;
const MAX_HOURS = 2;
const DAYS_AHEAD = 7;

const HOURS = Array.from(
  { length: CLOSING_HOUR - OPENING_HOUR },
  (_, i) => OPENING_HOUR + i
);
const DATES = Array.from({ length: DAYS_AHEAD + 1 }, (_, i) => localDate(i));

function dayParts(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return {
    weekday: date.toLocaleDateString('pt-PT', { weekday: 'short' }).replace('.', ''),
    day: d,
    month: date.toLocaleDateString('pt-PT', { month: 'short' }).replace('.', ''),
  };
}

export default function RoomBooking() {
  const { id } = useParams();
  const [room, setRoom] = useState(null);
  const [date, setDate] = useState(DATES[0]);
  const [booked, setBooked] = useState([]);
  const [selection, setSelection] = useState(null); // { start: 10, end: 12 }
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(null);

  useEffect(() => {
    api
      .get('/rooms')
      .then((res) => setRoom(res.data.find((r) => String(r.id) === id) ?? null))
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  useEffect(() => {
    setLoading(true);
    setSelection(null);
    api
      .get(`/rooms/${id}/bookings`, { params: { date } })
      .then((res) => setBooked(res.data.booked))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, date]);

  function isBooked(hour) {
    const start = hour * 60;
    return booked.some(
      (b) => toMinutes(b.start_time) < start + 60 && toMinutes(b.end_time) > start
    );
  }

  function isPast(hour) {
    return date === DATES[0] && hour < new Date().getHours() + 1;
  }

  function slotState(hour) {
    if (selection && hour >= selection.start && hour < selection.end) return 'selected';
    if (isBooked(hour)) return 'booked';
    if (isPast(hour)) return 'past';
    return 'free';
  }

  // Clicar numa hora seleciona-a; clicar na hora vizinha alarga para 2 horas
  function handleSlotClick(hour) {
    setConfirmed(null);
    setError('');

    if (!selection) {
      setSelection({ start: hour, end: hour + 1 });
      return;
    }
    const length = selection.end - selection.start;
    if (length === 1 && hour === selection.start) {
      setSelection(null);
    } else if (length < MAX_HOURS && hour === selection.end) {
      setSelection({ start: selection.start, end: hour + 1 });
    } else if (length < MAX_HOURS && hour === selection.start - 1) {
      setSelection({ start: hour, end: selection.end });
    } else {
      setSelection({ start: hour, end: hour + 1 });
    }
  }

  function changeDate(d) {
    setDate(d);
    setConfirmed(null);
    setError('');
  }

  async function handleConfirm() {
    setSubmitting(true);
    setError('');
    const startTime = hourLabel(selection.start);
    const endTime = hourLabel(selection.end);
    try {
      await api.post('/bookings', { roomId: Number(id), date, startTime, endTime });
      setConfirmed({ date, startTime, endTime });
      setBooked((prev) => [...prev, { start_time: startTime, end_time: endTime }]);
      setSelection(null);
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível fazer a reserva'));
    } finally {
      setSubmitting(false);
    }
  }

  const stateText = {
    free: 'Livre',
    selected: 'A tua escolha',
    booked: 'Ocupado',
    past: 'Já passou',
  };

  const hours = selection ? selection.end - selection.start : 0;

  return (
    <main className="page">
      <Link to="/" className="back-link">
        Todas as salas
      </Link>

      <section className="room-hero">
        {room && <RoomPlaque name={room.name} size="lg" />}
        <div>
          <h1>{room ? room.name : 'Sala'}</h1>
          {room && (
            <p className="room-meta">
              {room.floor}, até {room.capacity} pessoas
              {room.equipment ? `. Tem ${room.equipment.toLowerCase()}.` : ''}
            </p>
          )}
        </div>
      </section>

      <div className="day-tabs" role="group" aria-label="Escolhe o dia">
        {DATES.map((d, i) => {
          const p = dayParts(d);
          return (
            <button
              key={d}
              type="button"
              className={`day-tab ${d === date ? 'is-active' : ''}`}
              aria-pressed={d === date}
              aria-label={longDate(d)}
              onClick={() => changeDate(d)}
            >
              <span className="day-tab-weekday">{i === 0 ? 'Hoje' : p.weekday}</span>
              <span className="day-tab-day">{p.day}</span>
              <span className="day-tab-month">{p.month}</span>
            </button>
          );
        })}
      </div>

      <div className="booking-layout">
        <section aria-labelledby="timetable-heading">
          <h2 id="timetable-heading" className="visually-hidden">
            Horário de {longDate(date)}
          </h2>

          {loading ? (
            <p className="status">A carregar horários…</p>
          ) : (
            <ol className="timetable">
              {HOURS.map((hour) => {
                const state = slotState(hour);
                const range = `${hourLabel(hour)} às ${hourLabel(hour + 1)}`;
                return (
                  <li key={hour}>
                    <button
                      type="button"
                      className={`slot slot-${state}`}
                      disabled={state === 'booked' || state === 'past'}
                      aria-pressed={state === 'selected'}
                      aria-label={`${range}, ${stateText[state]}`}
                      onClick={() => handleSlotClick(hour)}
                    >
                      <span className="slot-hour">{hourLabel(hour)}</span>
                      <span className="slot-state">{stateText[state]}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <aside className="summary" aria-live="polite">
          {confirmed ? (
            <div className="summary-done">
              <h2>Reserva feita</h2>
              <p>
                {room?.name}, {longDate(confirmed.date)}, das {confirmed.startTime} às{' '}
                {confirmed.endTime}.
              </p>
              <Link to="/reservas" className="btn btn-primary btn-block">
                Ver as minhas reservas
              </Link>
            </div>
          ) : selection ? (
            <div>
              <h2>A tua reserva</h2>
              <dl className="summary-list">
                <div>
                  <dt>Sala</dt>
                  <dd>{room?.name}</dd>
                </div>
                <div>
                  <dt>Dia</dt>
                  <dd>{longDate(date)}</dd>
                </div>
                <div>
                  <dt>Horário</dt>
                  <dd>
                    {hourLabel(selection.start)} às {hourLabel(selection.end)} ({hours}{' '}
                    {hours === 1 ? 'hora' : 'horas'})
                  </dd>
                </div>
              </dl>
              {hours < MAX_HOURS && (
                <p className="summary-hint">Precisas de mais tempo? Escolhe também a hora seguinte.</p>
              )}
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={handleConfirm}
                disabled={submitting}
              >
                {submitting
                  ? 'A reservar…'
                  : `Reservar das ${hourLabel(selection.start)} às ${hourLabel(selection.end)}`}
              </button>
            </div>
          ) : (
            <div>
              <h2>Escolhe um horário</h2>
              <p className="summary-hint">
                Toca numa hora livre. Para estudar 2 horas, escolhe também a hora seguinte.
              </p>
            </div>
          )}

          {error && (
            <p className="alert alert-error" role="alert">
              {error}
            </p>
          )}
        </aside>
      </div>
    </main>
  );
}
