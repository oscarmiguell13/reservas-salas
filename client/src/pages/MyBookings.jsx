import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import { localDate, longDate, shortTime } from '../dates.js';
import RoomPlaque from '../components/RoomPlaque.jsx';

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    api
      .get('/bookings/me')
      .then((res) => setBookings(res.data))
      .catch((err) => setError(errorMessage(err, 'Não foi possível carregar as reservas')))
      .finally(() => setLoading(false));
  }, []);

  async function handleCancel(booking) {
    const ok = window.confirm(
      `Cancelar a reserva da ${booking.room_name} em ${longDate(booking.date)}?`
    );
    if (!ok) return;

    setError('');
    setMessage('');
    try {
      await api.patch(`/bookings/${booking.id}/cancel`);
      setBookings((prev) =>
        prev.map((b) => (b.id === booking.id ? { ...b, status: 'cancelled' } : b))
      );
      setMessage(`Reserva da ${booking.room_name} cancelada.`);
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível cancelar a reserva'));
    }
  }

  const today = localDate(0);
  const upcoming = bookings
    .filter((b) => b.status === 'active' && b.date >= today)
    .sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time));
  const history = bookings.filter((b) => !upcoming.includes(b));

  return (
    <main className="page">
      <section className="intro">
        <h1>As minhas reservas</h1>
        <Link to="/" className="btn btn-primary">
          Reservar outra sala
        </Link>
      </section>

      <div aria-live="polite">
        {message && <p className="alert alert-success">{message}</p>}
        {error && <p className="alert alert-error">{error}</p>}
      </div>

      {loading && <p className="status">A carregar reservas…</p>}

      {!loading && (
        <>
          <section aria-labelledby="upcoming-heading">
            <h2 id="upcoming-heading" className="section-title">
              Próximas
            </h2>
            {upcoming.length === 0 ? (
              <div className="empty">
                <p>Não tens nenhuma reserva marcada.</p>
                <Link to="/">Escolhe uma sala para estudar</Link>
              </div>
            ) : (
              <ul className="booking-list">
                {upcoming.map((b) => (
                  <li key={b.id} className="booking-row">
                    <RoomPlaque name={b.room_name} size="sm" />
                    <div className="booking-info">
                      <p className="booking-when">{longDate(b.date)}</p>
                      <p className="room-meta">
                        {shortTime(b.start_time)} às {shortTime(b.end_time)}, {b.room_name}
                        {b.floor ? `, ${b.floor}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => handleCancel(b)}
                      aria-label={`Cancelar reserva da ${b.room_name} em ${longDate(b.date)}`}
                    >
                      Cancelar reserva
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {history.length > 0 && (
            <section aria-labelledby="history-heading">
              <h2 id="history-heading" className="section-title">
                Anteriores e canceladas
              </h2>
              <ul className="booking-list booking-list-past">
                {history.map((b) => (
                  <li key={b.id} className="booking-row is-past">
                    <RoomPlaque name={b.room_name} size="sm" />
                    <div className="booking-info">
                      <p className="booking-when">{longDate(b.date)}</p>
                      <p className="room-meta">
                        {shortTime(b.start_time)} às {shortTime(b.end_time)}, {b.room_name}
                      </p>
                    </div>
                    <span className={`badge ${b.status === 'cancelled' ? 'badge-cancelled' : ''}`}>
                      {b.status === 'cancelled' ? 'Cancelada' : 'Concluída'}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  );
}
