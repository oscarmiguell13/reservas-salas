import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import {
  OPENING_TIME,
  CLOSING_TIME,
  MAX_DURATION_MINUTES,
  MAX_DAYS_AHEAD,
} from '../config.js';

const router = Router();

// Todas as rotas de reservas precisam de sessão iniciada
router.use(requireAuth);

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function toMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function localDate(daysFromToday = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return d.toLocaleDateString('sv-SE'); // formato AAAA-MM-DD
}

// Fazer uma reserva
router.post('/', async (req, res) => {
  const { roomId, date, startTime, endTime } = req.body;

  // Validações
  if (!roomId || !DATE_REGEX.test(date ?? '') ||
      !TIME_REGEX.test(startTime ?? '') || !TIME_REGEX.test(endTime ?? '')) {
    return res.status(400).json({ message: 'Dados da reserva inválidos' });
  }
  if (date < localDate(0) || date > localDate(MAX_DAYS_AHEAD)) {
    return res.status(400).json({
      message: `Só podes reservar de hoje até ${MAX_DAYS_AHEAD} dias à frente`,
    });
  }

  const start = toMinutes(startTime);
  const end = toMinutes(endTime);

  if (end <= start) {
    return res.status(400).json({ message: 'A hora de fim tem de ser depois da hora de início' });
  }
  if (end - start > MAX_DURATION_MINUTES) {
    return res.status(400).json({ message: 'Cada reserva pode ter no máximo 2 horas' });
  }
  if (start < toMinutes(OPENING_TIME) || end > toMinutes(CLOSING_TIME)) {
    return res.status(400).json({
      message: `As salas estão abertas das ${OPENING_TIME} às ${CLOSING_TIME}`,
    });
  }
  if (date === localDate(0)) {
    const now = new Date();
    if (start < now.getHours() * 60 + now.getMinutes()) {
      return res.status(400).json({ message: 'Não podes reservar um horário que já passou' });
    }
  }

  // Transação: impede que duas pessoas reservem o mesmo horário ao mesmo tempo
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rooms] = await conn.query(
      'SELECT id FROM rooms WHERE id = ? AND active = TRUE FOR UPDATE',
      [roomId]
    );
    if (rooms.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Sala não encontrada' });
    }

    // Há sobreposição se a reserva existente começa antes de a nova acabar
    // e acaba depois de a nova começar
    const [roomClash] = await conn.query(
      `SELECT id FROM bookings
       WHERE room_id = ? AND date = ? AND status = 'active'
         AND start_time < ? AND end_time > ?`,
      [roomId, date, endTime, startTime]
    );
    if (roomClash.length > 0) {
      await conn.rollback();
      return res.status(409).json({ message: 'Esta sala já está reservada nesse horário' });
    }

    const [userClash] = await conn.query(
      `SELECT id FROM bookings
       WHERE user_id = ? AND date = ? AND status = 'active'
         AND start_time < ? AND end_time > ?`,
      [req.user.id, date, endTime, startTime]
    );
    if (userClash.length > 0) {
      await conn.rollback();
      return res.status(409).json({ message: 'Já tens outra reserva nesse horário' });
    }

    const [result] = await conn.query(
      `INSERT INTO bookings (user_id, room_id, date, start_time, end_time)
       VALUES (?, ?, ?, ?, ?)`,
      [req.user.id, roomId, date, startTime, endTime]
    );

    await conn.commit();
    res.status(201).json({
      id: result.insertId, roomId, date, startTime, endTime, status: 'active',
    });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Erro ao criar a reserva' });
  } finally {
    conn.release();
  }
});

// [Admin] Todas as reservas
router.get('/', requireAdmin, async (req, res) => {
  try {
    const [bookings] = await pool.query(
      `SELECT b.id, b.date, b.start_time, b.end_time, b.status,
              r.name AS room_name, u.name AS user_name, u.email AS user_email
       FROM bookings b
       JOIN rooms r ON r.id = b.room_id
       JOIN users u ON u.id = b.user_id
       ORDER BY b.date DESC, b.start_time DESC`
    );
    res.json(bookings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao obter as reservas' });
  }
});

// As minhas reservas
router.get('/me', async (req, res) => {
  try {
    const [bookings] = await pool.query(
      `SELECT b.id, b.date, b.start_time, b.end_time, b.status,
              r.id AS room_id, r.name AS room_name, r.floor
       FROM bookings b
       JOIN rooms r ON r.id = b.room_id
       WHERE b.user_id = ?
       ORDER BY b.date DESC, b.start_time DESC`,
      [req.user.id]
    );
    res.json(bookings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao obter as reservas' });
  }
});

// Cancelar uma reserva
router.patch('/:id/cancel', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, user_id, date, status FROM bookings WHERE id = ?',
      [req.params.id]
    );
    const booking = rows[0];

    if (!booking) {
      return res.status(404).json({ message: 'Reserva não encontrada' });
    }
    if (booking.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Não podes cancelar esta reserva' });
    }
    if (booking.status === 'cancelled') {
      return res.status(400).json({ message: 'Esta reserva já foi cancelada' });
    }
    if (booking.date < localDate(0)) {
      return res.status(400).json({ message: 'Não podes cancelar uma reserva que já passou' });
    }

    await pool.query("UPDATE bookings SET status = 'cancelled' WHERE id = ?", [booking.id]);
    res.json({ message: 'Reserva cancelada' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao cancelar a reserva' });
  }
});

export default router;
