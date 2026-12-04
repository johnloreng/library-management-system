import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  BookCheck,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Bookmark,
  Trash2,
  Loader2,
} from 'lucide-react';
import { useReadingList } from '../context/ReadingListContext';

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function BorrowRequestPage() {
  const navigate = useNavigate();
  const { items, removeBook, clearList } = useReadingList();

  const [pickupDate, setPickupDate] = useState(getTodayDateString());
  const [loanDays, setLoanDays] = useState('14');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState(null);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError('Add at least one book to your reading list before submitting a borrow request.');
      return;
    }

    if (!pickupDate) {
      setError('Please select a pickup date.');
      return;
    }

    const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
    if (!token) {
      navigate('/login');
      return;
    }

    setSubmitting(true);
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    const borrowedBooks = [];
    const failedBooks = [];

    try {
      for (const book of items) {
        try {
          const res = await axios.post(
            `${apiUrl}/books/${book.id}/borrow`,
            {},
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          );
          borrowedBooks.push(res.data || book);
        } catch (err) {
          if (err.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('user');
            window.dispatchEvent(new Event('auth-change'));
            navigate('/login', { replace: true });
            return;
          }
          const reason = err.response?.data?.message || err.message || 'Unavailable';
          failedBooks.push(`${book.title} (${reason})`);
        }
      }

      if (borrowedBooks.length > 0) {
        const requestSummary = {
          id: Date.now(),
          books: borrowedBooks,
          pickupDate,
          loanDays: Number(loanDays),
          notes: notes.trim(),
          submittedAt: new Date().toISOString(),
        };

        try {
          const existingRaw = localStorage.getItem('borrowRequests');
          const existing = existingRaw ? JSON.parse(existingRaw) : [];
          const next = Array.isArray(existing) ? [requestSummary, ...existing] : [requestSummary];
          localStorage.setItem('borrowRequests', JSON.stringify(next));
        } catch {
          // ignore storage errors
        }

        setSubmittedRequest(requestSummary);
        for (const b of borrowedBooks) {
          removeBook(b.id);
        }
        if (failedBooks.length === 0) {
          clearList();
          setNotes('');
        }
      }

      if (failedBooks.length > 0) {
        setError(`Could not borrow: ${failedBooks.join('; ')}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-indigo-900 rounded-3xl p-8 text-white shadow-lg">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-indigo-100 mb-3">
          <BookCheck className="w-4 h-4" />
          <span>Protected Borrow Portal</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Submit a Book Borrow Request
        </h1>
        <p className="text-indigo-100 text-sm mt-2 max-w-2xl">
          Confirm pickup details for the books in your reading list.
        </p>
      </div>

      {submittedRequest && (
        <div
          role="status"
          className="p-6 rounded-3xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2"
        >
          <div className="flex items-center gap-2 font-bold text-base">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Borrow Request Confirmed!</span>
          </div>
          <p className="text-sm text-emerald-800">
            Borrowed {submittedRequest.books.length}{' '}
            {submittedRequest.books.length === 1 ? 'book' : 'books'} for pickup on{' '}
            <strong>{submittedRequest.pickupDate}</strong> ({submittedRequest.loanDays}-day loan period).
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-900 underline"
            >
              Return to Book Catalog
            </Link>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-indigo-600" />
              <span>Books Selected ({items.length})</span>
            </h2>
            <Link to="/" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              + Add More Books
            </Link>
          </div>

          {items.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm border border-dashed border-slate-200 rounded-2xl space-y-2">
              <p>No books currently in your reading list.</p>
              <Link to="/" className="inline-block text-indigo-600 font-semibold hover:underline">
                Browse Catalog
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((book) => (
                <div
                  key={book.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                >
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">{book.title}</h3>
                    <p className="text-xs text-slate-500">{book.author}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeBook(book.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    aria-label={`Remove ${book.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-5">
          <h2 className="text-lg font-bold text-slate-900">Pickup &amp; Loan Options</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="pickupDate"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Preferred Pickup Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="pickupDate"
                  name="pickupDate"
                  type="date"
                  min={getTodayDateString()}
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="loanDays"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Loan Duration
              </label>
              <select
                id="loanDays"
                name="loanDays"
                value={loanDays}
                onChange={(e) => setLoanDays(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="7">7 Days (1 Week)</option>
                <option value="14">14 Days (2 Weeks)</option>
                <option value="21">21 Days (3 Weeks)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="borrowNotes"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Pickup Notes (Optional)
              </label>
              <textarea
                id="borrowNotes"
                name="notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any pickup instructions for the library desk..."
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={items.length === 0 || submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-xl shadow-sm transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting Borrow Request...
                </>
              ) : (
                <>
                  <BookCheck className="w-4 h-4" />
                  Confirm Borrow Request
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
