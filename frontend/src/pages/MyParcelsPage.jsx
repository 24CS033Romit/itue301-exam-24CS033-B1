import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { AuthContext } from '../context/AuthContext';
import { cancelParcel, getMyParcels } from '../services/api';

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
      setLoading(true);
      setError('');

      try {
        const result = await getMyParcels(token);
        if (isMounted) {
          setParcels(result.data || []);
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
        err.response?.data?.message || 'Unable to cancel parcel. Please try again.'
      );
    }
  };

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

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
      </div>

      {loading && (
        <div className="card empty-state">
          <p>Loading your parcels...</p>
        </div>
      )}

      {!loading && error && <p className="alert-error">{error}</p>}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="card empty-state">
          <p>No parcels found for the selected filter.</p>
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
