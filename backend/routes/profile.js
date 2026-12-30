import express from 'express';
import auth from '../middleware/auth.js';
import { getProfiles, createProfile, updateProfile, deleteProfile, getProfile, getProfilesByUser, getProfilesBySearch } from '../controllers/profile.js';

const router = express.Router();

router.get('/search', auth, getProfilesBySearch);
router.get('/:id', auth, getProfile);
router.get('/', auth, getProfilesByUser);
router.post('/', auth, createProfile);
router.patch('/:id', auth, updateProfile);
router.delete('/:id', auth, deleteProfile);

export default router;
