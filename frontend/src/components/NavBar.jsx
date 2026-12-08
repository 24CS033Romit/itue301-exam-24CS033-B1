import { useContext } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

function NavBar() {
  const { customer, token, role, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? (role === 'agent' ? '/agent' : '/book') : '/'} className="brand">
          SwiftParcel
        </Link>

        <nav className="nav-links" aria-label="Primary Navigation">
          {token ? (
            <>
              <NavLink to="/book" className="nav-link">
                Book Parcel
              </NavLink>
              <NavLink to="/my-parcels" className="nav-link">
                My Parcels
              </NavLink>
              {role === 'agent' && (
                <NavLink to="/agent" className="nav-link">
                  Agent Panel
                </NavLink>
              )}
            </>
          ) : (
            <NavLink to="/" className="nav-link">
              Login
            </NavLink>
          )}
        </nav>

        {token && (
          <div className="nav-user">
            <span className="user-badge">
              {customer?.name || customer?.email} ({role})
            </span>
            <button type="button" className="btn-secondary" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

export default NavBar;
