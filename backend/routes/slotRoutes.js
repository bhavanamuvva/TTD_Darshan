import express from 'express';
import { getSlots, getAdminSlots, createSlot, updateSlot, deleteSlot } from '../controllers/slotController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();
router.get('/admin', protect, admin, getAdminSlots);
router.route('/').get(getSlots).post(protect, admin, createSlot);
router.route('/:id').patch(protect, admin, updateSlot).delete(protect, admin, deleteSlot);
export default router;
