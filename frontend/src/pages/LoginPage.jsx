import { useContext, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { login as loginRequest } from '../services/api';

function LoginPage() {
  const { token, role: currentRole, login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (token) {
    return <Navigate to={currentRole === 'agent' ? '/agent' : '/book'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }

    setError('');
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
          <h1>Sign In to SwiftParcel</h1>
          <p className="subtitle">
            Book, track, and manage courier shipments across hubs.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="form" noValidate>
          {error && <p className="alert-error">{error}</p>}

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
            {submitting ? 'Signing in...' : 'Login'}
          </button>
        </form>
      </div>
    </section>
  );
}

export default LoginPage;
