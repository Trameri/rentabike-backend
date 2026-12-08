import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production";

export function requireAuth(req,res,next){
  const hdr = req.headers.authorization || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;
  if(!token) return res.status(401).json({ error: 'No token' });
  try{
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  }catch(e){
    res.status(401).json({ error: 'Invalid token' });
  }
}

// NOTA: questo middleware è legacy e NON deve proteggere endpoint di scrittura:
// include il superadmin, che dal 2026-12-08 è solo visualizzatore (tranne prezzi).
// Per le scritture usare requireWrite o requirePriceWrite.
// Middleware per verificare che l'utente sia admin o superadmin
export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  
  if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  
  next();
}

// Middleware per verificare che l'utente sia superadmin
export function requireSuperAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  
  if (req.user.role !== 'superadmin') {
    return res.status(403).json({ error: 'SuperAdmin access required' });
  }
  
  next();
}

// Nuovo ruolo "sviluppatore" (solo Nicolò, sopra superadmin).
// Middleware per verificare che l'utente sia sviluppatore
export function requireSviluppatore(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.role !== 'sviluppatore') {
    return res.status(403).json({ error: 'Sviluppatore access required' });
  }

  next();
}

// Scrittura dati: admin e sviluppatore possono scrivere, superadmin NO.
// Dal 2026-12-08 il superadmin è solo visualizzatore per tutto ciò che
// modifica dati (tranne i prezzi, vedi requirePriceWrite).
export function requireWrite(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.role !== 'admin' && req.user.role !== 'sviluppatore') {
    return res.status(403).json({ error: 'Write access required: superadmin is read-only' });
  }

  next();
}

// Scrittura prezzi: unica eccezione — anche il superadmin può modificare i prezzi.
export function requirePriceWrite(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.role !== 'admin' && req.user.role !== 'superadmin' && req.user.role !== 'sviluppatore') {
    return res.status(403).json({ error: 'Price write access required' });
  }

  next();
}

// Lettura utenti (vista): superadmin e sviluppatore. Gli admin non vedono gli utenti.
export function requireSuperAdminOrSviluppatore(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.role !== 'superadmin' && req.user.role !== 'sviluppatore') {
    return res.status(403).json({ error: 'SuperAdmin or Sviluppatore access required' });
  }

  next();
}
