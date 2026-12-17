import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Sparkles, Users } from 'lucide-react';
import api from '../api';
import { todayIST } from '../dates';
import { useAuth } from '../context/useAuth';

const TICKET_OPTIONS = [
  { type: 'Free', label: 'Free Darshan', price: '₹0' },
  { type: 'Special', label: 'Special Entry', price: '₹100' },
  { type: 'VIP', label: 'VIP Darshan', price: '₹500' },
];

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export default function SlotsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [slots, setSlots] = useState([]);
  const [dateFilter, setDateFilter] = useState('');
  const [ticketTypes, setTicketTypes] = useState({});
  const [loading, setLoading] = useState(true);
  const [bookingId, setBookingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchSlots = useCallback(async (selectedDate) => {
    setLoading(true);
    setError('');
    try {
      const params = selectedDate ? { date: selectedDate } : {};
      const { data } = await api.get('/slots', { params });
      setSlots(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load darshan slots. Ensure backend and MongoDB are running.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSlots(dateFilter);
  }, [dateFilter, fetchSlots]);

  const handleBook = async (slotId) => {
    if (!user) {
      navigate('/login');
      return;
    }

    const ticketType = ticketTypes[slotId] || 'Free';
    setBookingId(slotId);
    setError('');
    setSuccess('');

    try {
      await api.post('/bookings', { slotId, ticketType });
      setSuccess(`Your ${ticketType} darshan request was submitted and is pending admin approval.`);
      await fetchSlots(dateFilter);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to book slot.');
    } finally {
      setBookingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-gradient-to-br from-amber-700 via-amber-600 to-orange-600 text-white p-6 sm:p-10 shadow-md">
        <div className="max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            TTD Darshan Reservation
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Book Your Darshan Slot
          </h1>
          <p className="text-amber-50 text-sm sm:text-base leading-relaxed">
            Choose an available slot and submit a request for administrator approval. Ticket prices are for this demo only.
          </p>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
        <div className="flex items-center gap-3">
          <label htmlFor="dateFilter" className="text-sm font-medium text-stone-700">
            Filter by Date:
          </label>
          <input
            id="dateFilter"
            type="date"
            min={todayIST()}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-xs font-medium text-amber-700 hover:underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        {!user && (
          <p className="text-xs text-stone-500">
            <Link to="/login" className="text-amber-700 font-semibold hover:underline">
              Sign in
            </Link>{' '}
            or{' '}
            <Link to="/register" className="text-amber-700 font-semibold hover:underline">
              register
            </Link>{' '}
            to book a slot.
          </p>
        )}
      </section>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {success}
          </span>
          <Link to="/bookings" className="font-semibold underline shrink-0">
            My Bookings
          </Link>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 rounded-2xl bg-white border border-stone-200 animate-pulse" />
          ))}
        </div>
      ) : slots.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-stone-200 space-y-3">
          <Calendar className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-lg font-semibold text-stone-800">No darshan slots available</h2>
          <p className="text-sm text-stone-500 max-w-md mx-auto">
            {dateFilter
              ? 'No slots found for the selected date. Try clearing the date filter.'
              : 'No upcoming slots have been opened yet. Please check again later.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {slots.map((slot) => {
            const remaining = Math.max(0, slot.maxVisitors - slot.bookedCount);
            const isFull = remaining === 0;
            const selectedType = ticketTypes[slot._id] || 'Free';
            const fillPct = slot.maxVisitors > 0
              ? Math.min(100, Math.round((slot.bookedCount / slot.maxVisitors) * 100))
              : 100;

            return (
              <div
                key={slot._id}
                className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col justify-between gap-4 shadow-2xs hover:shadow-md transition-shadow"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
                      <Calendar className="w-4 h-4 shrink-0" />
                      <span>{formatDate(slot.date)}</span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        isFull
                          ? 'bg-red-100 text-red-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {isFull ? 'Full' : `${remaining} left`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-stone-800 font-bold text-lg">
                    <Clock className="w-4 h-4 text-stone-400 shrink-0" />
                    <span>{slot.time}</span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-stone-500">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        Capacity
                      </span>
                      <span>
                        {slot.bookedCount} / {slot.maxVisitors} reserved
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isFull ? 'bg-red-500' : 'bg-amber-500'}`}
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-stone-100">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      Ticket Type
                    </label>
                    <select
                      value={selectedType}
                      disabled={isFull}
                      onChange={(e) =>
                        setTicketTypes((prev) => ({ ...prev, [slot._id]: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:bg-stone-100"
                    >
                      {TICKET_OPTIONS.map((opt) => (
                        <option key={opt.type} value={opt.type}>
                          {opt.label} ({opt.price})
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={isFull || bookingId === slot._id}
                    onClick={() => handleBook(slot._id)}
                    className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-amber-600 text-white hover:bg-amber-700 disabled:bg-stone-300 disabled:text-stone-500 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    {bookingId === slot._id
                      ? 'Booking...'
                      : isFull
                        ? 'Slot Full'
                        : user
                          ? 'Request Darshan Pass'
                          : 'Sign In to Book'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
