import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  ShieldCheck,
  CalendarClock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

export default function AdminBookingsPage() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [spaceFilter, setSpaceFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState(null);

  const fetchBookings = useCallback(async () => {
    const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
    if (!token) {
      navigate('/login');
      return;
    }

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    setLoading(true);
    setError(null);

    try {
      const params = {};
      if (spaceFilter) params.spaceId = spaceFilter;
      if (statusFilter) params.status = statusFilter;

      const [bookingsRes, spacesRes] = await Promise.all([
        axios.get(`${apiUrl}/bookings`, {
          params,
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${apiUrl}/bookings/spaces`),
      ]);

      setBookings(Array.isArray(bookingsRes.data) ? bookingsRes.data : []);
      setSpaces(Array.isArray(spacesRes.data) ? spacesRes.data : []);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate('/login', { replace: true });
        return;
      }
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg || 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, [navigate, spaceFilter, statusFilter]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleStatusChange = async (id, nextStatus) => {
    const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
    if (!token) return;
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';

    setUpdatingId(id);
    setError(null);

    try {
      const res = await axios.patch(
        `${apiUrl}/bookings/${id}`,
        { status: nextStatus },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setBookings((prev) => prev.map((b) => (b.id === id ? res.data : b)));
    } catch (err) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg || 'Failed to update booking status.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-900 rounded-3xl p-8 text-white shadow-lg">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-indigo-100 mb-2">
          <ShieldCheck className="w-4 h-4" />
          <span>Librarian Admin Console</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Manage Space Bookings
        </h1>
        <p className="text-indigo-200 text-sm mt-1">
          View all patron room reservations, monitor capacity, and confirm or cancel slots.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by space"
            value={spaceFilter}
            onChange={(e) => setSpaceFilter(e.target.value)}
            className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs sm:text-sm font-medium"
          >
            <option value="">All Spaces</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by booking status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs sm:text-sm font-medium"
          >
            <option value="">All Statuses</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="PENDING">PENDING</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </div>

        <button
          type="button"
          onClick={fetchBookings}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400 text-sm">
          Loading space bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400 text-sm space-y-2">
          <CalendarClock className="w-10 h-10 mx-auto text-slate-300" />
          <p>No space bookings found for the current filter.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => (
            <div
              key={booking.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono text-slate-400">#{booking.id}</span>
                  <h2 className="font-bold text-base text-slate-900">
                    {booking.space?.name || `Space #${booking.spaceId}`}
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      booking.status === 'CONFIRMED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : booking.status === 'CANCELLED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>

                <p className="text-xs text-slate-600">
                  Reserved by: <strong className="text-slate-800">{booking.user?.email}</strong>{' '}
                  &bull;{' '}
                  <strong className="text-indigo-700">
                    {new Date(booking.date).toISOString().slice(0, 10)} &bull;{' '}
                    {new Date(booking.startTime).toISOString().slice(11, 16)} &ndash;{' '}
                    {new Date(booking.endTime).toISOString().slice(11, 16)} UTC
                  </strong>
                </p>

                {booking.purpose && (
                  <p className="text-xs text-slate-500 italic">&ldquo;{booking.purpose}&rdquo;</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {booking.status !== 'CONFIRMED' && (
                  <button
                    type="button"
                    disabled={updatingId === booking.id}
                    onClick={() => handleStatusChange(booking.id, 'CONFIRMED')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Confirm
                  </button>
                )}
                {booking.status !== 'CANCELLED' && (
                  <button
                    type="button"
                    disabled={updatingId === booking.id}
                    onClick={() => handleStatusChange(booking.id, 'CANCELLED')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

