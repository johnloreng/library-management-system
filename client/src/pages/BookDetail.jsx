import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowLeft,
  BookOpen,
  User,
  Tag,
  Hash,
  CheckCircle,
  XCircle,
  Clock,
  Star,
  MessageSquare,
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  Trash2,
  Send,
  Loader2,
} from 'lucide-react';
import { useReadingList } from '../context/ReadingListContext';

function readCurrentAuth() {
  const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
  let user = null;
  try {
    const raw = localStorage.getItem('user');
    user = raw ? JSON.parse(raw) : null;
  } catch {
    user = null;
  }
  return { token, user };
}

export default function BookDetail() {
  const { id } = useParams();
  const location = useLocation();
  const { addBook, removeBook, isInReadingList } = useReadingList();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Review state (Advanced Feature: Book Reviews & Star Ratings)
  const [auth, setAuth] = useState(readCurrentAuth);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState(null);
  const [reviewError, setReviewError] = useState(null);

  useEffect(() => {
    const syncAuth = () => setAuth(readCurrentAuth());
    window.addEventListener('auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const fetchBook = useCallback(async () => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    try {
      const res = await axios.get(`${apiUrl}/books/${id}`);
      const bookData = res.data;
      setBook(bookData);

      const currentAuth = readCurrentAuth();
      if (currentAuth.user && Array.isArray(bookData?.reviews)) {
        const myReview = bookData.reviews.find((r) => r.userId === currentAuth.user.id);
        if (myReview) {
          setRating(myReview.rating);
          setComment(myReview.comment || '');
        }
      }
      setLoading(false);
    } catch (err) {
      console.error(`Failed to fetch book #${id}:`, err);
      setError(
        err.response?.status === 404
          ? `Book #${id} could not be found in our catalog.`
          : err.response?.data?.message || err.message || 'Error loading book details.',
      );
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchBook();
  }, [fetchBook]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!auth.token) return;

    setReviewSubmitting(true);
    setReviewError(null);
    setReviewFeedback(null);

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    try {
      await axios.post(
        `${apiUrl}/books/${id}/reviews`,
        {
          rating: Number(rating),
          comment: comment.trim() || undefined,
        },
        {
          headers: { Authorization: `Bearer ${auth.token}` },
        },
      );
      setReviewFeedback('Your review and rating have been saved.');
      await fetchBook();
    } catch (err) {
      const msg = err.response?.data?.message;
      setReviewError(
        Array.isArray(msg) ? msg.join(', ') : msg || 'Unable to submit review.',
      );
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!auth.token) return;
    setReviewError(null);
    setReviewFeedback(null);

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    try {
      await axios.delete(`${apiUrl}/books/${id}/reviews/${reviewId}`, {
        headers: { Authorization: `Bearer ${auth.token}` },
      });
      setComment('');
      setRating(5);
      setReviewFeedback('Review deleted.');
      await fetchBook();
    } catch (err) {
      const msg = err.response?.data?.message;
      setReviewError(
        Array.isArray(msg) ? msg.join(', ') : msg || 'Unable to delete review.',
      );
    }
  };

  // Skeleton Loading UI
  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
        <div className="h-5 w-32 bg-slate-200 rounded" />
        <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
          <div className="flex flex-col md:flex-row gap-8">
            <div className="w-full md:w-1/3 h-72 bg-slate-200 rounded-2xl" />
            <div className="flex-1 space-y-4">
              <div className="h-4 w-24 bg-slate-200 rounded" />
              <div className="h-8 w-3/4 bg-slate-200 rounded" />
              <div className="h-5 w-1/2 bg-slate-200 rounded" />
              <div className="h-10 w-40 bg-slate-200 rounded-xl" />
              <div className="space-y-2 pt-4">
                <div className="h-3 w-full bg-slate-200 rounded" />
                <div className="h-3 w-full bg-slate-200 rounded" />
                <div className="h-3 w-4/5 bg-slate-200 rounded" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error State
  if (error || !book) {
    return (
      <div className="max-w-lg mx-auto my-12 bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm">
        <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Book Not Available</h2>
        <p className="text-sm text-slate-600 mb-6">{error || 'The requested book was not found.'}</p>
        <div className="flex justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Catalog
          </Link>
        </div>
      </div>
    );
  }

  const isAvailable = book.availableCopies > 0;
  const reviews = Array.isArray(book.reviews) ? book.reviews : [];
  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + (r.rating || 0), 0) / reviews.length).toFixed(1)
      : null;

  const existingUserReview = auth.user
    ? reviews.find((r) => r.userId === auth.user.id)
    : null;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Back button */}
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Catalog
        </Link>
      </div>

      {/* Main Book Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="flex flex-col md:flex-row">
          {/* Cover image or decorative graphic */}
          <div className="md:w-5/12 bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 p-8 flex flex-col items-center justify-center relative overflow-hidden text-white min-h-[300px]">
            {book.coverImage ? (
              <img
                src={book.coverImage}
                alt={book.title}
                className="max-h-80 w-auto object-contain rounded-xl shadow-2xl z-10"
              />
            ) : (
              <div className="flex flex-col items-center text-center space-y-4 z-10 p-6">
                <div className="p-4 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 shadow-inner">
                  <BookOpen className="h-16 w-16 text-indigo-200" />
                </div>
                <div className="space-y-1">
                  <span className="text-xs uppercase tracking-widest font-bold text-indigo-300">
                    {book.genre?.name || 'Catalog Item'}
                  </span>
                  <p className="text-xs text-indigo-200/70">ISBN: {book.isbn}</p>
                </div>
              </div>
            )}

            <div className="absolute -top-16 -left-16 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
          </div>

          {/* Book Information */}
          <div className="md:w-7/12 p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              {/* Genre badge & Rating */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                  <Tag className="w-3.5 h-3.5" />
                  {book.genre?.name || 'Uncategorized'}
                </span>

                {averageRating && (
                  <div className="flex items-center gap-1 text-xs font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{averageRating} / 5</span>
                    <span className="text-slate-400">({reviews.length})</span>
                  </div>
                )}
              </div>

              {/* Title */}
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {book.title}
              </h1>

              {/* Author */}
              <div className="flex items-center gap-2 text-base text-slate-700 font-medium">
                <User className="w-4 h-4 text-slate-400" />
                <span>By {book.author}</span>
              </div>

              {/* Availability Status Badge & Reading List Action */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <div
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold ${
                    isAvailable
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  {isAvailable ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                      <span>
                        Available to Borrow ({book.availableCopies} of {book.totalCopies} copies in library)
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-rose-600" />
                      <span>Currently Checked Out (0 of {book.totalCopies} copies available)</span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => (isInReadingList(book.id) ? removeBook(book.id) : addBook(book))}
                  className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                    isInReadingList(book.id)
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                      : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'
                  }`}
                >
                  {isInReadingList(book.id) ? (
                    <>
                      <BookmarkCheck className="w-4 h-4" />
                      <span>Saved in Reading List</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4" />
                      <span>Add to Reading List</span>
                    </>
                  )}
                </button>
              </div>

              {/* Description */}
              <div className="pt-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Synopsis &amp; Overview
                </h2>
                <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">
                  {book.description || 'No description provided for this catalog entry.'}
                </p>
              </div>
            </div>

            {/* Metadata Footer */}
            <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-4 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <Hash className="w-4 h-4 text-slate-400" />
                <div>
                  <span className="block text-[10px] uppercase font-semibold text-slate-400">ISBN</span>
                  <span className="font-mono text-slate-700">{book.isbn}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                <div>
                  <span className="block text-[10px] uppercase font-semibold text-slate-400">Added on</span>
                  <span className="text-slate-700">
                    {book.createdAt ? new Date(book.createdAt).toLocaleDateString() : 'Catalog Seed'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Patron Reviews & Star Ratings Section (Advanced Feature) */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Patron Reviews &amp; Star Ratings ({reviews.length})
            </h2>
          </div>
          {averageRating && (
            <div className="flex items-center gap-2 text-sm text-slate-600 bg-amber-50/70 px-3.5 py-1.5 rounded-xl border border-amber-200/80">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span>
                Average Rating: <strong className="text-slate-900">{averageRating}</strong> / 5
              </span>
            </div>
          )}
        </div>

        {/* Rating Breakdown Bars */}
        {reviews.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 p-4 rounded-2xl bg-slate-50 border border-slate-100">
            {[5, 4, 3, 2, 1].map((stars) => {
              const countForStars = reviews.filter((r) => r.rating === stars).length;
              const pct = Math.round((countForStars / reviews.length) * 100);
              return (
                <div key={stars} className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-600 w-7">{stars}★</span>
                  <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-400 rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-slate-400 w-5 text-right">{countForStars}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Submit / Update Review Form */}
        {auth.token ? (
          <form
            onSubmit={handleReviewSubmit}
            className="p-5 rounded-2xl bg-indigo-50/50 border border-indigo-100 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                {existingUserReview ? 'Update Your Review' : 'Write a Review'}
              </h3>
              <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const active = starValue <= (hoverRating || rating);
                  return (
                    <button
                      key={starValue}
                      type="button"
                      onClick={() => setRating(starValue)}
                      onMouseEnter={() => setHoverRating(starValue)}
                      onMouseLeave={() => setHoverRating(0)}
                      aria-label={`Rate ${starValue} out of 5 stars`}
                      className="p-1 rounded-lg hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          active ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  );
                })}
                <span className="ml-2 text-xs font-bold text-slate-700">{rating}/5</span>
              </div>
            </div>

            {reviewError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {reviewError}
              </div>
            )}

            {reviewFeedback && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                {reviewFeedback}
              </div>
            )}

            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share what you liked about this book..."
              className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="submit"
                disabled={reviewSubmitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60 transition-colors"
              >
                {reviewSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    {existingUserReview ? 'Update Review' : 'Submit Review'}
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
            <span className="text-slate-600">
              Want to rate this book and share a review with fellow readers?
            </span>
            <Link
              to="/login"
              state={{ from: location }}
              className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shrink-0"
            >
              Sign In to Review
            </Link>
          </div>
        )}

        {/* Reviews List */}
        {reviews.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-sm">
            <p>No patron reviews submitted for this book yet. Be the first to review it!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => {
              const canDelete =
                auth.user &&
                (review.userId === auth.user.id || auth.user.role === 'LIBRARIAN');
              return (
                <div
                  key={review.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="font-semibold text-slate-800">
                      {review.user?.email || 'Patron'}
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1 text-amber-500">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(review.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                          aria-label="Delete review"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  {review.comment && (
                    <p className="text-sm text-slate-600 leading-relaxed">{review.comment}</p>
                  )}
                  <div className="text-[11px] text-slate-400">
                    {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ''}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
