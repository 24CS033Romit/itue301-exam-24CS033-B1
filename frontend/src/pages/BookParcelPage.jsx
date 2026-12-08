import { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { createParcel, extractErrorMessage, getHubs } from '../services/api';

function BookParcelPage() {
  const { token, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = location.state || {};

  const [hubs, setHubs] = useState([]);
  const [loadingHubs, setLoadingHubs] = useState(true);
  const [hubLoadError, setHubLoadError] = useState('');
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState(
    prefill.destinationCity || ''
  );
  const [weightKg, setWeightKg] = useState(prefill.weightKg || '1');
  const [serviceType, setServiceType] = useState('standard');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchOperationalHubs() {
      try {
        const result = await getHubs();
        const operationalHubs = (result.data || []).filter(
          (hub) => hub.isOperational
        );

        if (isMounted) {
          setHubs(operationalHubs);
          setHubLoadError('');
          if (operationalHubs.length > 0) {
            setOriginHubId(operationalHubs[0]._id);
          }
        }
      } catch (err) {
        if (isMounted) {
          setHubLoadError(
            extractErrorMessage(
              err,
              'Unable to load operational hubs. Please refresh and try again.'
            )
          );
        }
      } finally {
        if (isMounted) {
          setLoadingHubs(false);
        }
      }
    }

    fetchOperationalHubs();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleRetryHubs = async () => {
    setLoadingHubs(true);
    setHubLoadError('');
    try {
      const result = await getHubs();
      const operationalHubs = (result.data || []).filter(
        (hub) => hub.isOperational
      );
      setHubs(operationalHubs);
      if (operationalHubs.length > 0) {
        setOriginHubId(operationalHubs[0]._id);
      }
    } catch (err) {
      setHubLoadError(
        extractErrorMessage(
          err,
          'Unable to load operational hubs. Please refresh and try again.'
        )
      );
    } finally {
      setLoadingHubs(false);
    }
  };

  // Derived dynamically during render (never stored in separate state)
  const numericWeight = Number(weightKg);
  const isValidWeight =
    Number.isFinite(numericWeight) && numericWeight >= 0.1 && numericWeight <= 30;
  const baseFare = 50;
  const weightFare =
    Number.isFinite(numericWeight) && numericWeight > 0
      ? 20 * numericWeight
      : 0;
  const subtotalFare =
    Number.isFinite(numericWeight) && numericWeight > 0
      ? baseFare + weightFare
      : 0;
  const estimatedCharge =
    Number.isFinite(numericWeight) && numericWeight > 0
      ? Math.round(subtotalFare * (serviceType === 'express' ? 1.5 : 1))
      : 0;

  const selectedHub = hubs.find((h) => h._id === originHubId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!originHubId || !destinationCity.trim() || !isValidWeight) {
      setError(
        'Please select an origin hub, enter a destination city, and provide a weight between 0.1 and 30 kg.'
      );
      setBookedParcel(null);
      return;
    }

    setError('');
    setBookedParcel(null);
    setSubmitting(true);

    try {
      const result = await createParcel(
        {
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: numericWeight,
          serviceType,
        },
        token
      );

      setBookedParcel(result.data);
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      setError(
        extractErrorMessage(err, 'Unable to book parcel. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header page-header-row">
        <div>
          <span className="eyebrow-label accent">NEW SHIPMENT</span>
          <h1>Book a Parcel</h1>
          <p className="subtitle">
            Select an operational origin hub, enter shipment details, and confirm
            your courier booking.
          </p>
        </div>

        <Link to="/my-parcels" className="btn-secondary btn-sm">
          View My Parcels →
        </Link>
      </div>

      <div className="booking-layout">
        <div className="card">
          <form onSubmit={handleSubmit} className="form" noValidate>
            {hubLoadError && (
              <div className="alert-error alert-with-action">
                <span>{hubLoadError}</span>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={handleRetryHubs}
                  disabled={loadingHubs}
                >
                  {loadingHubs ? 'Retrying...' : 'Retry'}
                </button>
              </div>
            )}

            {error && <p className="alert-error">{error}</p>}

            <div className="form-group">
              <label htmlFor="origin-hub">Origin Hub</label>
              <select
                id="origin-hub"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                disabled={loadingHubs || hubs.length === 0}
                required
              >
                {loadingHubs ? (
                  <option value="">Loading operational hubs...</option>
                ) : hubs.length === 0 ? (
                  <option value="">No operational hubs available</option>
                ) : (
                  hubs.map((hub) => (
                    <option key={hub._id} value={hub._id}>
                      {hub.name} ({hub.city})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="destination-city">Destination City</label>
              <input
                id="destination-city"
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="e.g., Mumbai"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="weight-kg">Weight (kg)</label>
                <input
                  id="weight-kg"
                  type="number"
                  min="0.1"
                  max="30"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="service-type">Service Type</label>
                <select
                  id="service-type"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                >
                  <option value="standard">Standard (1.0x)</option>
                  <option value="express">Express (1.5x)</option>
                </select>
              </div>
            </div>

            <div className="fare-box" aria-live="polite">
              <span className="fare-label">Estimated Charge</span>
              <strong className="fare-amount">₹{estimatedCharge}</strong>
            </div>

            <button
              type="submit"
              className="btn-primary btn-full"
              disabled={submitting || loadingHubs || hubs.length === 0}
            >
              {submitting ? 'Booking Parcel...' : 'Confirm Booking →'}
            </button>
          </form>

          {bookedParcel && (
            <div className="alert-success">
              <strong>Parcel booked successfully!</strong>
              <p>
                Tracking ID: <strong>{bookedParcel.trackingId}</strong> |
                Destination: {bookedParcel.destinationCity} | Server Charge: ₹
                {bookedParcel.charge}
              </p>
              <div className="booking-success-link">
                <Link to="/my-parcels" className="btn-link">
                  Track in My Parcels →
                </Link>
              </div>
            </div>
          )}
        </div>

        <aside className="card booking-aside-card">
          <div className="booking-aside-header">
            <span className="eyebrow-label accent">FARE BREAKDOWN</span>
            <h2>Live Shipment Summary</h2>
          </div>

          <dl className="fare-breakdown">
            <div className="fare-row">
              <dt>Origin Hub</dt>
              <dd>{selectedHub ? `${selectedHub.name} (${selectedHub.city})` : '—'}</dd>
            </div>
            <div className="fare-row">
              <dt>Destination</dt>
              <dd>{destinationCity.trim() || '—'}</dd>
            </div>
            <div className="fare-row">
              <dt>Base Handling Fee</dt>
              <dd>₹{Number.isFinite(numericWeight) && numericWeight > 0 ? baseFare : 0}</dd>
            </div>
            <div className="fare-row">
              <dt>Weight Charge (₹20 × {Number.isFinite(numericWeight) && numericWeight > 0 ? numericWeight : 0} kg)</dt>
              <dd>₹{Math.round(weightFare)}</dd>
            </div>
            <div className="fare-row">
              <dt>Service Multiplier</dt>
              <dd className="capitalize">
                {serviceType} ({serviceType === 'express' ? '1.5×' : '1.0×'})
              </dd>
            </div>
            <div className="fare-row total">
              <dt>Estimated Total</dt>
              <dd>₹{estimatedCharge}</dd>
            </div>
          </dl>

          <p className="booking-note">
            Final charge and unique tracking ID are computed and verified on the
            SwiftParcel server upon confirmation. Allowed parcel weight: 0.1 kg –
            30 kg.
          </p>
        </aside>
      </div>
    </section>
  );
}

export default BookParcelPage;
