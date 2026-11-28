import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { GlassCard } from '../components/GlassCard';
import { Layers, Mail, ArrowLeft, AlertCircle, CheckCircle } from 'lucide-react';

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    try {
      setSubmitting(true);
      // Simulate API call
      await new Promise((r) => setTimeout(r, 800));
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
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

      <div className="w-full max-w-[420px] relative z-10">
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
            Account Recovery
          </p>
        </div>

        {/* Card */}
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
          {submitted ? (
            <div className="text-center py-4 space-y-5">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center mx-auto"
                style={{
                  background: 'rgba(16,185,129,0.10)',
                  border: '1px solid rgba(16,185,129,0.30)',
                }}
              >
                <CheckCircle className="w-7 h-7" style={{ color: '#10b981' }} />
              </div>
              <div>
                <h2 className="text-lg font-bold mb-2" style={{ color: '#0b1220' }}>
                  Check Your Inbox
                </h2>
                <p className="text-sm leading-relaxed" style={{ color: '#667085' }}>
                  If an account exists for{' '}
                  <span className="font-semibold" style={{ color: '#344054' }}>
                    {email}
                  </span>
                  , reset instructions have been sent.
                </p>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 text-sm font-semibold hover:underline"
                style={{ color: '#6366f1' }}
              >
                <ArrowLeft className="w-4 h-4" />
                Return to Sign In
              </Link>
            </div>
          ) : (
            <>
              <h2 className="text-xl font-bold mb-1" style={{ color: '#0b1220' }}>
                Reset Password
              </h2>
              <p className="text-sm mb-7" style={{ color: '#667085' }}>
                Enter your registered email to receive reset instructions.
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
                <div>
                  <label
                    className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                    style={{ color: '#344054' }}
                  >
                    Account Email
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
                      style={{
                        background: '#f9fafb',
                        border: '1px solid #d0d5dd',
                        color: '#0b1220',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#6366f1';
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.12)';
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '#d0d5dd';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    background: submitting ? '#a5b4fc' : 'linear-gradient(135deg, #6366f1, #7c3aed)',
                    color: '#fff',
                    boxShadow: submitting ? 'none' : '0 8px 20px -8px rgba(99,102,241,0.65)',
                  }}
                >
                  {submitting ? 'Sending…' : 'Send Reset Link'}
                </button>
              </form>

              <div
                className="mt-6 pt-5 border-t text-center"
                style={{ borderColor: 'rgba(15,23,42,0.08)' }}
              >
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-sm hover:underline transition-colors"
                  style={{ color: '#667085' }}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Sign In
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
