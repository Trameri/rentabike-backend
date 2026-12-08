import { Router } from 'express';
import { requireAuth, requireWrite, requirePriceWrite } from '../middleware/auth.js';
import { 
  create, 
  list, 
  byId, 
  close, 
  activeByBarcode, 
  history, 
  swapBike, 
  getSwapHistory,
  deleteContract, 
  returnItem,
  updateContract,
  cancelContract,
  getModificationHistory,
  updateItemPrices,
  completePayment,
  byDay,
  lockPrices
} from '../controllers/contractController.js';

const r = Router();
r.use(requireAuth);

// Routes esistenti
r.get('/', list);
r.get('/history', history);
r.get('/swap-history', getSwapHistory);
r.get('/day/:date', byDay);
r.get('/active-by-barcode/:code', activeByBarcode);
r.get('/:id', byId);
r.post('/', requireWrite, create);
r.post('/swap-bike', requireWrite, swapBike);
r.post('/:id/close', requireWrite, close);
r.put('/:id/close', requireWrite, close);
r.post('/:id/return-item', requireWrite, returnItem);
r.post('/:id/complete-payment', requireWrite, completePayment); // Completa pagamento contratto restituito

// Modifica/annulla/elimina contratto: solo chi può scrivere (admin+sviluppatore, NON superadmin)
r.put('/:id', requireWrite, updateContract);
r.post('/:id/cancel', requireWrite, cancelContract);
r.delete('/:id', requireWrite, deleteContract);
r.get('/:id/modifications', getModificationHistory); // Storico modifiche
// Prezzi: unica eccezione, anche il superadmin può modificarli
r.put('/:contractId/item-prices', requirePriceWrite, updateItemPrices); // Modifica prezzi item
r.put('/:contractId/update-item-price', requirePriceWrite, updateItemPrices); // Alias per compatibilità frontend
r.post('/:contractId/lock-prices', requirePriceWrite, lockPrices); // Salva prezzi bloccati

export default r;
