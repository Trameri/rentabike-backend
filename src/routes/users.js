import express from 'express'
import { getAllUsers, getUserById, changeUserPassword, createUser, updateUser, deleteUser } from '../controllers/userController.js'
import { requireAuth, requireSviluppatore, requireSuperAdminOrSviluppatore } from '../middleware/auth.js'

const router = express.Router()

// Tutte le route richiedono autenticazione
router.use(requireAuth)

// POST /api/users - Crea un utente (solo sviluppatore)
router.post('/', requireSviluppatore, createUser)

// GET /api/users - Lista tutti gli utenti (solo visualizzazione: superadmin+sviluppatore)
router.get('/', requireSuperAdminOrSviluppatore, getAllUsers)

// GET /api/users/:id - Dettagli utente specifico (solo visualizzazione: superadmin+sviluppatore)
router.get('/:id', requireSuperAdminOrSviluppatore, getUserById)

// PUT /api/users/:id - Modifica username e/o ruolo (solo sviluppatore)
router.put('/:id', requireSviluppatore, updateUser)

// DELETE /api/users/:id - Elimina un utente (solo sviluppatore)
router.delete('/:id', requireSviluppatore, deleteUser)

// PUT /api/users/:id/password - Cambia password utente (solo sviluppatore)
router.put('/:id/password', requireSviluppatore, changeUserPassword)

export default router