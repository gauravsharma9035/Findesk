import express from 'express';
import auth, { optionalAuth } from '../middleware/auth.js';
import { createInvoice, updateInvoice, deleteInvoice, getInvoice, getInvoicesByUser, getTotalCount, sendInvoiceReminder } from '../controllers/invoices.js';

const router = express.Router();

router.get('/count', auth, getTotalCount);
router.get('/:id', optionalAuth, getInvoice);
router.get('/', auth, getInvoicesByUser);
router.post('/:id/send-reminder', auth, sendInvoiceReminder);
router.post('/', auth, createInvoice);
router.patch('/:id', auth, updateInvoice);
router.delete('/:id', auth, deleteInvoice);

export default router;
