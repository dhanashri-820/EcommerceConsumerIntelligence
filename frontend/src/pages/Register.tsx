import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth';
import { Layers, ArrowRight, Lock, Mail, User, AlertCircle } from 'lucide-react';

export const Register: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, user } = useAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please provide your full name.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify both fields.');
      return;
    }

    try {
      setSubmitting(true);
      await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Registration failed. An account with this email may already exist.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    background: '#f9fafb',
    border: '1px solid #d0d5dd',
    color: '#0b1220',
  };

  const focusHandler = (e: React.FocusEvent<HTMLInputElement>) => {
    e.currentTarget.style.borderColor = '#6366f1';
    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.12)';
  };

  const blurHandler = (e: React.FocusEvent<HTMLInputElement>) => {
    e.currentTarget.style.borderColor = '#d0d5dd';
    e.currentTarget.style.boxShadow = 'none';
  };

  return (
    <div
      className="min-h-screen w-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{
        background:
          'radial-gradient(1200px 600px at 0% -10%, #eef1ff 0%, transparent 60%), radial-gradient(1000px 500px at 100% 0%, #eafbf6 0%, transparent 50%), linear-gradient(180deg, #f7f8fc, #eef1f8)',
      }}
    >
      <div className="absolute top-[-80px] left-[-80px] w-[420px] h-[420px] bg-indigo-200/30 rounded-full blur-[90px] pointer-events-none" />
      <div className="absolute bottom-[-80px] right-[-80px] w-[380px] h-[380px] bg-violet-200/20 rounded-full blur-[90px] pointer-events-none" />

      <div className="w-full max-w-[420px] relative z-10 py-8">
        {/* Brand header */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-5 shadow-[0_8px_24px_-8px_rgba(99,102,241,0.55)]"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
          >
            <Layers className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight" style={{ color: '#0b1220' }}>
            Consumer <span style={{ color: '#6366f1' }}>IQ</span>
          </h1>
          <p
            className="text-xs uppercase tracking-[0.22em] mt-2 font-semibold"
            style={{ color: '#667085' }}
          >
            Create Account
          </p>
        </div>

        {/* Register Card */}
        <div
          className="rounded-[18px] p-8"
          style={{
            background: 'rgba(255,255,255,0.80)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(15,23,42,0.08)',
            boxShadow: '0 4px 24px -4px rgba(16,24,40,0.10), 0 2px 8px -2px rgba(16,24,40,0.06)',
          }}
        >
          <h2 className="text-xl font-bold mb-1" style={{ color: '#0b1220' }}>
            Create Account
          </h2>
          <p className="text-sm mb-7" style={{ color: '#667085' }}>
            Register for access to the intelligence dashboard.
          </p>

          {error && (
            <div
              className="mb-5 p-3 rounded-xl flex items-start gap-2.5 text-sm"
              style={{
                background: 'rgba(244,63,94,0.07)',
                border: '1px solid rgba(244,63,94,0.25)',
                color: '#e11d48',
              }}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Full Name */}
            <div>
              <label
                className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: '#344054' }}
              >
                Full Name
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: '#98a2b3' }}
                />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dhanashri Shinde"
                  className="w-full rounded-xl pl-10 pr-4 py-2.5 text-sm transition-all outline-none"
                  style={inputStyle}
                  onFocus={focusHandler}
                  onBlur={blurHandler}
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label
                className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: '#344054' }}
              >
                Work Email
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: '#98a2b3' }}
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="analyst@company.com"
                  className="w-full rounded-xl pl-10 pr-4 py-2.5 text-sm transition-all outline-none"
                  style={inputStyle}
                  onFocus={focusHandler}
                  onBlur={blurHandler}
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: '#344054' }}
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: '#98a2b3' }}
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="w-full rounded-xl pl-10 pr-4 py-2.5 text-sm transition-all outline-none"
                  style={inputStyle}
                  onFocus={focusHandler}
                  onBlur={blurHandler}
                  required
                />
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label
                className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: '#344054' }}
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: '#98a2b3' }}
                />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full rounded-xl pl-10 pr-4 py-2.5 text-sm transition-all outline-none"
                  style={inputStyle}
                  onFocus={focusHandler}
                  onBlur={blurHandler}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-1 py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: submitting ? '#a5b4fc' : 'linear-gradient(135deg, #6366f1, #7c3aed)',
                color: '#fff',
                boxShadow: submitting ? 'none' : '0 8px 20px -8px rgba(99,102,241,0.65)',
              }}
            >
              {submitting ? (
                <span>Creating account…</span>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div
            className="mt-6 pt-5 border-t text-center text-sm"
            style={{ borderColor: 'rgba(15,23,42,0.08)', color: '#667085' }}
          >
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold hover:underline"
              style={{ color: '#6366f1' }}
            >
              Sign in here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
