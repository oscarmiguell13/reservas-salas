import { Router } from 'express';
import { pool } from '../db.js';
import { OPENING_TIME, CLOSING_TIME } from '../config.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// Validação comum para criar e editar salas
function validateRoom({ name, capacity }) {
  if (!name?.trim()) return 'O nome da sala é obrigatório';
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 50) {
    return 'A capacidade tem de ser um número entre 1 e 50';
  }
  return null;
}

// Lista as salas ativas
router.get('/', async (req, res) => {
  try {
    const [rooms] = await pool.query(
      'SELECT * FROM rooms WHERE active = TRUE ORDER BY name'
    );
    res.json(rooms);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao obter as salas' });
  }
});

// [Admin] Todas as salas, incluindo as desativadas
// (tem de vir antes das rotas com /:id)
router.get('/all', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rooms] = await pool.query('SELECT * FROM rooms ORDER BY name');
    res.json(rooms);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao obter as salas' });
  }
});

// Horários ocupados de uma sala num dia
router.get('/:id/bookings', async (req, res) => {
  const { date } = req.query;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) {
    return res.status(400).json({ message: 'Indica uma data no formato AAAA-MM-DD' });
  }

  try {
    const [booked] = await pool.query(
      `SELECT start_time, end_time FROM bookings
       WHERE room_id = ? AND date = ? AND status = 'active'
       ORDER BY start_time`,
      [req.params.id, date]
    );
    res.json({ date, openingTime: OPENING_TIME, closingTime: CLOSING_TIME, booked });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao obter a disponibilidade' });
  }
});

// [Admin] Criar sala
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const error = validateRoom(req.body);
  if (error) return res.status(400).json({ message: error });

  const { name, floor, capacity, equipment } = req.body;
  try {
    const [result] = await pool.query(
      'INSERT INTO rooms (name, floor, capacity, equipment) VALUES (?, ?, ?, ?)',
      [name.trim(), floor ?? null, capacity, equipment ?? null]
    );
    res.status(201).json({ id: result.insertId, name, floor, capacity, equipment, active: 1 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao criar a sala' });
  }
});

// [Admin] Editar sala (incluindo ativar/desativar)
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const error = validateRoom(req.body);
  if (error) return res.status(400).json({ message: error });

  const { name, floor, capacity, equipment, active } = req.body;
  try {
    const [result] = await pool.query(
      `UPDATE rooms SET name = ?, floor = ?, capacity = ?, equipment = ?, active = ?
       WHERE id = ?`,
      [name.trim(), floor ?? null, capacity, equipment ?? null, active ?? true, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Sala não encontrada' });
    }
    res.json({ message: 'Sala atualizada' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao atualizar a sala' });
  }
});

export default router;