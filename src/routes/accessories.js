import { Router } from 'express';
import { requireAuth, requireWrite } from '../middleware/auth.js';
import { list, create, update, remove, byBarcode } from '../controllers/accessoryController.js';
const r = Router();
r.use(requireAuth);
r.get('/', list);
r.post('/', requireWrite, create);
r.get('/barcode/:code', byBarcode);
r.put('/:id', requireWrite, update);
r.patch('/:id', requireWrite, update); // Aggiungiamo anche PATCH per aggiornamenti parziali
r.delete('/:id', requireWrite, remove);
export default r;
