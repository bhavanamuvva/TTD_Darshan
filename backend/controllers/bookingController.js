import mongoose from 'mongoose';
import { todayIST, parseDate } from '../utils/dates.js';
import Booking from '../models/Booking.js';
import Slot from '../models/Slot.js';

const TICKET_PRICES = {
    Free: 0,
    Special: 100,
    VIP: 500,
};

// @desc    Create a new booking
// @route   POST /api/bookings
// @access  Private
export const createBooking = async (req, res) => {
    const { slotId, ticketType = 'Free' } = req.body;

    if (!mongoose.isValidObjectId(slotId)) {
        return res.status(400).json({ message: 'slotId is required' });
    }

    if (!Object.hasOwn(TICKET_PRICES, ticketType)) {
        return res.status(400).json({ message: 'Invalid ticketType' });
    }

    if (req.user.role === 'admin') return res.status(403).json({ message: 'Use a devotee account to book darshan' });
    try {
        const slot = await Slot.findOneAndUpdate(
            {
                _id: slotId,
                isActive: { $ne: false },
                date: { $gte: parseDate(todayIST()) },
                $expr: { $lt: ['$bookedCount', '$maxVisitors'] },
            },
            { $inc: { bookedCount: 1 } },
            { new: true }
        );

        if (!slot) {
            const exists = await Slot.exists({ _id: slotId });
            if (!exists) {
                return res.status(404).json({ message: 'Slot not found' });
            }
            return res.status(400).json({ message: 'Slot is full, closed or in the past' });
        }

        const pricePaid = TICKET_PRICES[ticketType];
        const isFree = pricePaid === 0;

        try {
            const booking = await Booking.create({
                user: req.user._id,
                slot: slot._id,
                ticketType,
                status: 'Pending',
                pricePaid,
                paymentStatus: isFree ? 'Not Required' : 'Pending',
            });
            res.status(201).json(booking);
        } catch (createError) {
            // Roll back slot count if booking persistence fails
            await Slot.findByIdAndUpdate(slot._id, { $inc: { bookedCount: -1 } });
            throw createError;
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get bookings for the logged-in user
// @route   GET /api/bookings/my
// @access  Private
export const getMyBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({ user: req.user._id })
            .populate('slot')
            .sort({ createdAt: -1 });
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all bookings
// @route   GET /api/bookings
// @access  Private/Admin
export const getAllBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({})
            .populate('user', 'name email')
            .populate('slot')
            .sort({ createdAt: -1 });
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Status changes only match eligible bookings, so simultaneous requests cannot release a place twice.
async function changeStatus(filter, status) {
    const booking = await Booking.findOneAndUpdate(filter, { $set: { status } }, { new: true });
    if (booking && ['Rejected', 'Cancelled'].includes(status)) {
        await Slot.findOneAndUpdate({ _id: booking.slot, bookedCount: { $gt: 0 } }, { $inc: { bookedCount: -1 } });
    }
    return booking;
}

export const reviewBooking = async (req, res) => {
    const { decision } = req.body;
    if (!mongoose.isValidObjectId(req.params.id) || !['approve', 'reject'].includes(decision)) {
        return res.status(400).json({ message: 'Invalid booking or decision' });
    }
    try {
        const booking = await changeStatus({ _id: req.params.id, status: 'Pending' }, decision === 'approve' ? 'Confirmed' : 'Rejected');
        if (!booking) return res.status(409).json({ message: 'Booking not found or already reviewed/cancelled' });
        res.json(booking);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const cancelBooking = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid booking ID' });
    try {
        const filter = { _id: req.params.id, status: { $in: ['Pending', 'Confirmed'] } };
        if (req.user.role !== 'admin') filter.user = req.user._id;
        const booking = await changeStatus(filter, 'Cancelled');
        if (!booking) return res.status(409).json({ message: 'Booking unavailable or already cancelled/rejected' });
        res.json(booking);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
