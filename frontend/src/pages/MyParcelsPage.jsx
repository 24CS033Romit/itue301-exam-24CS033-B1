import { useCallback, useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { AuthContext } from '../context/AuthContext';
import { cancelParcel, extractErrorMessage, getMyParcels } from '../services/api';

const STATUS_FILTERS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

function MyParcelsPage() {
  const { customer, token, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    let isMounted = true;

    async function fetchParcels() {
      try {
        const result = await getMyParcels(token);
        if (isMounted) {
          setParcels(result.data || []);
          setError('');
        }
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (isMounted) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchParcels();
    return () => {
      isMounted = false;
    };
  }, [token, logout, navigate]);

  const handleRefresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getMyParcels(token);
      setParcels(result.data || []);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError('Unable to load your parcels. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  const handleCancel = async (parcelId) => {
    try {
      const result = await cancelParcel(parcelId, token);
      const updatedParcel = result.data;

      setParcels((prevParcels) =>
        prevParcels.map((parcel) =>
          parcel._id === parcelId ? updatedParcel : parcel
        )
      );
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      setError(
        extractErrorMessage(err, 'Unable to cancel parcel. Please try again.')
      );
    }
  };

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  const summary = {
    total: parcels.length,
    booked: parcels.filter((p) => p.status === 'booked').length,
    inProgress: parcels.filter(
      (p) => p.status === 'in-transit' || p.status === 'out-for-delivery'
    ).length,
    delivered: parcels.filter((p) => p.status === 'delivered').length,
  };

  return (
    <section className="page-container">
      <div className="page-header page-header-row">
        <div>
          <span className="eyebrow-label accent">SHIPMENT TRACKER</span>
          <h1>My Parcels</h1>
          <p className="subtitle">
            Showing shipments for {customer?.name || customer?.email || 'Customer'}
          </p>
        </div>

        <div className="my-parcels-controls">
          <div className="filter-control">
            <label htmlFor="status-filter">Filter by Status</label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_FILTERS.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={handleRefresh}
            disabled={loading}
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>

          <Link to="/book" className="btn-primary btn-sm">
            Book Parcel →
          </Link>
        </div>
      </div>

      {!loading && !error && parcels.length > 0 && (
        <div className="customer-summary-grid" aria-label="My shipment summary">
          <div className="summary-card">
            <span className="summary-label">Total Shipments</span>
            <strong className="summary-value">{summary.total}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Booked</span>
            <strong className="summary-value">{summary.booked}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Active Transit</span>
            <strong className="summary-value">{summary.inProgress}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Delivered</span>
            <strong className="summary-value">{summary.delivered}</strong>
          </div>
        </div>
      )}

      {loading && (
        <div className="card empty-state">
          <p>Loading your parcels...</p>
        </div>
      )}

      {!loading && error && (
        <div className="alert-error alert-with-action">
          <span>{error}</span>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={handleRefresh}
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && parcels.length === 0 && (
        <div className="card empty-state">
          <p>You have not booked any parcels yet.</p>
          <Link to="/book" className="btn-primary btn-sm">
            Book Your First Parcel →
          </Link>
        </div>
      )}

      {!loading && !error && parcels.length > 0 && filteredParcels.length === 0 && (
        <div className="card empty-state">
          <p>No parcels found for status &ldquo;{statusFilter}&rdquo;.</p>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => setStatusFilter('All')}
          >
            Show All Parcels
          </button>
        </div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={() => handleCancel(parcel._id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default MyParcelsPage;
