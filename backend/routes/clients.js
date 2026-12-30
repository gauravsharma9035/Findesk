import express from 'express';
import auth from '../middleware/auth.js';
import { getClient, getClients, createClient, updateClient, deleteClient, getClientsByUser } from '../controllers/clients.js';

const router = express.Router();

router.get('/', auth, getClients);
router.get('/user', auth, getClientsByUser);
router.get('/:id', auth, getClient);
router.post('/', auth, createClient);
router.patch('/:id', auth, updateClient);
router.delete('/:id', auth, deleteClient);

export default router;
