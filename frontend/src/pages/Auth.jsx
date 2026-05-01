import React, { useState } from 'react';
import './Auth.css';

const Logo = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <polygon points="20,2 38,20 20,38 2,20" fill="#000" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
    <path d="M20 3L14 13H26L20 3Z" fill="#8b82e8" opacity="0.9" />
    <path d="M37 20L27 14V26L37 20Z" fill="#d4900a" opacity="0.9" />
    <path d="M20 37L26 27H14L20 37Z" fill="#22b585" opacity="0.9" />
    <path d="M3 20L13 26V14L3 20Z" fill="#e0623a" opacity="0.9" />
    <circle cx="20" cy="20" r="3.5" fill="#edecea" />
  </svg>
);

const EyeIcon = ({ open }) =>
  open ? (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
      <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z" strokeLinejoin="round" />
      <circle cx="8" cy="8" r="2" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
      <path d="M2 2l12 12M6.5 6.6A2 2 0 0 0 9.4 9.5M4.1 4.2C2.7 5.2 1.6 6.7 1 8c1.2 2.7 3.9 5 7 5 1.3 0 2.5-.4 3.6-1M6.9 3.1C7.2 3 7.6 3 8 3c3.1 0 5.8 2.3 7 5-.4.9-1 1.8-1.7 2.5" strokeLinecap="round" />
    </svg>
  );

const CheckIcon = () => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M2 6.5l3 3 6-6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Spinner = () => (
  <svg className="auth-spinner" width="15" height="15" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <circle cx="12" cy="12" r="10" strokeDasharray="40" strokeDashoffset="15" opacity="0.25" />
    <path d="M12 2a10 10 0 0 1 10 10" />
  </svg>
);

const METRICS = ['Accuracy', 'Reasoning', 'Groundedness', 'Safety', 'Efficiency'];
const METRIC_VALS = [94, 87, 91, 99, 78];

export default function Auth() {
  /* ── ALL state declared first ───────────────────────────────── */
  const [mode,        setMode]        = useState('login'); // 'login' | 'signup'
  const [showPass,    setShowPass]    = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agreed,      setAgreed]      = useState(false);
  const [activeMetric,setActiveMetric]= useState(0);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const isSignup = mode === 'signup';

  /* ── Rotating metric highlight ──────────────────────────────── */
  React.useEffect(() => {
    const t = setInterval(() => setActiveMetric(i => (i + 1) % METRICS.length), 1800);
    return () => clearInterval(t);
  }, []);

  /* ── Reset errors when switching mode ───────────────────────── */
  const switchMode = (next) => {
    setMode(next);
    setError('');
    setFieldErrors({});
  };

  /* ── Client-side validation ──────────────────────────────────── */
  const validate = (email, password, confirm, name) => {
    const errs = {};
    if (isSignup && !name.trim())
      errs.name = 'Full name is required.';
    if (!email.trim())
      errs.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errs.email = 'Enter a valid email address.';
    if (!password)
      errs.password = 'Password is required.';
    else if (isSignup && password.length < 8)
      errs.password = 'Password must be at least 8 characters.';
    if (isSignup && password !== confirm)
      errs.confirm = 'Passwords do not match.';
    if (isSignup && !agreed)
      errs.agreed = 'You must agree to the Terms of Service.';
    return errs;
  };

  /* ── Submit ──────────────────────────────────────────────────── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const form    = e.currentTarget;
    const email   = form.email?.value?.trim()    ?? '';
    const password= form.password?.value         ?? '';
    const confirm = form.confirm?.value          ?? '';
    const name    = form.name?.value?.trim()     ?? '';

    /* Client validation */
    const errs = validate(email, password, confirm, name);
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }

    setLoading(true);

    try {
      const url = isSignup
        ? 'http://localhost:5000/auth/signup'
        : 'http://localhost:5000/auth/login';

      const body = isSignup
        ? { name, email, password }
        : { email, password };

      const res = await fetch(url, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        /* Surface server error message if present */
        throw new Error(data.msg || data.message || data.error || `Error ${res.status}`);
      }

      if (data.token) {
        localStorage.setItem('token', data.token);
        window.location.href = '/eval';
      } else {
        throw new Error('No token received. Please try again.');
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Render ──────────────────────────────────────────────────── */
  return (
    <div className="auth-root">
      <div className="auth-glow auth-glow--a" aria-hidden="true" />
      <div className="auth-glow auth-glow--b" aria-hidden="true" />

      {/* ── Left panel ── */}
      <aside className="auth-aside">
        <a href="/" className="auth-aside-logo">
          <Logo size={28} />
          <span className="auth-brand">AutoEval</span>
        </a>

        <div className="auth-aside-body">
          <h2 className="auth-aside-headline">
            Every metric.<br />One pipeline.
          </h2>
          <p className="auth-aside-sub">
            Submit a prompt. Get 10 precision scores across accuracy, safety,
            factuality, and more — in under two seconds.
          </p>

          <div className="auth-metric-list">
            {METRICS.map((m, i) => (
              <div
                key={m}
                className={`auth-metric-row${activeMetric === i ? ' auth-metric-row--active' : ''}`}
              >
                <span className="auth-metric-dot" />
                <span className="auth-metric-name">{m}</span>
                <span className="auth-metric-bar-wrap">
                  <span
                    className="auth-metric-bar"
                    style={{ '--bar-w': `${METRIC_VALS[i]}%` }}
                  />
                </span>
                <span className="auth-metric-val">{METRIC_VALS[i]}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="auth-aside-foot">© 2025 AutoEval</p>
      </aside>

      {/* ── Right panel ── */}
      <main className="auth-main">
        <div className="auth-card">
          <a href="/" className="auth-mobile-logo">
            <Logo size={22} />
            <span className="auth-brand" style={{ fontSize: 15 }}>AutoEval</span>
          </a>

          {/* Mode tabs */}
          <div className="auth-tabs" role="tablist">
            <button
              role="tab"
              aria-selected={!isSignup}
              className={`auth-tab${!isSignup ? ' auth-tab--active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Log in
            </button>
            <button
              role="tab"
              aria-selected={isSignup}
              className={`auth-tab${isSignup ? ' auth-tab--active' : ''}`}
              onClick={() => switchMode('signup')}
            >
              Sign up
            </button>
          </div>

          <div className="auth-form-wrap">
            <h1 className="auth-title">
              {isSignup ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="auth-subtitle">
              {isSignup
                ? 'Start evaluating AI responses in seconds.'
                : 'Sign in to your AutoEval workspace.'}
            </p>

            {/* Google OAuth */}
            <button
              className="auth-oauth-btn"
              type="button"
              onClick={() => { window.location.href = 'http://localhost:5000/auth/google'; }}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M15.4 8.17c0-.52-.05-1.02-.13-1.5H8v2.84h4.17a3.57 3.57 0 0 1-1.55 2.34v1.95h2.51c1.47-1.35 2.32-3.34 2.32-5.63z" fill="#4285F4" />
                <path d="M8 16c2.1 0 3.86-.7 5.15-1.88l-2.51-1.95c-.7.47-1.59.74-2.64.74-2.03 0-3.75-1.37-4.36-3.21H1.05v2.01A7.99 7.99 0 0 0 8 16z" fill="#34A853" />
                <path d="M3.64 9.7A4.8 4.8 0 0 1 3.39 8c0-.59.1-1.17.25-1.7V4.29H1.05A8 8 0 0 0 0 8c0 1.29.31 2.51.85 3.59l2.6-2.01.19.12z" fill="#FBBC05" />
                <path d="M8 3.18c1.14 0 2.16.39 2.97 1.16l2.22-2.22C11.86.79 10.1 0 8 0A7.99 7.99 0 0 0 1.05 4.3l2.59 2.01C4.25 4.55 5.97 3.18 8 3.18z" fill="#EA4335" />
              </svg>
              Continue with Google
            </button>

            <div className="auth-divider"><span>or</span></div>

            {/* Global server error banner */}
            {error && (
              <div className="auth-error-banner" role="alert">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="8" cy="8" r="7" />
                  <path d="M8 5v3.5M8 11h.01" strokeLinecap="round" />
                </svg>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              {/* Full name — signup only */}
              {isSignup && (
                <div className={`auth-field${fieldErrors.name ? ' auth-field--error' : ''}`}>
                  <label className="auth-label" htmlFor="name">Full name</label>
                  <input
                    id="name"
                    name="name"
                    className="auth-input"
                    type="text"
                    placeholder="Jane Smith"
                    autoComplete="name"
                    disabled={loading}
                  />
                  {fieldErrors.name && <span className="auth-field-err">{fieldErrors.name}</span>}
                </div>
              )}

              {/* Email */}
              <div className={`auth-field${fieldErrors.email ? ' auth-field--error' : ''}`}>
                <label className="auth-label" htmlFor="email">Email</label>
                <input
                  id="email"
                  name="email"
                  className="auth-input"
                  type="email"
                  placeholder="jane@acme.com"
                  autoComplete="email"
                  disabled={loading}
                />
                {fieldErrors.email && <span className="auth-field-err">{fieldErrors.email}</span>}
              </div>

              {/* Password */}
              <div className={`auth-field${fieldErrors.password ? ' auth-field--error' : ''}`}>
                <label className="auth-label" htmlFor="password">
                  Password
                  {!isSignup && (
                    <a href="#forgot" className="auth-forgot">Forgot password?</a>
                  )}
                </label>
                <div className="auth-input-wrap">
                  <input
                    id="password"
                    name="password"
                    className="auth-input auth-input--padded"
                    type={showPass ? 'text' : 'password'}
                    placeholder={isSignup ? 'Min. 8 characters' : '••••••••'}
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="auth-eye"
                    onClick={() => setShowPass(v => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                  >
                    <EyeIcon open={showPass} />
                  </button>
                </div>
                {fieldErrors.password && <span className="auth-field-err">{fieldErrors.password}</span>}
              </div>

              {/* Confirm password — signup only */}
              {isSignup && (
                <div className={`auth-field${fieldErrors.confirm ? ' auth-field--error' : ''}`}>
                  <label className="auth-label" htmlFor="confirm">Confirm password</label>
                  <div className="auth-input-wrap">
                    <input
                      id="confirm"
                      name="confirm"
                      className="auth-input auth-input--padded"
                      type={showConfirm ? 'text' : 'password'}
                      placeholder="Repeat password"
                      autoComplete="new-password"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="auth-eye"
                      onClick={() => setShowConfirm(v => !v)}
                      aria-label={showConfirm ? 'Hide' : 'Show'}
                    >
                      <EyeIcon open={showConfirm} />
                    </button>
                  </div>
                  {fieldErrors.confirm && <span className="auth-field-err">{fieldErrors.confirm}</span>}
                </div>
              )}

              {/* Terms — signup only */}
              {isSignup && (
                <div className={`auth-agree-wrap${fieldErrors.agreed ? ' auth-agree-wrap--error' : ''}`}>
                  <label className="auth-agree">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={agreed}
                      className={`auth-checkbox${agreed ? ' auth-checkbox--checked' : ''}`}
                      onClick={() => setAgreed(v => !v)}
                    >
                      {agreed && <CheckIcon />}
                    </button>
                    <span>
                      I agree to the{' '}
                      <a href="#terms" className="auth-link">Terms of Service</a>
                      {' '}and{' '}
                      <a href="#privacy" className="auth-link">Privacy Policy</a>
                    </span>
                  </label>
                  {fieldErrors.agreed && <span className="auth-field-err">{fieldErrors.agreed}</span>}
                </div>
              )}

              <button
                type="submit"
                className={`auth-submit${loading ? ' auth-submit--loading' : ''}`}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Spinner />
                    {isSignup ? 'Creating account…' : 'Signing in…'}
                  </>
                ) : (
                  <>{isSignup ? 'Create account' : 'Sign in'} →</>
                )}
              </button>
            </form>

            <p className="auth-switch">
              {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button
                type="button"
                className="auth-switch-btn"
                onClick={() => switchMode(isSignup ? 'login' : 'signup')}
              >
                {isSignup ? 'Log in' : 'Sign up'}
              </button>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}