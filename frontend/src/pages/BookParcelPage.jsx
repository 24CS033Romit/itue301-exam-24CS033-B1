import { useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { createParcel, getHubs } from '../services/api';

function BookParcelPage() {
  const { token, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = location.state || {};

  const [hubs, setHubs] = useState([]);
  const [loadingHubs, setLoadingHubs] = useState(true);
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
      setLoadingHubs(true);
      try {
        const result = await getHubs();
        const operationalHubs = (result.data || []).filter(
          (hub) => hub.isOperational
        );

        if (isMounted) {
          setHubs(operationalHubs);
          if (operationalHubs.length > 0) {
            setOriginHubId(operationalHubs[0]._id);
          }
        }
      } catch {
        if (isMounted) {
          setError('Unable to load operational hubs. Please refresh and try again.');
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

  const numericWeight = Number(weightKg);
  const isValidWeight =
    Number.isFinite(numericWeight) && numericWeight >= 0.1 && numericWeight <= 30;
  const estimatedCharge =
    Number.isFinite(numericWeight) && numericWeight > 0
      ? Math.round((50 + 20 * numericWeight) * (serviceType === 'express' ? 1.5 : 1))
      : 0;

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
        err.response?.data?.message || 'Unable to book parcel. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container narrow">
      <div className="card">
        <div className="card-header">
          <span className="eyebrow-label accent">NEW SHIPMENT</span>
          <h1>Book a Parcel</h1>
          <p className="subtitle">
            Enter shipment details to view the estimated fare and confirm booking.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="form" noValidate>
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
                <option value="">Loading hubs...</option>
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
                <option value="standard">Standard</option>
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
            {submitting ? 'Booking Parcel...' : 'Confirm Booking'}
          </button>
        </form>

        {bookedParcel && (
          <div className="alert-success">
            <strong>Parcel booked successfully!</strong>
            <p>
              Tracking ID: <strong>{bookedParcel.trackingId}</strong> | Destination:{' '}
              {bookedParcel.destinationCity} | Server Charge: ₹{bookedParcel.charge}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default BookParcelPage;
