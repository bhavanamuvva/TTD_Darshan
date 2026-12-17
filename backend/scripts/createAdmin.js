import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!email || !email.includes('@') || !password || password.length < 8 || Buffer.byteLength(password) > 72) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8–72 bytes) in backend/.env first.');
    process.exit(1);
}
try {
    await mongoose.connect(process.env.MONGO_URI);
    const existing = await User.findOne({ email });
    if (existing) {
        throw new Error(existing.role === 'admin' ? 'This admin already exists. Sign in with its original password.' : 'Email belongs to a devotee. Choose a separate admin email.');
    }
    await User.create({ name: 'Administrator', email, password, role: 'admin' });
    console.log('Admin created: ' + email + '. You can now clear ADMIN_PASSWORD from .env.');
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
