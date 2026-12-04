import { Link } from 'react-router-dom';
import {
  Bookmark,
  Trash2,
  BookOpen,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useReadingList } from '../context/ReadingListContext';

export default function ReadingListPage() {
  const { items, removeBook, clearList, mergeNotice, dismissMergeNotice } = useReadingList();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600">
            <Bookmark className="w-4 h-4" />
            <span>Personal Collection</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Your Reading List ({items.length})
          </h1>
          <p className="text-sm text-slate-500">
            Saved books are persisted automatically in localStorage across browser sessions.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={clearList}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Clear List
            </button>
            <Link
              to="/borrow"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors"
            >
              <span>Request Borrow</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>

      {/* Guest-to-account merge confirmation notice (Stretch feature) */}
      {mergeNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800"
        >
          <div className="flex items-center gap-2.5 font-medium">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{mergeNotice}</span>
          </div>
          <button
            type="button"
            onClick={dismissMergeNotice}
            className="p-1 rounded-lg text-emerald-700 hover:bg-emerald-100"
            aria-label="Dismiss merge notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-12 text-center shadow-sm space-y-4">
          <div className="w-16 h-16 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto">
            <BookOpen className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Your Reading List Is Empty</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Browse the catalog and click &ldquo;Add to Reading List&rdquo; on any book to save it for borrowing later.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            Explore Book Catalog
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((book) => (
            <div
              key={book.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                    {book.genre?.name || 'Catalog'}
                  </span>
                  <span className="text-xs font-mono text-slate-400">ISBN: {book.isbn}</span>
                </div>
                <Link
                  to={`/books/${book.id}`}
                  className="block font-bold text-lg text-slate-900 hover:text-indigo-600 transition-colors"
                >
                  {book.title}
                </Link>
                <p className="text-sm text-slate-600">By {book.author}</p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <Link
                  to={`/books/${book.id}`}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                >
                  View Book
                </Link>
                <button
                  type="button"
                  onClick={() => removeBook(book.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

