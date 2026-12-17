import express from 'express';
import {
    createBooking,
    getMyBookings,
    getAllBookings,
    cancelBooking,
    reviewBooking,
} from '../controllers/bookingController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
    .post(protect, createBooking)
    .get(protect, admin, getAllBookings);

router.get('/my', protect, getMyBookings);
router.put('/:id/cancel', protect, cancelBooking);
router.patch('/:id/review', protect, admin, reviewBooking);

export default router;
