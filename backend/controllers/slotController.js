import mongoose from 'mongoose';
import Slot from '../models/Slot.js';
import { todayIST, parseDate } from '../utils/dates.js';

export const getSlots = async (req, res) => {
    try {
        const filter = { isActive: { $ne: false }, date: { $gte: parseDate(todayIST()) } };
        if (req.query.date) {
            const date = parseDate(req.query.date);
            if (!date) return res.status(400).json({ message: 'Invalid date' });
            if (req.query.date < todayIST()) return res.json([]);
            filter.date = { $gte: date, $lt: new Date(date.getTime() + 86400000) };
        }
        res.json(await Slot.find(filter).sort({ date: 1, time: 1 }));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getAdminSlots = async (req, res) => {
    try {
        res.json(await Slot.find().sort({ date: 1, time: 1 }));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const createSlot = async (req, res) => {
    const { date, time, maxVisitors } = req.body;
    const parsed = parseDate(date);
    if (!parsed || date < todayIST()) return res.status(400).json({ message: 'Choose today or a future date (IST)' });
    if (typeof time !== 'string' || !time.trim() || time.trim().length > 80) return res.status(400).json({ message: 'Enter a valid time range' });
    if (!Number.isSafeInteger(maxVisitors) || maxVisitors < 1) return res.status(400).json({ message: 'Capacity must be a positive whole number' });
    try {
        res.status(201).json(await Slot.create({ date: parsed, time: time.trim(), maxVisitors }));
    } catch (error) {
        res.status(error.code === 11000 ? 409 : 500).json({ message: error.code === 11000 ? 'Slot already exists for this date and time' : error.message });
    }
};

export const updateSlot = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid slot ID' });
    const { maxVisitors, isActive } = req.body;
    const update = {};
    const filter = { _id: req.params.id };
    if (maxVisitors !== undefined) {
        if (!Number.isSafeInteger(maxVisitors) || maxVisitors < 1) return res.status(400).json({ message: 'Capacity must be a positive whole number' });
        filter.bookedCount = { $lte: maxVisitors };
        update.maxVisitors = maxVisitors;
    }
    if (isActive !== undefined) {
        if (typeof isActive !== 'boolean') return res.status(400).json({ message: 'Invalid slot status' });
        if (isActive) filter.date = { $gte: parseDate(todayIST()) };
        update.isActive = isActive;
    }
    if (!Object.keys(update).length) return res.status(400).json({ message: 'No valid changes provided' });
    try {
        const slot = await Slot.findOneAndUpdate(filter, { $set: update }, { new: true, runValidators: true });
        if (!slot) return res.status(409).json({ message: 'Slot not found, date has passed, or capacity is below reserved places' });
        res.json(slot);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Closing a slot preserves booking history and prevents new reservations.
export const deleteSlot = (req, res) => {
    req.body = { isActive: false };
    return updateSlot(req, res);
};
