import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { LogIn, Mail, Lock, AlertCircle, Bookmark, Loader2 } from 'lucide-react';
import { useReadingList } from '../context/ReadingListContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { items: readingList, mergeGuestListOnLogin } = useReadingList();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';

    try {
      const response = await axios.post(`${apiUrl}/auth/login`, {
        email: email.trim(),
        password,
      });

      const { accessToken, token: legacyToken, refreshToken, user } = response.data || {};
      const jwt = accessToken || legacyToken;

      if (!jwt) {
        throw new Error('Authentication succeeded but no token was returned.');
      }

      localStorage.setItem('token', jwt);
      localStorage.setItem('accessToken', jwt);
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
      }
      if (user) {
        localStorage.setItem('user', JSON.stringify(user));
      }

      // Stretch feature: merge guest localStorage reading list into user's account
      mergeGuestListOnLogin(user);

      window.dispatchEvent(new Event('auth-change'));
      navigate(from, { replace: true });
    } catch (err) {
      const serverMsg = err.response?.data?.message;
      const formattedMsg = Array.isArray(serverMsg)
        ? serverMsg.join(', ')
        : serverMsg || err.message || 'Invalid email or password.';
      setError(formattedMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-8">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <LogIn className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Sign In to Your Account</h1>
          <p className="text-sm text-slate-500">
            Access borrow requests, space reservations, and your synced reading list.
          </p>
        </div>

        {location.state?.from && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
            Authentication required to view <span className="font-mono">{from}</span>. Please sign in to continue.
          </div>
        )}

        {readingList.length > 0 && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-800">
            <Bookmark className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <span>
              You have <strong>{readingList.length}</strong>{' '}
              {readingList.length === 1 ? 'book' : 'books'} in your guest reading list. Signing in will automatically merge them into your account.
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="patron@library.org"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-xl shadow-sm transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Signing In...
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                Sign In
              </>
            )}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 text-center text-sm text-slate-500">
          Don&apos;t have an account?{' '}
          <Link to="/register" state={location.state} className="font-semibold text-indigo-600 hover:text-indigo-700">
            Create one now
          </Link>
        </div>
      </div>
    </div>
  );
}

