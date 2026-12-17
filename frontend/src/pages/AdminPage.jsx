import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, PlusCircle, ShieldCheck, Ticket, XCircle } from 'lucide-react';
import api from '../api';
import { formatDate, todayIST } from '../dates';

const field = 'w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500';
const button = 'px-3 py-2 rounded-lg text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
const solid = button + ' bg-amber-700 text-white hover:bg-amber-800';
const secondary = button + ' border border-stone-300 bg-white text-stone-700 hover:bg-stone-100';
const statuses = { Pending: 'bg-amber-100 text-amber-800', Confirmed: 'bg-emerald-100 text-emerald-800', Rejected: 'bg-red-100 text-red-800', Cancelled: 'bg-stone-200 text-stone-600' };

function displayTime(value) {
  const [hours, minutes] = value.split(':').map(Number);
  return String(hours % 12 || 12).padStart(2, '0') + ':' + String(minutes).padStart(2, '0') + (hours < 12 ? ' AM' : ' PM');
}

export default function AdminPage() {
  const [slots, setSlots] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState('slots');
  const [date, setDate] = useState(todayIST);
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('10:00');
  const [capacity, setCapacity] = useState(50);
  const [edits, setEdits] = useState({});
  const [filter, setFilter] = useState('Pending');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [s, b] = await Promise.all([api.get('/slots/admin'), api.get('/bookings')]);
      setSlots(s.data); setBookings(b.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load administrator data.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const perform = async (action, success) => {
    setBusy(true); setError(''); setMessage('');
    try {
      await action();
      setMessage(success);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed. Please try again.');
    } finally { setBusy(false); }
  };

  const create = (event) => {
    event.preventDefault();
    if (end <= start) { setError('End time must be after start time.'); return; }
    perform(() => api.post('/slots', { date, time: displayTime(start) + ' - ' + displayTime(end), maxVisitors: Number(capacity) }), 'New darshan slot added.');
  };

  const pending = bookings.filter(b => b.status === 'Pending').length;
  const approved = bookings.filter(b => b.status === 'Confirmed').length;
  const rejected = bookings.filter(b => b.status === 'Rejected').length;
  const openSlots = slots.filter(s => s.isActive !== false && s.date.slice(0, 10) >= todayIST()).length;
  const visible = filter === 'All' ? bookings : bookings.filter(b => b.status === filter);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-stone-900 text-white px-6 py-7 sm:px-8 flex flex-wrap justify-between items-center gap-4">
        <div><div className="flex items-center gap-2 text-amber-300 text-sm font-medium"><ShieldCheck className="w-4 h-4" /> Administrator workspace</div>
          <h1 className="text-3xl font-bold mt-2">TTD Darshan Admin</h1>
          <p className="text-stone-300 text-sm mt-1">Manage slot availability and review devotee requests.</p></div>
        <button className={secondary} disabled={busy || loading} onClick={() => { setError(''); loadData(); }}>Refresh</button>
      </section>
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[['Open upcoming slots', openSlots, <Calendar className="w-5 h-5 text-amber-700 mb-2" />], ['Pending requests', pending, <Clock className="w-5 h-5 text-amber-700 mb-2" />], ['Approved', approved, <CheckCircle2 className="w-5 h-5 text-amber-700 mb-2" />], ['Rejected', rejected, <XCircle className="w-5 h-5 text-amber-700 mb-2" />]].map(([label, value, icon]) =>
          <div key={label} className="bg-white border border-stone-200 rounded-xl p-4">{icon}<p className="text-sm text-stone-500">{label}</p><p className="text-2xl font-bold text-stone-900">{loading ? '–' : value}</p></div>
        )}
      </section>
      <div className="flex gap-2 border-b border-stone-200 pb-3">
        <button className={tab === 'slots' ? solid : secondary} onClick={() => setTab('slots')}>Manage Slots</button>
        <button className={tab === 'bookings' ? solid : secondary} onClick={() => setTab('bookings')}>Booking Requests ({pending})</button>
      </div>
      {error && <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">{error}</div>}
      {message && <div role="status" className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{message}</div>}
      {loading ? <p className="text-stone-500">Loading dashboard…</p> : tab === 'slots' ? <>
        <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
          <h2 className="font-bold text-lg">Add Darshan Slot</h2>
          <form onSubmit={create} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 items-end">
            <label className="text-sm text-stone-600">Date (IST)<input className={field} type="date" min={todayIST()} value={date} required onChange={e => setDate(e.target.value)} /></label>
            <label className="text-sm text-stone-600">Start time<input className={field} type="time" value={start} required onChange={e => setStart(e.target.value)} /></label>
            <label className="text-sm text-stone-600">End time<input className={field} type="time" value={end} required onChange={e => setEnd(e.target.value)} /></label>
            <label className="text-sm text-stone-600">Max visitors<input className={field} type="number" min="1" step="1" value={capacity} required onChange={e => setCapacity(e.target.value)} /></label>
            <button disabled={busy} className={solid + ' flex items-center justify-center gap-2'}><PlusCircle className="w-4 h-4" /> Add Slot</button>
          </form>
        </section>
        <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
          <div><h2 className="font-bold text-lg">All slots ({slots.length})</h2><p className="text-sm text-stone-500">Change capacity or close a slot to stop new requests. Existing bookings are preserved.</p></div>
          {slots.length === 0 ? <p className="text-sm text-stone-500 py-4">No slots created yet.</p> :
            <div className="overflow-x-auto"><table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="text-stone-500 border-b border-stone-200"><tr>{['Date', 'Time', 'Reserved / max', 'Status', 'Capacity', 'Availability'].map(h => <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-stone-100">{slots.map(s => {
                const past = s.date.slice(0, 10) < todayIST();
                const active = s.isActive !== false;
                const newCapacity = edits[s._id] ?? s.maxVisitors;
                return <tr key={s._id}>
                  <td className="py-3 pr-4">{formatDate(s.date)}</td><td className="pr-4">{s.time}</td><td className="pr-4">{s.bookedCount} / {s.maxVisitors}</td>
                  <td className="pr-4"><span className={'rounded-full px-2 py-1 text-xs font-semibold ' + (past || !active ? 'bg-stone-100 text-stone-600' : 'bg-emerald-100 text-emerald-800')}>{past ? 'Past' : active ? 'Open' : 'Closed'}</span></td>
                  <td className="pr-4"><form className="flex gap-1" onSubmit={e => { e.preventDefault(); perform(() => api.patch('/slots/' + s._id, { maxVisitors: Number(newCapacity) }), 'Capacity updated.'); }}>
                    <input aria-label={'Capacity for ' + formatDate(s.date) + ' ' + s.time} type="number" className={field + ' max-w-24'} value={newCapacity} min={Math.max(1, s.bookedCount)} step="1" required disabled={past || busy} onChange={e => setEdits(prev => ({ ...prev, [s._id]: e.target.value }))} />
                    <button className={secondary} disabled={past || busy || Number(newCapacity) === s.maxVisitors}>Save</button></form></td>
                  <td><button disabled={past || busy} className={secondary} onClick={() => perform(() => api.patch('/slots/' + s._id, { isActive: !active }), active ? 'Slot closed.' : 'Slot reopened.')}>{active ? 'Close' : 'Reopen'}</button></td>
                </tr>;
              })}</tbody>
            </table></div>}
        </section>
      </> : <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-lg flex items-center gap-2"><Ticket className="w-5 h-5 text-amber-700" /> Devotee Booking Requests</h2><p className="text-sm text-stone-500">Approving confirms the request. Rejecting releases the reserved place.</p></div>
          <label className="text-sm text-stone-600">Status <select className={field} value={filter} onChange={e => setFilter(e.target.value)}>{['Pending', 'Confirmed', 'Rejected', 'Cancelled', 'All'].map(f => <option key={f} value={f}>{f === 'Confirmed' ? 'Approved' : f}</option>)}</select></label>
        </div>
        {visible.length === 0 ? <p className="py-8 text-center text-stone-500 text-sm">No matching booking requests.</p> :
        <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="text-stone-500 border-b border-stone-200"><tr>{['Devotee', 'Darshan slot', 'Ticket', 'Status', 'Decision'].map(h => <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-stone-100">{visible.map(b => <tr key={b._id}>
            <td className="py-3 pr-4"><div className="font-medium">{b.user?.name || 'Unknown'}</div><div className="text-xs text-stone-500">{b.user?.email}</div></td>
            <td className="pr-4">{b.slot ? <>{formatDate(b.slot.date)}<div className="text-xs text-stone-500">{b.slot.time}</div></> : 'Slot unavailable'}</td>
            <td className="pr-4">{b.ticketType}<div className="text-xs text-stone-500">₹{b.pricePaid} (demo)</div></td>
            <td className="pr-4"><span className={'px-2 py-1 rounded-full text-xs font-semibold ' + (statuses[b.status] || '')}>{b.status === 'Confirmed' ? 'Approved' : b.status}</span></td>
            <td>{b.status === 'Pending' ? <div className="flex gap-2"><button className={button + ' bg-emerald-700 text-white hover:bg-emerald-800'} disabled={busy} onClick={() => perform(() => api.patch('/bookings/' + b._id + '/review', { decision: 'approve' }), 'Booking approved.')}>Approve</button><button className={button + ' border border-red-200 text-red-700 hover:bg-red-50'} disabled={busy} onClick={() => { if (window.confirm('Reject this booking and release its reserved place?')) perform(() => api.patch('/bookings/' + b._id + '/review', { decision: 'reject' }), 'Booking rejected.'); }}>Reject</button></div> : <span className="text-stone-400 text-xs">Reviewed</span>}</td>
          </tr>)}</tbody>
        </table></div>}
      </section>}
    </div>
  );
}
