import mongoose from 'mongoose';

const bookingSchema = mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'User',
        },
        slot: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'Slot',
        },
        ticketType: {
            type: String,
            required: true,
            enum: ['Free', 'Special', 'VIP'],
        },
        status: {
            type: String,
            required: true,
            enum: ['Pending', 'Confirmed', 'Rejected', 'Cancelled'],
            default: 'Pending',
        },
        pricePaid: {
            type: Number,
            default: 0, 
        },
        paymentStatus: {
            type: String,
            enum: ['Not Required', 'Pending', 'Paid'],
            default: 'Not Required'
        }
    },
    {
        timestamps: true,
    }
);

const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;
