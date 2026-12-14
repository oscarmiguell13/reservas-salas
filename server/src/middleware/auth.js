import jwt from 'jsonwebtoken';

// Só deixa passar pedidos com um token válido
export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Tens de iniciar sessão' });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: 'Sessão inválida ou expirada' });
  }
}

// Só deixa passar administradores (usar depois do requireAuth)
export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Acesso reservado a administradores' });
  }
  next();
}
