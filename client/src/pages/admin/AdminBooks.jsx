import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  ShieldCheck,
  BookPlus,
  Trash2,
  Pencil,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Tag,
} from 'lucide-react';

const EMPTY_BOOK_FORM = {
  title: '',
  author: '',
  isbn: '',
  description: '',
  totalCopies: 3,
  genreId: '',
};

export default function AdminBooks() {
  const navigate = useNavigate();

  const [books, setBooks] = useState([]);
  const [genres, setGenres] = useState([]);
  const [form, setForm] = useState(EMPTY_BOOK_FORM);
  const [editingId, setEditingId] = useState(null);

  const [genreName, setGenreName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const fetchData = useCallback(async () => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    setLoading(true);
    try {
      const [booksRes, genresRes] = await Promise.all([
        axios.get(`${apiUrl}/books`),
        axios.get(`${apiUrl}/genres`),
      ]);
      const loadedBooks = Array.isArray(booksRes.data) ? booksRes.data : [];
      const loadedGenres = Array.isArray(genresRes.data) ? genresRes.data : [];
      setBooks(loadedBooks);
      setGenres(loadedGenres);
      if (loadedGenres.length > 0) {
        setForm((prev) => (prev.genreId ? prev : { ...prev, genreId: String(loadedGenres[0].id) }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load catalog.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getTokenOrRedirect = () => {
    const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
    if (!token) {
      navigate('/login');
      return null;
    }
    return token;
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    const token = getTokenOrRedirect();
    if (!token) return;

    setSaving(true);
    setError(null);
    setNotice(null);
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';

    const payload = {
      title: form.title.trim(),
      author: form.author.trim(),
      ...(editingId ? {} : { isbn: form.isbn.trim() }),
      description: form.description.trim(),
      totalCopies: Number(form.totalCopies) || 1,
      genreId: Number(form.genreId),
    };

    try {
      if (editingId) {
        await axios.patch(`${apiUrl}/books/${editingId}`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setNotice(`Updated "${payload.title}".`);
      } else {
        await axios.post(`${apiUrl}/books`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setNotice(`Added "${payload.title}" to catalog.`);
      }
      setEditingId(null);
      setForm({
        ...EMPTY_BOOK_FORM,
        genreId: genres[0]?.id ? String(genres[0].id) : '',
      });
      await fetchData();
    } catch (err) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg || 'Failed to save book.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (book) => {
    setEditingId(book.id);
    setForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      description: book.description || '',
      totalCopies: book.totalCopies || 1,
      genreId: String(book.genreId || book.genre?.id || ''),
    });
    setNotice(null);
    setError(null);
  };

  const handleDelete = async (book) => {
    const token = getTokenOrRedirect();
    if (!token) return;
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    setError(null);
    setNotice(null);

    try {
      await axios.delete(`${apiUrl}/books/${book.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotice(`Deleted "${book.title}".`);
      await fetchData();
    } catch (err) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg || 'Failed to delete book.');
    }
  };

  const handleCreateGenre = async (e) => {
    e.preventDefault();
    const token = getTokenOrRedirect();
    if (!token || !genreName.trim()) return;
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    setError(null);
    setNotice(null);

    const trimmed = genreName.trim();
    const slug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    try {
      await axios.post(
        `${apiUrl}/genres`,
        { name: trimmed, slug },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setGenreName('');
      setNotice(`Created genre "${trimmed}".`);
      await fetchData();
    } catch (err) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg || 'Failed to create genre.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-900 rounded-3xl p-8 text-white shadow-lg">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-indigo-100 mb-2">
          <ShieldCheck className="w-4 h-4" />
          <span>Librarian Admin Console</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Manage Catalog Books &amp; Genres
        </h1>
        <p className="text-indigo-200 text-sm mt-1">
          Create, edit, or remove books and genres directly via the protected librarian API routes.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Book Create / Edit Form + Quick Genre Add */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BookPlus className="w-5 h-5 text-indigo-600" />
              <span>{editingId ? `Edit Book #${editingId}` : 'Add New Book'}</span>
            </h2>

            <form onSubmit={handleBookSubmit} className="space-y-3.5">
              <input
                type="text"
                required
                placeholder="Book Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm"
              />
              <input
                type="text"
                required
                placeholder="Author Name"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm"
              />
              {!editingId && (
                <input
                  type="text"
                  required
                  minLength={10}
                  placeholder="ISBN (min. 10 characters)"
                  value={form.isbn}
                  onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm"
                />
              )}
              <div className="grid grid-cols-2 gap-3">
                <select
                  required
                  value={form.genreId}
                  onChange={(e) => setForm({ ...form, genreId: e.target.value })}
                  className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm"
                >
                  {genres.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="Copies"
                  value={form.totalCopies}
                  onChange={(e) => setForm({ ...form, totalCopies: e.target.value })}
                  className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              <textarea
                rows={3}
                required
                placeholder="Book synopsis & overview"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm"
              />

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-colors"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Book'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setForm({ ...EMPTY_BOOK_FORM, genreId: String(genres[0]?.id || '') });
                    }}
                    className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Tag className="w-4 h-4 text-indigo-600" />
              <span>Add Genre</span>
            </h2>
            <form onSubmit={handleCreateGenre} className="flex gap-2">
              <input
                type="text"
                required
                placeholder="e.g., History"
                value={genreName}
                onChange={(e) => setGenreName(e.target.value)}
                className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl"
              >
                Add
              </button>
            </form>
          </section>
        </div>

        {/* Existing Catalog Table */}
        <section className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600" />
              <span>Catalog Inventory ({books.length})</span>
            </h2>
          </div>

          {loading ? (
            <div className="py-8 text-center text-sm text-slate-400">Loading books...</div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {books.map((book) => (
                <div
                  key={book.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{book.title}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700">
                        {book.genre?.name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {book.author} &bull; ISBN: {book.isbn} &bull; Copies: {book.availableCopies}/
                      {book.totalCopies}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(book)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(book)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

