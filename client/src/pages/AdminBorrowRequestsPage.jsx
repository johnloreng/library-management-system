import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  ShieldCheck,
  BookCheck,
  CheckCircle2,
  XCircle,
  RotateCcw,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

const STATUS_TABS = ['ALL', 'PENDING', 'APPROVED', 'BORROWED', 'RETURNED', 'REJECTED'];

const STATUS_BADGE = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  APPROVED: 'bg-sky-50 text-sky-800 border-sky-200',
  BORROWED: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  RETURNED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-800 border-rose-200',
};

export default function AdminBorrowRequestsPage() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [ratePerDay, setRatePerDay] = useState('1.5');
  const [returnDates, setReturnDates] = useState({});
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState(null);

  const fetchRequests = useCallback(async () => {
    const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
    if (!token) {
      navigate('/login');
      return;
    }

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    setLoading(true);
    setError(null);

    try {
      const params = statusFilter !== 'ALL' ? { status: statusFilter } : {};
      const res = await axios.get(`${apiUrl}/borrow-requests`, {
        params,
        headers: { Authorization: `Bearer ${token}` },
      });
      setRequests(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate('/login', { replace: true });
        return;
      }
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg || 'Failed to load borrow requests.');
    } finally {
      setLoading(false);
    }
  }, [navigate, statusFilter]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleStatusUpdate = async (id, nextStatus) => {
    const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
    if (!token) return;

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    setUpdatingId(id);
    setError(null);

    const payload = { status: nextStatus };
    if (nextStatus === 'RETURNED') {
      if (returnDates[id]) {
        payload.returnedAt = returnDates[id];
      }
      payload.ratePerDay = Number(ratePerDay) || 1;
    }

    try {
      const res = await axios.patch(`${apiUrl}/borrow-requests/${id}`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRequests((prev) => prev.map((r) => (r.id === id ? res.data : r)));
    } catch (err) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg || 'Failed to update request status.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-900 rounded-3xl p-8 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-indigo-100">
            <ShieldCheck className="w-4 h-4" />
            <span>Librarian Admin Console</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Manage Borrow Requests &amp; Late Fines
          </h1>
          <p className="text-indigo-200 text-sm">
            Approve, check out, reject, or record returns with automatic overdue fine calculation.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white/10 px-4 py-3 rounded-2xl border border-white/15">
          <label htmlFor="fineRate" className="text-xs font-semibold text-indigo-100 whitespace-nowrap">
            Daily Fine Rate ($):
          </label>
          <input
            id="fineRate"
            type="number"
            min="0"
            step="0.5"
            value={ratePerDay}
            onChange={(e) => setRatePerDay(e.target.value)}
            className="w-20 px-2.5 py-1 rounded-lg bg-white text-slate-900 text-sm font-bold text-center"
          />
        </div>
      </div>

      {/* Status Filter Tabs & Refresh */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                statusFilter === tab
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={fetchRequests}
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
          Loading borrow requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400 text-sm space-y-2">
          <BookCheck className="w-10 h-10 mx-auto text-slate-300" />
          <p>No borrow requests match the selected filter.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono text-slate-400">#{req.id}</span>
                  <h2 className="font-bold text-base text-slate-900">
                    {req.book?.title || `Book #${req.bookId}`}
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      STATUS_BADGE[req.status] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {req.status}
                  </span>
                  {req.fineAmount > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
                      Fine: ${req.fineAmount.toFixed(2)}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600">
                  Patron: <strong className="text-slate-800">{req.user?.email}</strong> &bull; Due:{' '}
                  <strong className="text-slate-800">
                    {new Date(req.dueDate).toLocaleDateString()}
                  </strong>
                  {req.returnedAt && (
                    <>
                      {' '}
                      &bull; Returned:{' '}
                      <strong className="text-emerald-700">
                        {new Date(req.returnedAt).toLocaleDateString()}
                      </strong>
                    </>
                  )}
                </p>
                {req.notes && (
                  <p className="text-xs text-slate-500 italic">Note: &ldquo;{req.notes}&rdquo;</p>
                )}
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {req.status === 'PENDING' && (
                  <>
                    <button
                      type="button"
                      disabled={updatingId === req.id}
                      onClick={() => handleStatusUpdate(req.id, 'APPROVED')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === req.id}
                      onClick={() => handleStatusUpdate(req.id, 'REJECTED')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </>
                )}

                {req.status === 'APPROVED' && (
                  <button
                    type="button"
                    disabled={updatingId === req.id}
                    onClick={() => handleStatusUpdate(req.id, 'BORROWED')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
                  >
                    <BookCheck className="w-3.5 h-3.5" />
                    Mark Borrowed
                  </button>
                )}

                {(req.status === 'APPROVED' || req.status === 'BORROWED') && (
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      aria-label={`Return date for request ${req.id}`}
                      value={returnDates[req.id] || ''}
                      onChange={(e) =>
                        setReturnDates((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      className="px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs text-slate-700"
                    />
                    <button
                      type="button"
                      disabled={updatingId === req.id}
                      onClick={() => handleStatusUpdate(req.id, 'RETURNED')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Mark Returned
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

