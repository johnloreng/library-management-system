import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export default function ProtectedRoute({ children, requiredRole }) {
  const location = useLocation();
  const token = localStorage.getItem('token') || localStorage.getItem('accessToken');

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requiredRole) {
    let user = null;
    try {
      const rawUser = localStorage.getItem('user');
      user = rawUser ? JSON.parse(rawUser) : null;
    } catch {
      user = null;
    }

    if (user?.role !== requiredRole) {
      return (
        <div className="max-w-lg mx-auto my-12 bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm space-y-4">
          <div className="w-14 h-14 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Librarian Access Required</h1>
          <p className="text-sm text-slate-600">
            This admin page requires a <strong>{requiredRole}</strong> account.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-colors"
          >
            Back to Catalog
          </Link>
        </div>
      );
    }
  }

  return children ?? <Outlet />;
}
