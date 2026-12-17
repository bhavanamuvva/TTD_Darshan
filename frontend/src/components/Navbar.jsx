import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Calendar, LogOut, ShieldCheck, Ticket, User } from 'lucide-react';
import { useAuth } from '../context/useAuth';

function navLinkClass({ isActive }) {
  return `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
    isActive
      ? 'bg-amber-100 text-amber-900'
      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
  }`;
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="bg-white border-b border-amber-200/70 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
        <Link to={user?.role === 'admin' ? '/admin' : '/'} className="flex items-center gap-2.5 text-amber-900 font-bold text-lg tracking-tight">
          <span className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-sm">
            <Calendar className="w-5 h-5" />
          </span>
          <span>TTD Darshan</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {user?.role !== 'admin' && <NavLink to="/" end className={navLinkClass}>
            <Calendar className="w-4 h-4" />
            <span>Slots</span>
          </NavLink>}

          {user && user.role !== 'admin' && (
            <NavLink to="/bookings" className={navLinkClass}>
              <Ticket className="w-4 h-4" />
              <span>My Bookings</span>
            </NavLink>
          )}

          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Dashboard</span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900">
                <User className="w-3.5 h-3.5" />
                <span>{user.name}</span>
                {user.role === 'admin' && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-600 text-white text-[10px] uppercase">
                    Admin
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-stone-600 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/admin/login" className="px-3 py-2 rounded-lg text-sm font-medium text-stone-600 hover:bg-stone-100">Admin Login</Link>
              <Link
                to="/login"
                className="px-3 py-2 rounded-lg text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-2 rounded-lg text-sm font-medium bg-amber-600 text-white hover:bg-amber-700 transition-colors shadow-xs"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
