import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import hero3dImg from '../assets/swiftparcel-hero-3d.jpg';
import { AuthContext } from '../context/AuthContext';

const TRUST_HIGHLIGHTS = [
  {
    title: 'Reliable parcel booking',
    caption: 'Clear origin, weight, and service selection',
  },
  {
    title: 'Shipment visibility',
    caption: 'Live status stages from dispatch to delivery',
  },
  {
    title: 'Secure account access',
    caption: 'Role-protected customer and agent portals',
  },
  {
    title: 'Operational hub network',
    caption: 'Verified active hubs before every booking',
  },
];

const SERVICES = [
  {
    title: 'Easy Booking',
    description: 'Book parcels through a simple and clear booking experience.',
    to: '/book',
    actionLabel: 'Book a Parcel →',
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5" />
        <path d="M12 22V12" />
      </svg>
    ),
  },
  {
    title: 'Shipment Tracking',
    description: 'View the current status of your shipments.',
    to: '/my-parcels',
    actionLabel: 'View My Parcels →',
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
  },
  {
    title: 'Delivery Management',
    description: 'Manage your parcels from one place.',
    to: '/my-parcels',
    actionLabel: 'Manage Shipments →',
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
];

const HOW_IT_WORKS = [
  {
    number: '01',
    title: 'Book your parcel.',
    description:
      'Choose an operational origin hub, enter destination city and package weight, and select Standard or Express service.',
  },
  {
    number: '02',
    title: 'Track your shipment.',
    description:
      'Monitor real-time status milestones in My Parcels as shipments advance from booked to in-transit and out-for-delivery.',
  },
  {
    number: '03',
    title: 'Manage your delivery.',
    description:
      'Filter shipments by status or cancel eligible booked parcels directly from your customer dashboard.',
  },
];

function HomePage() {
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();
  const [quickDestination, setQuickDestination] = useState('');
  const [quickWeight, setQuickWeight] = useState('');

  const handleQuickBook = (e) => {
    e.preventDefault();
    navigate('/book', {
      state: {
        destinationCity: quickDestination.trim(),
        weightKg: quickWeight.trim(),
      },
    });
  };

  return (
    <div className="home-page">
      {/* Editorial Asymmetric Hero */}
      <section className="hero-editorial">
        <div className="home-container">
          <div className="hero-grid">
            <div className="hero-copy">
              <span className="eyebrow-label">COURIER &amp; LOGISTICS</span>
              <h1 className="hero-title">
                Send Anything.
                <br />
                <span className="accent-orange">Anywhere.</span>
              </h1>
              <p className="hero-desc">
                From everyday deliveries to important shipments, SwiftParcel makes
                booking, tracking and managing your parcels effortless.
              </p>
              <div className="hero-actions">
                <Link to="/book" className="btn-primary">
                  Book a Parcel →
                </Link>
                <Link to="/my-parcels" className="btn-secondary">
                  Track Shipment
                </Link>
              </div>
            </div>

            <div className="hero-visual-wrap">
              <img
                src={hero3dImg}
                alt="3D isometric SwiftParcel sorting hub with parcel conveyor and courier delivery van"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Quick Booking Strip */}
      <section className="quick-book-section" aria-label="Quick booking">
        <div className="home-container">
          <form onSubmit={handleQuickBook} className="quick-book-pill">
            <div className="quick-field">
              <span className="quick-field-icon" aria-hidden="true">
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </span>
              <input
                type="text"
                aria-label="Destination city"
                placeholder="Destination city (e.g., Mumbai)"
                value={quickDestination}
                onChange={(e) => setQuickDestination(e.target.value)}
              />
            </div>

            <div className="quick-field">
              <span className="quick-field-icon" aria-hidden="true">
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                </svg>
              </span>
              <input
                type="number"
                min="0.1"
                max="30"
                step="0.1"
                aria-label="Parcel weight in kg"
                placeholder="Weight (0.1 – 30 kg)"
                value={quickWeight}
                onChange={(e) => setQuickWeight(e.target.value)}
              />
            </div>

            <div className="quick-field">
              <input
                type="text"
                readOnly
                aria-label="Hub selection note"
                value="Operational hubs"
              />
            </div>

            <button type="submit" className="btn-primary quick-book-btn">
              Book Shipment →
            </button>
          </form>
        </div>
      </section>

      {/* Trust & Service Highlights */}
      <section className="trust-strip-section">
        <div className="home-container">
          <div className="trust-strip">
            {TRUST_HIGHLIGHTS.map((item) => (
              <div key={item.title} className="trust-item">
                <span className="trust-title">{item.title}</span>
                <span className="trust-caption">{item.caption}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Services Section */}
      <section className="services-section">
        <div className="home-container">
          <div className="services-layout">
            <div className="services-intro">
              <span className="eyebrow-label accent">OUR SERVICES</span>
              <h2 className="editorial-section-title">Shipping made simpler.</h2>
              <p className="subtitle">
                Every stage of courier dispatch—from fare calculation to status
                tracking—is designed with clarity and precision.
              </p>
            </div>

            <div className="services-list">
              {SERVICES.map((service) => (
                <article key={service.title} className="service-row">
                  <span className="service-icon-box">{service.icon}</span>
                  <div className="service-row-content">
                    <h3>{service.title}</h3>
                    <p>{service.description}</p>
                  </div>
                  <Link to={service.to} className="service-row-link">
                    {service.actionLabel}
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="steps-section">
        <div className="home-container">
          <div className="steps-header">
            <span className="eyebrow-label accent">HOW IT WORKS</span>
            <h2 className="editorial-section-title">
              From hub dispatch to final delivery
            </h2>
          </div>

          <div className="steps-grid">
            {HOW_IT_WORKS.map((item) => (
              <article key={item.number} className="step-block">
                <span className="step-num">{item.number}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Final Call To Action */}
      <section className="final-cta-section">
        <div className="home-container">
          <div className="final-cta-inner">
            <div className="final-cta-copy">
              <span className="eyebrow-label on-dark">READY TO SHIP</span>
              <h2>Your next delivery starts here.</h2>
              <p>
                Book your shipment and manage your parcels with SwiftParcel.
              </p>
            </div>
            <Link to={token ? '/book' : '/'} className="btn-primary">
              Get Started →
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="site-footer">
        <div className="home-container">
          <div className="footer-inner">
            <div className="footer-brand">
              <Link to="/home" className="brand-lockup">
                <span className="brand-icon on-dark" aria-hidden="true">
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
                <span className="brand-name on-dark">
                  SwiftParcel<span className="brand-dot">.</span>
                </span>
              </Link>
              <p className="footer-desc">
                Courier booking and shipment tracking built for reliable parcel
                delivery across operational hubs.
              </p>
            </div>

            <div className="footer-nav">
              <span className="footer-nav-title">Navigation</span>
              <nav className="footer-links" aria-label="Footer Navigation">
                <Link to="/home">Home</Link>
                <Link to="/book">Book Parcel</Link>
                <Link to="/my-parcels">My Parcels</Link>
                <Link to="/">Login</Link>
              </nav>
            </div>
          </div>

          <div className="footer-bottom">
            © 2026 SwiftParcel Logistics. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default HomePage;
