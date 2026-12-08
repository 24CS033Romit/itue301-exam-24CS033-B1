import { useContext, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
  extractErrorMessage,
  login as loginRequest,
  register as registerRequest,
} from '../services/api';

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function EyeIcon({ visible }) {
  return visible ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function LoginPage() {
  const { token, role: currentRole, login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (token) {
    return <Navigate to={currentRole === 'agent' ? '/agent' : '/book'} replace />;
  }

  const toggleMode = () => {
    setIsRegisterMode((prev) => !prev);
    setError('');
    setSuccessMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setError('');
    setSuccessMessage('');

    if (isRegisterMode) {
      if (!name.trim() || !email.trim() || !password) {
        setError('Please enter name, email, and password.');
        return;
      }

      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }

      setSubmitting(true);
      try {
        await registerRequest({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
        });
        setPassword('');
        setIsRegisterMode(false);
        setSuccessMessage('Account created successfully. Sign in to continue.');
      } catch (err) {
        setError(
          extractErrorMessage(err, 'Unable to register. Please try again.')
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await loginRequest({
        email: email.trim(),
        password,
      });

      const userData = result.data;
      login(userData, result.token, userData.role);
      navigate(userData.role === 'agent' ? '/agent' : '/book');
    } catch (err) {
      setError(
        extractErrorMessage(
          err,
          'Unable to sign in. Please check your credentials.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-split">
      <aside className="login-brand-panel">
        <Link to="/home" className="brand-lockup">
          <span className="brand-icon on-dark" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
              <path d="m3.3 7 8.7 5 8.7-5" />
              <path d="M12 22V12" />
            </svg>
          </span>
          <span className="brand-name on-dark">
            SwiftParcel<span className="brand-dot">.</span>
          </span>
        </Link>

        <div className="login-brand-body">
          <span className="eyebrow-label on-dark">COURIER &amp; LOGISTICS</span>
          <h1 className="login-hero-title">
            Deliver More.
            <br />
            <span className="accent-orange">Worry Less.</span>
          </h1>
          <p className="login-brand-desc">
            Reliable parcel delivery, intelligent tracking, and seamless shipping
            management — all in one place.
          </p>

          <ul className="login-feature-list">
            <li className="login-feature-item">
              <span className="login-feature-dot">
                <CheckIcon />
              </span>
              <span>Real-time parcel tracking.</span>
            </li>
            <li className="login-feature-item">
              <span className="login-feature-dot">
                <CheckIcon />
              </span>
              <span>Trusted delivery network.</span>
            </li>
            <li className="login-feature-item">
              <span className="login-feature-dot">
                <CheckIcon />
              </span>
              <span>Simple and secure booking.</span>
            </li>
          </ul>
        </div>

        <p className="login-copyright">
          © 2026 SwiftParcel Logistics. All rights reserved.
        </p>
      </aside>

      <section className="login-form-panel">
        <div className="login-top-bar">
          <Link to="/home" className="login-home-link">
            Explore SwiftParcel →
          </Link>
        </div>

        <div className="auth-box">
          <div className="auth-header">
            <span className="eyebrow-label accent">SWIFTPARCEL ACCOUNT</span>
            <h2 className="auth-heading">
              {isRegisterMode ? 'Create account' : 'Welcome back'}
            </h2>
            <p className="subtitle">
              {isRegisterMode
                ? 'Register as a customer to book and track your deliveries.'
                : 'Sign in to manage your shipments and deliveries.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="form" noValidate>
            {error && <p className="alert-error">{error}</p>}
            {successMessage && <div className="alert-success">{successMessage}</div>}

            {isRegisterMode && (
              <>
                <div className="form-group">
                  <label htmlFor="register-name">Full Name</label>
                  <input
                    id="register-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Rahul"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="register-phone">Phone Number</label>
                  <input
                    id="register-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <div className="input-wrapper">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete={isRegisterMode ? 'new-password' : 'current-password'}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon visible={showPassword} />
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary btn-full"
              disabled={submitting}
            >
              {submitting
                ? isRegisterMode
                  ? 'Creating account...'
                  : 'Signing in...'
                : isRegisterMode
                  ? 'Create Account'
                  : 'Sign In'}
            </button>
          </form>

          <div className="auth-toggle">
            <span>
              {isRegisterMode
                ? 'Already have an account?'
                : 'New to SwiftParcel?'}
            </span>
            <button type="button" className="btn-link" onClick={toggleMode}>
              {isRegisterMode ? 'Sign In' : 'Create Account'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default LoginPage;
