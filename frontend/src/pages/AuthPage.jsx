import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const isAdmin = mode === 'admin';
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const account = isRegister ? await register(name, email, password) : await login(email, password, isAdmin);
      navigate(account.role === 'admin' ? '/admin' : '/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-8 bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-sm space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-stone-900">
          {isAdmin ? 'Administrator Sign In' : isRegister ? 'Create an Account' : 'Devotee Sign In'}
        </h1>
        <p className="text-sm text-stone-500">
          {isRegister
            ? 'Register to reserve temple darshan slots.'
            : isAdmin ? 'Sign in with your administrator account to manage slots and approvals.' : 'Sign in to manage your darshan bookings.'}
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {isRegister && (
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-stone-700 mb-1">
              Full Name
            </label>
            <input
              id="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Devotee Name"
              className="w-full px-3.5 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        )}

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-stone-700 mb-1">
            Email Address
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-stone-700 mb-1">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-3.5 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 rounded-xl bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {submitting
            ? 'Please wait...'
            : isRegister
              ? 'Create Account'
              : 'Sign In'}
        </button>
      </form>

      <p className="text-center text-sm text-stone-600">
        {isAdmin ? (
          <Link to="/login" className="text-amber-700 font-semibold hover:underline">Back to devotee sign in</Link>
        ) : isRegister ? (
          <>
            Already have an account?{' '}
            <Link to="/login" className="text-amber-700 font-semibold hover:underline">
              Sign In
            </Link>
          </>
        ) : (
          <>
            Need an account?{' '}
            <Link to="/register" className="text-amber-700 font-semibold hover:underline">
              Register
            </Link>
          </>
        )}
      </p>
      {!isAdmin && <p className="text-center text-sm"><Link to="/admin/login" className="text-stone-600 font-medium hover:underline">Administrator sign in</Link></p>}
    </div>
  );
}
