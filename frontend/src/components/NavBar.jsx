import { useContext, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

function BrandIcon({ onDark = false }) {
  return (
    <span className={`brand-icon ${onDark ? 'on-dark' : ''}`} aria-hidden="true">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5" />
        <path d="M12 22V12" />
      </svg>
    </span>
  );
}

function NavBar() {
  const { customer, token, role, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Split-screen login at '/' renders its own brand panel
  if (location.pathname === '/') {
    return null;
  }

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    closeMenu();
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/home" className="brand-lockup" onClick={closeMenu}>
          <BrandIcon />
          <span className="brand-name">
            SwiftParcel<span className="brand-dot">.</span>
          </span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            {menuOpen ? (
              <>
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </>
            ) : (
              <>
                <line x1="3" y1="7" x2="21" y2="7" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="17" x2="21" y2="17" />
              </>
            )}
          </svg>
        </button>

        <div className={`nav-menu ${menuOpen ? 'open' : ''}`}>
          <nav className="nav-links" aria-label="Primary Navigation">
            <NavLink to="/home" className="nav-link" onClick={closeMenu}>
              Home
            </NavLink>
            <NavLink to="/book" className="nav-link" onClick={closeMenu}>
              Book Parcel
            </NavLink>
            <NavLink to="/my-parcels" className="nav-link" onClick={closeMenu}>
              My Parcels
            </NavLink>
            {token && role === 'agent' && (
              <NavLink to="/agent" className="nav-link" onClick={closeMenu}>
                Agent Panel
              </NavLink>
            )}
          </nav>

          <div className="nav-actions">
            {token ? (
              <>
                <span className="user-badge">
                  {customer?.name || customer?.email}{' '}
                  <span className="user-badge-role">· {role}</span>
                </span>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/" className="nav-link" onClick={closeMenu}>
                  Log in
                </Link>
                <Link to="/" className="btn-dark btn-sm" onClick={closeMenu}>
                  Get Started →
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default NavBar;
