import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

function createToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Registo
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Preenche o nome, o email e a palavra-passe' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'A palavra-passe tem de ter pelo menos 8 caracteres' });
  }

  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Já existe uma conta com este email' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, passwordHash]
    );

    const user = { id: result.insertId, name, email, role: 'student' };
    res.status(201).json({ user, token: createToken(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao criar a conta' });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Preenche o email e a palavra-passe' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, password_hash FROM users WHERE email = ?',
      [email]
    );
    const found = rows[0];

    if (!found || !(await bcrypt.compare(password, found.password_hash))) {
      return res.status(401).json({ message: 'Email ou palavra-passe incorretos' });
    }

    const user = { id: found.id, name: found.name, email: found.email, role: found.role };
    res.json({ user, token: createToken(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao iniciar sessão' });
  }
});

// Utilizador com sessão iniciada
router.get('/me', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role FROM users WHERE id = ?',
      [req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Utilizador não encontrado' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao obter o utilizador' });
  }
});

export default router;
