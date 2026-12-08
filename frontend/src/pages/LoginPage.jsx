import { useContext, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { login as loginRequest, register as registerRequest } from '../services/api';

function LoginPage() {
  const { token, role: currentRole, login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
        setSuccessMessage('Registration successful! Please sign in with your credentials.');
      } catch (err) {
        setError(
          err.response?.data?.message || 'Unable to register. Please try again.'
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
        err.response?.data?.message || 'Unable to sign in. Please check your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container narrow">
      <div className="card">
        <div className="card-header">
          <h1>
            {isRegisterMode ? 'Create SwiftParcel Account' : 'Sign In to SwiftParcel'}
          </h1>
          <p className="subtitle">
            {isRegisterMode
              ? 'Register as a customer to book and track your parcels.'
              : 'Book, track, and manage courier shipments across hubs.'}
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
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button
            type="submit"
            className="btn-primary btn-full"
            disabled={submitting}
          >
            {submitting
              ? isRegisterMode
                ? 'Creating Account...'
                : 'Signing in...'
              : isRegisterMode
                ? 'Register'
                : 'Login'}
          </button>
        </form>

        <div className="auth-toggle">
          <span>
            {isRegisterMode
              ? 'Already have an account?'
              : 'New to SwiftParcel?'}
          </span>
          <button type="button" className="btn-link" onClick={toggleMode}>
            {isRegisterMode ? 'Sign In' : 'Create Customer Account'}
          </button>
        </div>
      </div>
    </section>
  );
}

export default LoginPage;
