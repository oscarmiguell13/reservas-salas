import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import { localDate, longDate } from '../dates.js';
import RoomPlaque from '../components/RoomPlaque.jsx';
import DayStrip from '../components/DayStrip.jsx';

const CAPACITY_OPTIONS = [
  { value: 1, label: 'Qualquer' },
  { value: 2, label: '2+' },
  { value: 4, label: '4+' },
  { value: 6, label: '6+' },
  { value: 8, label: '8+' },
];

export default function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [bookedToday, setBookedToday] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [minCapacity, setMinCapacity] = useState(1);
  const today = localDate(0);

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get('/rooms');
        setRooms(data);

        // Ocupação de hoje de cada sala, para a faixa do dia
        const results = await Promise.all(
          data.map((room) =>
            api.get(`/rooms/${room.id}/bookings`, { params: { date: today } })
          )
        );
        const byRoom = {};
        data.forEach((room, i) => {
          byRoom[room.id] = results[i].data.booked;
        });
        setBookedToday(byRoom);
      } catch (err) {
        setError(errorMessage(err, 'Não foi possível carregar as salas'));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [today]);

  const visibleRooms = rooms.filter((room) => room.capacity >= minCapacity);

  return (
    <main className="page">
      <section className="intro">
        <div>
          <h1>Encontra um sítio para estudar</h1>
          <p className="intro-date">Hoje é {longDate(today)}</p>
        </div>

        <fieldset className="pill-group">
          <legend>Quantas pessoas?</legend>
          <div className="pills">
            {CAPACITY_OPTIONS.map((opt) => (
              <label key={opt.value} className="pill">
                <input
                  type="radio"
                  name="capacity"
                  value={opt.value}
                  checked={minCapacity === opt.value}
                  onChange={() => setMinCapacity(opt.value)}
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      {loading && <p className="status">A carregar salas…</p>}
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && visibleRooms.length === 0 && (
        <p className="status">
          Nenhuma sala tem lugar para {minCapacity} pessoas. Escolhe um número mais pequeno.
        </p>
      )}

      <ul className="room-list">
        {visibleRooms.map((room) => (
          <li key={room.id} className="room-row">
            <RoomPlaque name={room.name} />

            <div className="room-details">
              <h2 className="room-name">{room.name}</h2>
              <p className="room-meta">
                {room.floor}, até {room.capacity} pessoas
              </p>
              {room.equipment && (
                <ul className="tags" aria-label="Equipamento">
                  {room.equipment.split(',').map((item) => (
                    <li key={item} className="tag">
                      {item.trim()}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <DayStrip booked={bookedToday[room.id] ?? []} />

            <Link
              to={`/salas/${room.id}`}
              className="btn btn-primary room-action"
              aria-label={`Reservar a ${room.name}`}
            >
              Reservar
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
