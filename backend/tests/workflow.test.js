import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Slot from '../models/Slot.js';
import Booking from '../models/Booking.js';
import { registerUser, loginAdmin } from '../controllers/authController.js';
import { createBooking, reviewBooking, cancelBooking } from '../controllers/bookingController.js';
import { createSlot, updateSlot, getSlots } from '../controllers/slotController.js';
import { admin } from '../middleware/authMiddleware.js';
import { todayIST, parseDate } from '../utils/dates.js';

const slotId = new mongoose.Types.ObjectId();
const userId = new mongoose.Types.ObjectId();
const bookingId = new mongoose.Types.ObjectId();
process.env.JWT_SECRET = 'test-only-secret';

function response() {
    return { code: 200, body: null, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
}

test('public signup cannot assign an administrator role', async t => {
    t.mock.method(User, 'findOne', async () => null);
    t.mock.method(User, 'create', async data => ({ ...data, _id: userId }));
    const res = response();
    await registerUser({ body: { name: 'Devotee', email: 'admin@darshanease.com', password: 'testpassword', role: 'admin' } }, res);
    assert.equal(res.code, 201);
    assert.equal(res.body.role, 'user');
});

test('admin login and middleware reject a devotee', async t => {
    t.mock.method(User, 'findOne', async () => ({ role: 'user', matchPassword: async () => true }));
    const res = response();
    await loginAdmin({ body: { email: 'devotee@example.com', password: 'testpassword' } }, res);
    assert.equal(res.code, 403);
    const denied = response();
    admin({ user: { role: 'user' } }, denied, () => assert.fail('Non-admin allowed'));
    assert.equal(denied.code, 403);
});

test('slot validation rejects past/invalid dates and invalid capacity', async t => {
    let created;
    t.mock.method(Slot, 'create', async data => (created = data));
    for (const [date, maxVisitors] of [['2000-01-01', 10], ['2099-02-30', 10], [todayIST(), 0], [todayIST(), 1.5]]) {
        const res = response();
        await createSlot({ body: { date, time: '09:00 AM - 10:00 AM', maxVisitors } }, res);
        assert.equal(res.code, 400);
    }
    const res = response();
    await createSlot({ body: { date: '2099-06-15', time: '09:00 AM - 10:00 AM', maxVisitors: 10 } }, res);
    assert.equal(res.code, 201);
    assert.equal(created.date.toISOString(), '2099-06-15T00:00:00.000Z');
});

test('public slot filter excludes closed and past slots; capacity update guards reservations', async t => {
    t.mock.method(Slot, 'find', filter => {
        assert.deepEqual(filter.isActive, { $ne: false });
        assert.deepEqual(filter.date, { $gte: parseDate(todayIST()) });
        return { sort: async () => [] };
    });
    await getSlots({ query: {} }, response());
    t.mock.method(Slot, 'findOneAndUpdate', async (filter, update) => {
        assert.deepEqual(filter.bookedCount, { $lte: 2 });
        assert.equal(update.$set.maxVisitors, 2);
        return null;
    });
    const res = response();
    await updateSlot({ params: { id: slotId.toString() }, body: { maxVisitors: 2 } }, res);
    assert.equal(res.code, 409);
});

test('new free and paid requests both begin pending with reserved capacity', async t => {
    t.mock.method(Slot, 'findOneAndUpdate', async (filter, update) => {
        assert.deepEqual(filter.isActive, { $ne: false });
        assert.deepEqual(update.$inc, { bookedCount: 1 });
        return { _id: slotId };
    });
    t.mock.method(Booking, 'create', async data => ({ ...data, _id: bookingId }));
    for (const ticketType of ['Free', 'Special', 'VIP']) {
        const res = response();
        await createBooking({ body: { slotId: slotId.toString(), ticketType }, user: { _id: userId, role: 'user' } }, res);
        assert.equal(res.code, 201);
        assert.equal(res.body.status, 'Pending');
        assert.equal(res.body.paymentStatus, ticketType === 'Free' ? 'Not Required' : 'Pending');
    }
});

test('review, cancellation and rejection use conditional status transitions and release capacity only once', async t => {
    let current = 'Pending';
    let reserved = 1;
    t.mock.method(Booking, 'findOneAndUpdate', async (filter, update) => {
        if (!(typeof filter.status === 'string' ? filter.status === current : filter.status.$in.includes(current))) return null;
        current = update.$set.status;
        return { _id: bookingId, slot: slotId, status: current };
    });
    t.mock.method(Slot, 'findOneAndUpdate', async (filter, update) => {
        assert.deepEqual(filter.bookedCount, { $gt: 0 });
        reserved += update.$inc.bookedCount;
    });
    const req = decision => ({ params: { id: bookingId.toString() }, body: { decision } });
    const approved = response();
    await reviewBooking(req('approve'), approved);
    assert.equal(approved.body.status, 'Confirmed');
    assert.equal(reserved, 1);
    const repeated = response();
    await reviewBooking(req('reject'), repeated);
    assert.equal(repeated.code, 409);
    const cancelled = response();
    await cancelBooking({ ...req(), user: { _id: userId, role: 'user' } }, cancelled);
    assert.equal(cancelled.body.status, 'Cancelled');
    assert.equal(reserved, 0);
    current = 'Pending'; reserved = 1;
    const rejected = response();
    await reviewBooking(req('reject'), rejected);
    assert.equal(rejected.body.status, 'Rejected');
    assert.equal(reserved, 0);
    const after = response();
    await reviewBooking(req('reject'), after);
    assert.equal(after.code, 409);
    assert.equal(reserved, 0);
});
