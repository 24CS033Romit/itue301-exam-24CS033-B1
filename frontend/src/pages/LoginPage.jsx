import { useContext, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

function LoginPage() {
  const { token, role: currentRole, login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [error, setError] = useState('');

  if (token) {
    return <Navigate to={currentRole === 'agent' ? '/agent' : '/book'} replace />;
  }

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }

    setError('');
    const customerData = {
      name: email.split('@')[0],
      email: email.trim(),
    };

    login(customerData, 'swiftparcel-session-token', role);
    navigate(role === 'agent' ? '/agent' : '/book');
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

          <div className="form-group">
            <label htmlFor="login-role">Role</label>
            <select
              id="login-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="customer">Customer</option>
              <option value="agent">Agent</option>
            </select>
          </div>

          <button type="submit" className="btn-primary btn-full">
            Login
          </button>
        </form>
      </div>
    </section>
  );
}

export default LoginPage;
