import { useContext, useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Library,
  Bookmark,
  CalendarClock,
  LogIn,
  UserPlus,
  LogOut,
  BookCheck,
  User,
  ShieldCheck,
} from 'lucide-react';
import ReadingListContext from '../context/ReadingListContext';

function readAuthFromStorage() {
  const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
  let user = null;
  try {
    const rawUser = localStorage.getItem('user');
    user = rawUser ? JSON.parse(rawUser) : null;
  } catch {
    user = null;
  }
  return { token, user };
}

export default function Navbar() {
  const navigate = useNavigate();
  const readingListCtx = useContext(ReadingListContext);
  const readingListCount = readingListCtx?.items?.length ?? 0;

  const [auth, setAuth] = useState(readAuthFromStorage);

  useEffect(() => {
    const syncAuth = () => {
      setAuth(readAuthFromStorage());
    };

    window.addEventListener('auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);

    return () => {
      window.removeEventListener('auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    readingListCtx?.resetOnLogout?.();
    window.dispatchEvent(new Event('auth-change'));
    setAuth({ token: null, user: null });
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-50'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="flex items-center gap-2.5 group transition-transform duration-150 hover:scale-[1.01]"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-200">
            <Library className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-lg text-slate-900 tracking-tight group-hover:text-indigo-600 transition-colors">
              Library Management
            </span>
            <span className="ml-1 text-xs font-semibold uppercase tracking-wider text-indigo-600">
              System
            </span>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <NavLink to="/" end className={navLinkClass}>
            Catalog
          </NavLink>

          <NavLink to="/reading-list" className={navLinkClass}>
            <Bookmark className="w-4 h-4" />
            <span>Reading List</span>
            <span
              data-testid="reading-list-count"
              className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full text-xs font-bold bg-indigo-600 text-white"
            >
              {readingListCount}
            </span>
          </NavLink>

          <NavLink to="/borrow" className={navLinkClass}>
            <BookCheck className="w-4 h-4" />
            <span>Borrow</span>
          </NavLink>

          <NavLink to="/book-space" className={navLinkClass}>
            <CalendarClock className="w-4 h-4" />
            <span>Book a Space</span>
          </NavLink>

          {auth.user?.role === 'LIBRARIAN' && (
            <>
              <NavLink to="/admin/books" className={navLinkClass}>
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                <span>Admin Books</span>
              </NavLink>
              <NavLink to="/admin/borrow-requests" className={navLinkClass}>
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                <span>Admin Borrows</span>
              </NavLink>
              <NavLink to="/admin/bookings" className={navLinkClass}>
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                <span>Admin Bookings</span>
              </NavLink>
            </>
          )}

          <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

          {auth.token ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <User className="w-3.5 h-3.5" />
                <span className="max-w-[140px] truncate">
                  {auth.user?.email || 'Authenticated'}
                </span>
                {auth.user?.role && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-[10px] font-bold uppercase tracking-wider">
                    {auth.user.role}
                  </span>
                )}
              </span>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <NavLink to="/login" className={navLinkClass}>
                <LogIn className="w-4 h-4" />
                <span>Login</span>
              </NavLink>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                <span>Register</span>
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}

