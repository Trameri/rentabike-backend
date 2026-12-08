import { Router } from 'express';
import { requireAuth, requireWrite } from '../middleware/auth.js';
import { list, create, update, remove, byBarcode, bulkCreate, byId, wallet } from '../controllers/bikeController.js';
const r = Router();
r.use(requireAuth);
r.get('/', list);
r.post('/', requireWrite, create);
r.post('/bulk', requireWrite, bulkCreate); // Rotta per caricamento in batch
r.get('/barcode/:code', byBarcode);
r.get('/:id', byId);
r.get('/:id/wallet', wallet);
r.put('/:id', requireWrite, update);
r.patch('/:id', requireWrite, update); // Aggiungiamo anche PATCH per aggiornamenti parziali
r.delete('/:id', requireWrite, remove);
export default r;
