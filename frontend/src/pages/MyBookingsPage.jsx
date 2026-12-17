import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Ticket, XCircle } from 'lucide-react';
import api from '../api';

const STATUS_STYLES = {
  Confirmed: 'bg-emerald-100 text-emerald-800',
  Pending: 'bg-amber-100 text-amber-800',
  Rejected: 'bg-red-100 text-red-800',
  Cancelled: 'bg-stone-200 text-stone-600',
};

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState('');

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/bookings/my');
      setBookings(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleCancel = async (id) => {
    setCancellingId(id);
    setError('');
    try {
      await api.put(`/bookings/${id}/cancel`);
      await fetchBookings();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">My Darshan Bookings</h1>
          <p className="text-sm text-stone-500">Track approval status and manage your darshan requests.</p>
        </div>
        <Link
          to="/"
          className="px-4 py-2 rounded-xl bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 transition-colors"
        >
          Book Another Slot
        </Link>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-24 rounded-xl bg-white border border-stone-200 animate-pulse" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-stone-200 space-y-3">
          <Ticket className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-lg font-semibold text-stone-800">No bookings yet</h2>
          <p className="text-sm text-stone-500">Browse available slots to reserve your first darshan pass.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <div
              key={booking._id}
              className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-stone-900">{booking.ticketType} Pass</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      STATUS_STYLES[booking.status] || 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    {booking.status === 'Confirmed' ? 'Approved' : booking.status === 'Pending' ? 'Pending approval' : booking.status}
                  </span>
                  <span className="text-xs text-stone-500">
                    Demo price: ₹{booking.pricePaid} ({booking.paymentStatus})
                  </span>
                </div>

                {booking.slot ? (
                  <div className="flex flex-wrap items-center gap-4 text-sm text-stone-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-amber-600" />
                      {formatDate(booking.slot.date)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-600" />
                      {booking.slot.time}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-stone-400">Slot details unavailable</p>
                )}
              </div>

              {['Pending', 'Confirmed'].includes(booking.status) && (
                <button
                  type="button"
                  disabled={cancellingId === booking._id}
                  onClick={() => handleCancel(booking._id)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 text-red-700 text-sm font-medium hover:bg-red-50 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>{cancellingId === booking._id ? 'Cancelling...' : 'Cancel'}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
