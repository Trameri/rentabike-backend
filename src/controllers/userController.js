import User from '../models/User.js'
import Location from '../models/Location.js'
import bcrypt from 'bcryptjs'

// Ruoli assegnabili via API. "sviluppatore" NON è assegnabile via API:
// gli account sviluppatore si creano solo con scripts/create-sviluppatore.js.
const ASSIGNABLE_ROLES = ['admin', 'superadmin']

// POST /api/users - Crea un utente (solo sviluppatore)
export const createUser = async (req, res) => {
  try {
    const { username, password, role, location } = req.body

    if (!username || typeof username !== 'string' || !username.trim()) {
      return res.status(400).json({ error: 'Username richiesto' })
    }
    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'La password deve essere di almeno 8 caratteri' })
    }
    if (!ASSIGNABLE_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Ruolo non valido. Gli account sviluppatore si creano solo con lo script dedicato.' })
    }

    const existing = await User.findOne({ username: username.trim() })
    if (existing) {
      return res.status(409).json({ error: 'Username già esistente' })
    }

    let locationId = null
    if (location) {
      if (!Location) {
        return res.status(400).json({ error: 'Sede non valida' })
      }
      const loc = await Location.findById(location)
      if (!loc) {
        return res.status(400).json({ error: 'Sede non trovata' })
      }
      locationId = loc._id
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const user = await User.create({
      username: username.trim(),
      passwordHash,
      role,
      location: locationId,
    })

    const out = user.toObject()
    delete out.passwordHash
    res.status(201).json(out)
  } catch (error) {
    console.error('Errore creazione utente:', error)
    res.status(500).json({ error: 'Errore del server' })
  }
}

// PUT /api/users/:id - Modifica username e/o ruolo (solo sviluppatore)
export const updateUser = async (req, res) => {
  try {
    const { username, role } = req.body
    const user = await User.findById(req.params.id)
    if (!user) {
      return res.status(404).json({ error: 'Utente non trovato' })
    }

    // Non si toccano gli altri account sviluppatore
    if (user.role === 'sviluppatore' && user._id.toString() !== req.user.uid) {
      return res.status(403).json({ error: 'Non puoi modificare un altro sviluppatore' })
    }
    // Non si cambia il proprio ruolo: ci si bloccherebbe fuori dall'area sviluppatore
    if (user._id.toString() === req.user.uid && role && role !== user.role) {
      return res.status(403).json({ error: 'Non puoi cambiare il tuo stesso ruolo' })
    }
    if (role && !ASSIGNABLE_ROLES.includes(role) && role !== user.role) {
      return res.status(400).json({ error: 'Ruolo non valido. Gli account sviluppatore si creano solo con lo script dedicato.' })
    }

    if (username !== undefined) {
      if (!username || typeof username !== 'string' || !username.trim()) {
        return res.status(400).json({ error: 'Username non valido' })
      }
      const clash = await User.findOne({ username: username.trim(), _id: { $ne: user._id } })
      if (clash) {
        return res.status(409).json({ error: 'Username già esistente' })
      }
      user.username = username.trim()
    }
    if (role) {
      user.role = role
    }

    await user.save()
    const out = user.toObject()
    delete out.passwordHash
    res.json(out)
  } catch (error) {
    console.error('Errore aggiornamento utente:', error)
    res.status(500).json({ error: 'Errore del server' })
  }
}

// DELETE /api/users/:id - Elimina un utente (solo sviluppatore)
export const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
    if (!user) {
      return res.status(404).json({ error: 'Utente non trovato' })
    }
    if (user._id.toString() === req.user.uid) {
      return res.status(403).json({ error: 'Non puoi eliminare il tuo stesso account' })
    }
    if (user.role === 'sviluppatore') {
      return res.status(403).json({ error: 'Non puoi eliminare un altro sviluppatore' })
    }
    await User.findByIdAndDelete(user._id)
    res.json({ message: 'Utente eliminato', user: user.username })
  } catch (error) {
    console.error('Errore eliminazione utente:', error)
    res.status(500).json({ error: 'Errore del server' })
  }
}

// GET /api/users - Lista tutti gli utenti (solo visualizzazione: superadmin+sviluppatore)
export const getAllUsers = async (req, res) => {
  try {
    // Verifica che l'utente sia superadmin o sviluppatore
    if (req.user.role !== 'superadmin' && req.user.role !== 'sviluppatore') {
      return res.status(403).json({ error: 'Accesso negato. Solo i superadmin e lo sviluppatore possono vedere gli utenti.' })
    }

    const users = await User.find().populate('location').select('-passwordHash')
    res.json(users)
  } catch (error) {
    console.error('Errore nel recupero utenti:', error)
    res.status(500).json({ error: 'Errore del server' })
  }
}

// PUT /api/users/:id/password - Cambia password utente (solo sviluppatore)
export const changeUserPassword = async (req, res) => {
  try {
    // Verifica che l'utente sia sviluppatore
    if (req.user.role !== 'sviluppatore') {
      return res.status(403).json({ error: 'Accesso negato. Solo lo sviluppatore può cambiare le password.' })
    }

    const { id } = req.params
    const { newPassword } = req.body

    if (!newPassword) {
      return res.status(400).json({ error: 'Nuova password richiesta' })
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'La password deve essere di almeno 6 caratteri' })
    }

    // Trova l'utente
    const user = await User.findById(id)
    if (!user) {
      return res.status(404).json({ error: 'Utente non trovato' })
    }

    // Non permettere di cambiare la password di un altro sviluppatore
    if (user.role === 'sviluppatore' && user._id.toString() !== req.user.uid) {
      return res.status(403).json({ error: 'Non puoi cambiare la password di un altro sviluppatore' })
    }

    // Hash della nuova password
    const saltRounds = 10
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds)

    // Aggiorna la password (il campo dello schema è passwordHash, non password)
    await User.findByIdAndUpdate(id, { passwordHash: hashedPassword })

    console.log(`Password cambiata per utente ${user.username} da ${req.user.username}`)
    
    res.json({ 
      message: 'Password cambiata con successo',
      user: user.username
    })
  } catch (error) {
    console.error('Errore nel cambio password:', error)
    res.status(500).json({ error: 'Errore del server' })
  }
}

// GET /api/users/:id - Dettagli utente specifico (solo visualizzazione: superadmin+sviluppatore)
export const getUserById = async (req, res) => {
  try {
    if (req.user.role !== 'superadmin' && req.user.role !== 'sviluppatore') {
      return res.status(403).json({ error: 'Accesso negato' })
    }

    const user = await User.findById(req.params.id).populate('location').select('-passwordHash')
    if (!user) {
      return res.status(404).json({ error: 'Utente non trovato' })
    }

    res.json(user)
  } catch (error) {
    console.error('Errore nel recupero utente:', error)
    res.status(500).json({ error: 'Errore del server' })
  }
}