import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api.js';
import { localDate, longDate, shortTime } from '../dates.js';
import RoomForm from '../components/RoomForm.jsx';
import RoomPlaque from '../components/RoomPlaque.jsx';

export default function Admin() {
  const [tab, setTab] = useState('rooms');

  return (
    <main className="page">
      <section className="intro">
        <h1>Administração</h1>
      </section>

      <nav className="tabs" aria-label="Secções da administração">
        <button
          type="button"
          aria-pressed={tab === 'rooms'}
          className={`tab ${tab === 'rooms' ? 'is-active' : ''}`}
          onClick={() => setTab('rooms')}
        >
          Salas
        </button>
        <button
          type="button"
          aria-pressed={tab === 'bookings'}
          className={`tab ${tab === 'bookings' ? 'is-active' : ''}`}
          onClick={() => setTab('bookings')}
        >
          Reservas
        </button>
      </nav>

      {tab === 'rooms' ? <RoomsAdmin /> : <BookingsAdmin />}
    </main>
  );
}

/* ---------- Gestão de salas ---------- */
function RoomsAdmin() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [showNew, setShowNew] = useState(false);

  async function loadRooms() {
    try {
      const { data } = await api.get('/rooms/all');
      setRooms(data);
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível carregar as salas'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRooms();
  }, []);

  async function createRoom(values) {
    try {
      await api.post('/rooms', values);
    } catch (err) {
      throw new Error(errorMessage(err, 'Não foi possível criar a sala'));
    }
    setMessage(`${values.name} criada.`);
    setShowNew(false);
    loadRooms();
  }

  async function updateRoom(room, values) {
    try {
      await api.put(`/rooms/${room.id}`, { ...values, active: Boolean(room.active) });
    } catch (err) {
      throw new Error(errorMessage(err, 'Não foi possível guardar a sala'));
    }
    setMessage(`${values.name} atualizada.`);
    setEditingId(null);
    loadRooms();
  }

  async function toggleActive(room) {
    setError('');
    setMessage('');
    try {
      await api.put(`/rooms/${room.id}`, {
        name: room.name,
        floor: room.floor,
        capacity: room.capacity,
        equipment: room.equipment,
        active: !room.active,
      });
      setMessage(
        room.active
          ? `${room.name} desativada. Já não aparece aos estudantes.`
          : `${room.name} ativada. Já aparece aos estudantes.`
      );
      loadRooms();
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível alterar a sala'));
    }
  }

  return (
    <div className="admin-section">
      <div className="admin-toolbar">
        <p className="room-meta">
          {rooms.length} {rooms.length === 1 ? 'sala' : 'salas'},{' '}
          {rooms.filter((r) => r.active).length} ativas
        </p>
        {!showNew && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setShowNew(true);
              setEditingId(null);
              setMessage('');
            }}
          >
            Adicionar sala
          </button>
        )}
      </div>

      <div aria-live="polite">
        {message && <p className="alert alert-success">{message}</p>}
        {error && <p className="alert alert-error">{error}</p>}
      </div>

      {showNew && (
        <section className="panel" aria-labelledby="new-room-heading">
          <h2 id="new-room-heading" className="section-title">
            Nova sala
          </h2>
          <RoomForm
            submitLabel="Criar sala"
            onSubmit={createRoom}
            onCancel={() => setShowNew(false)}
          />
        </section>
      )}

      {loading ? (
        <p className="status">A carregar salas…</p>
      ) : (
        <ul className="admin-rooms">
          {rooms.map((room) => (
            <li key={room.id} className={`admin-room ${room.active ? '' : 'is-inactive'}`}>
              {editingId === room.id ? (
                <section className="panel" aria-label={`Editar ${room.name}`}>
                  <RoomForm
                    initial={room}
                    submitLabel="Guardar alterações"
                    onSubmit={(values) => updateRoom(room, values)}
                    onCancel={() => setEditingId(null)}
                  />
                </section>
              ) : (
                <div className="admin-room-row">
                  <RoomPlaque name={room.name} size="sm" />
                  <div>
                    <p className="booking-when">
                      {room.name}
                      {!room.active && <span className="badge badge-off">Desativada</span>}
                    </p>
                    <p className="room-meta">
                      {room.floor ? `${room.floor}, ` : ''}até {room.capacity} pessoas
                      {room.equipment ? `. ${room.equipment}` : ''}
                    </p>
                  </div>
                  <div className="admin-room-actions">
                    <button
                      type="button"
                      className="btn btn-quiet"
                      onClick={() => {
                        setEditingId(room.id);
                        setShowNew(false);
                        setMessage('');
                      }}
                      aria-label={`Editar ${room.name}`}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className={`btn ${room.active ? 'btn-danger' : 'btn-primary'}`}
                      onClick={() => toggleActive(room)}
                      aria-label={`${room.active ? 'Desativar' : 'Ativar'} ${room.name}`}
                    >
                      {room.active ? 'Desativar' : 'Ativar'}
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- Todas as reservas ---------- */
function BookingsAdmin() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [filter, setFilter] = useState('upcoming');
  const [search, setSearch] = useState('');
  const today = localDate(0);

  useEffect(() => {
    api
      .get('/bookings')
      .then((res) => setBookings(res.data))
      .catch((err) => setError(errorMessage(err, 'Não foi possível carregar as reservas')))
      .finally(() => setLoading(false));
  }, []);

  async function handleCancel(b) {
    const ok = window.confirm(
      `Cancelar a reserva de ${b.user_name} na ${b.room_name} em ${longDate(b.date)}?`
    );
    if (!ok) return;

    setError('');
    setMessage('');
    try {
      await api.patch(`/bookings/${b.id}/cancel`);
      setBookings((prev) =>
        prev.map((x) => (x.id === b.id ? { ...x, status: 'cancelled' } : x))
      );
      setMessage(`Reserva de ${b.user_name} cancelada.`);
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível cancelar a reserva'));
    }
  }

  const term = search.trim().toLowerCase();
  const visible = bookings
    .filter((b) => {
      if (filter === 'upcoming') return b.status === 'active' && b.date >= today;
      if (filter === 'cancelled') return b.status === 'cancelled';
      return true;
    })
    .filter(
      (b) =>
        !term ||
        b.user_name.toLowerCase().includes(term) ||
        b.user_email.toLowerCase().includes(term) ||
        b.room_name.toLowerCase().includes(term)
    );

  if (filter === 'upcoming') {
    visible.sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time));
  }

  return (
    <div className="admin-section">
      <div className="admin-toolbar">
        <fieldset className="pill-group">
          <legend className="visually-hidden">Mostrar</legend>
          <div className="pills">
            {[
              { value: 'upcoming', label: 'Próximas' },
              { value: 'all', label: 'Todas' },
              { value: 'cancelled', label: 'Canceladas' },
            ].map((opt) => (
              <label key={opt.value} className="pill">
                <input
                  type="radio"
                  name="booking-filter"
                  value={opt.value}
                  checked={filter === opt.value}
                  onChange={() => setFilter(opt.value)}
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="field field-search">
          <label htmlFor="booking-search" className="visually-hidden">
            Procurar por estudante ou sala
          </label>
          <input
            id="booking-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Procurar estudante ou sala"
          />
        </div>
      </div>

      <div aria-live="polite">
        {message && <p className="alert alert-success">{message}</p>}
        {error && <p className="alert alert-error">{error}</p>}
      </div>

      {loading ? (
        <p className="status">A carregar reservas…</p>
      ) : visible.length === 0 ? (
        <div className="empty">
          <p>Não há reservas para mostrar com estes filtros.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="admin-table">
            <caption className="visually-hidden">Reservas</caption>
            <thead>
              <tr>
                <th scope="col">Dia</th>
                <th scope="col">Horário</th>
                <th scope="col">Sala</th>
                <th scope="col">Estudante</th>
                <th scope="col">Estado</th>
                <th scope="col">
                  <span className="visually-hidden">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((b) => {
                const canCancel = b.status === 'active' && b.date >= today;
                return (
                  <tr key={b.id}>
                    <td className="cell-date">{longDate(b.date)}</td>
                    <td>
                      {shortTime(b.start_time)} às {shortTime(b.end_time)}
                    </td>
                    <td>{b.room_name}</td>
                    <td>
                      <span className="cell-strong">{b.user_name}</span>
                      <span className="cell-sub">{b.user_email}</span>
                    </td>
                    <td>
                      {b.status === 'cancelled' ? (
                        <span className="badge badge-cancelled">Cancelada</span>
                      ) : b.date < today ? (
                        <span className="badge">Concluída</span>
                      ) : (
                        <span className="badge badge-active">Marcada</span>
                      )}
                    </td>
                    <td>
                      {canCancel && (
                        <button
                          type="button"
                          className="btn btn-danger btn-small"
                          onClick={() => handleCancel(b)}
                          aria-label={`Cancelar reserva de ${b.user_name} na ${b.room_name}`}
                        >
                          Cancelar
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
