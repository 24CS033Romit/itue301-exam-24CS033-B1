import { useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
  extractErrorMessage,
  getAgentParcels,
  getHubsWithCacheInfo,
  toggleHubStatus,
  updateParcelStatus,
} from '../services/api';

const STATUS_COLOR_MAP = {
  booked: {
    backgroundColor: '#dbeafe',
    color: '#1d4ed8',
    borderColor: '#93c5fd',
  },
  'in-transit': {
    backgroundColor: '#ffedd5',
    color: '#c2410c',
    borderColor: '#fdba74',
  },
  'out-for-delivery': {
    backgroundColor: '#f3e8ff',
    color: '#7e22ce',
    borderColor: '#d8b4fe',
  },
  delivered: {
    backgroundColor: '#dcfce7',
    color: '#15803d',
    borderColor: '#86efac',
  },
  cancelled: {
    backgroundColor: '#f3f4f6',
    color: '#4b5563',
    borderColor: '#d1d5db',
  },
};

const DELIVERY_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const NEXT_STATUS_MAP = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

const FILTER_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

function formatDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function AgentPanel() {
  const { customer, role, token, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [parcelsLoading, setParcelsLoading] = useState(true);
  const [parcelsError, setParcelsError] = useState('');
  const [parcelFeedback, setParcelFeedback] = useState('');
  const [updatingParcelId, setUpdatingParcelId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');
  const [hubFeedback, setHubFeedback] = useState('');
  const [hubCacheStatus, setHubCacheStatus] = useState(null);
  const [confirmHubId, setConfirmHubId] = useState(null);
  const [updatingHubId, setUpdatingHubId] = useState(null);

  const handleUnauthorized = useCallback(() => {
    logout();
    navigate('/', { replace: true });
  }, [logout, navigate]);

  const loadParcels = useCallback(async () => {
    setParcelsLoading(true);
    setParcelsError('');

    try {
      const result = await getAgentParcels(token);
      setParcels(result.data || []);
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized();
        return;
      }
      setParcelsError(
        extractErrorMessage(err, 'Unable to load parcels for operations.')
      );
    } finally {
      setParcelsLoading(false);
    }
  }, [token, handleUnauthorized]);

  const loadHubs = useCallback(async () => {
    setHubsLoading(true);
    setHubsError('');

    try {
      const result = await getHubsWithCacheInfo();
      setHubs(result.data || []);
      setHubCacheStatus(result.cacheStatus);
    } catch (err) {
      setHubsError(extractErrorMessage(err, 'Unable to load courier hubs.'));
    } finally {
      setHubsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function fetchInitialDashboard() {
      const [parcelsResult, hubsResult] = await Promise.allSettled([
        getAgentParcels(token),
        getHubsWithCacheInfo(),
      ]);

      if (!isMounted) return;

      if (parcelsResult.status === 'fulfilled') {
        setParcels(parcelsResult.value.data || []);
      } else {
        const err = parcelsResult.reason;
        if (err?.response?.status === 401) {
          handleUnauthorized();
          return;
        }
        setParcelsError(
          extractErrorMessage(err, 'Unable to load parcels for operations.')
        );
      }
      setParcelsLoading(false);

      if (hubsResult.status === 'fulfilled') {
        setHubs(hubsResult.value.data || []);
        setHubCacheStatus(hubsResult.value.cacheStatus);
      } else {
        setHubsError(
          extractErrorMessage(hubsResult.reason, 'Unable to load courier hubs.')
        );
      }
      setHubsLoading(false);
    }

    fetchInitialDashboard();
    return () => {
      isMounted = false;
    };
  }, [token, handleUnauthorized]);

  const handleAdvanceStatus = async (parcel) => {
    const nextStatus = NEXT_STATUS_MAP[parcel.status];
    if (!nextStatus || updatingParcelId) return;

    setUpdatingParcelId(parcel._id);
    setParcelsError('');
    setParcelFeedback('');

    try {
      const result = await updateParcelStatus(parcel._id, nextStatus, token);
      const updated = result.data;

      setParcels((prev) =>
        prev.map((item) =>
          item._id === parcel._id
            ? { ...item, ...updated, originHubId: item.originHubId }
            : item
        )
      );
      setParcelFeedback(
        `Parcel ${parcel.trackingId} moved to "${updated.status}".`
      );
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized();
        return;
      }
      setParcelsError(
        extractErrorMessage(err, 'Unable to update parcel status.')
      );
    } finally {
      setUpdatingParcelId(null);
    }
  };

  const handleConfirmToggleHub = async (hub) => {
    if (updatingHubId) return;

    setUpdatingHubId(hub._id);
    setHubsError('');
    setHubFeedback('');

    try {
      const result = await toggleHubStatus(hub._id, token);
      const updatedHub = result.data;

      setHubs((prev) =>
        prev.map((item) => (item._id === hub._id ? updatedHub : item))
      );
      setConfirmHubId(null);
      setHubCacheStatus(null);
      setHubFeedback(
        `${updatedHub.name} is now ${
          updatedHub.isOperational ? 'Operational' : 'Not Operational'
        }. Server hub cache invalidated — click Refresh Hubs to observe X-Cache: MISS.`
      );
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized();
        return;
      }
      setHubsError(
        extractErrorMessage(err, 'Unable to update hub operational status.')
      );
    } finally {
      setUpdatingHubId(null);
    }
  };

  const statusCounts = {
    All: parcels.length,
    booked: parcels.filter((p) => p.status === 'booked').length,
    'in-transit': parcels.filter((p) => p.status === 'in-transit').length,
    'out-for-delivery': parcels.filter((p) => p.status === 'out-for-delivery')
      .length,
    delivered: parcels.filter((p) => p.status === 'delivered').length,
    cancelled: parcels.filter((p) => p.status === 'cancelled').length,
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredParcels = parcels.filter((parcel) => {
    const matchesStatus =
      statusFilter === 'All' || parcel.status === statusFilter;
    if (!matchesStatus) return false;
    if (!normalizedQuery) return true;

    const trackingMatch = parcel.trackingId
      ?.toLowerCase()
      .includes(normalizedQuery);
    const destMatch = parcel.destinationCity
      ?.toLowerCase()
      .includes(normalizedQuery);
    const hubMatch = parcel.originHubId?.name
      ?.toLowerCase()
      .includes(normalizedQuery);
    return Boolean(trackingMatch || destMatch || hubMatch);
  });

  const operationalHubCount = hubs.filter((h) => h.isOperational).length;
  const inactiveHubCount = hubs.length - operationalHubCount;

  return (
    <section className="page-container agent-dashboard">
      <header className="page-header page-header-row">
        <div>
          <span className="eyebrow-label accent">OPERATIONS CONSOLE</span>
          <h1>Agent Dashboard</h1>
          <p className="subtitle">
            Manage parcel movement, monitor delivery progress, and maintain hub
            operations.
          </p>
        </div>

        <div className="agent-identity-pill">
          <span className="agent-identity-label">Signed in</span>
          <strong>
            {customer?.name || customer?.email || 'Agent'} ·{' '}
            <span className="capitalize">{role}</span>
          </strong>
        </div>
      </header>

      {/* Live Summary Metrics (shown only when real parcel data is loaded) */}
      {!parcelsLoading && !parcelsError && (
        <div className="agent-summary-grid" aria-label="Parcel status summary">
          <div className="summary-card">
            <span className="summary-label">Total Parcels</span>
            <strong className="summary-value">{statusCounts.All}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Booked</span>
            <strong className="summary-value">{statusCounts.booked}</strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">In Transit</span>
            <strong className="summary-value">
              {statusCounts['in-transit']}
            </strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Out for Delivery</span>
            <strong className="summary-value">
              {statusCounts['out-for-delivery']}
            </strong>
          </div>
          <div className="summary-card">
            <span className="summary-label">Delivered</span>
            <strong className="summary-value">{statusCounts.delivered}</strong>
          </div>
        </div>
      )}

      {/* Parcel Operations Section */}
      <div className="card agent-section-card">
        <div className="agent-card-header">
          <div>
            <h2>Parcel Operations</h2>
            <p className="subtitle">
              Advance active shipments sequentially: booked → in-transit →
              out-for-delivery → delivered.
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={loadParcels}
            disabled={parcelsLoading}
          >
            {parcelsLoading ? 'Refreshing...' : 'Refresh Parcels'}
          </button>
        </div>

        {!parcelsLoading && !parcelsError && parcels.length > 0 && (
          <div className="agent-toolbar">
            <div className="filter-pills" role="group" aria-label="Filter parcels by status">
              {FILTER_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`filter-pill ${
                    statusFilter === option ? 'active' : ''
                  }`}
                  onClick={() => setStatusFilter(option)}
                >
                  <span className="capitalize">{option}</span>
                  <span className="filter-pill-count">
                    {statusCounts[option]}
                  </span>
                </button>
              ))}
            </div>

            <input
              type="search"
              className="agent-search-input"
              aria-label="Search parcels"
              placeholder="Search tracking ID, destination, or hub..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        )}

        {parcelsError && <p className="alert-error">{parcelsError}</p>}
        {parcelFeedback && <div className="alert-success">{parcelFeedback}</div>}

        {parcelsLoading ? (
          <div className="empty-state">Loading parcels...</div>
        ) : parcelsError ? null : parcels.length === 0 ? (
          <div className="empty-state">
            No parcels found in the system yet.
          </div>
        ) : filteredParcels.length === 0 ? (
          <div className="empty-state">
            <p>No parcels match your current filter.</p>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => {
                setStatusFilter('All');
                setSearchQuery('');
              }}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="agent-table-wrap">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Tracking ID</th>
                  <th>Destination City</th>
                  <th>Weight</th>
                  <th>Service Type</th>
                  <th>Current Status</th>
                  <th>Charge</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredParcels.map((parcel) => {
                  const nextStatus = NEXT_STATUS_MAP[parcel.status];
                  const isUpdating = updatingParcelId === parcel._id;
                  const badgeStyle =
                    STATUS_COLOR_MAP[parcel.status] || STATUS_COLOR_MAP.cancelled;
                  const flowIndex = DELIVERY_FLOW.indexOf(parcel.status);

                  return (
                    <tr key={parcel._id}>
                      <td>
                        <strong className="table-tracking-id">
                          {parcel.trackingId}
                        </strong>
                        {parcel.originHubId?.name && (
                          <span className="table-subtext">
                            From {parcel.originHubId.name}
                          </span>
                        )}
                        {parcel.createdAt && (
                          <span className="table-subtext">
                            {formatDate(parcel.createdAt)}
                          </span>
                        )}
                      </td>
                      <td>{parcel.destinationCity}</td>
                      <td>{parcel.weightKg} kg</td>
                      <td>
                        {parcel.serviceType === 'express' ? (
                          <span className="express-tag">EXPRESS</span>
                        ) : (
                          <span className="capitalize">{parcel.serviceType}</span>
                        )}
                      </td>
                      <td>
                        <div className="status-cell">
                          <span className="status-badge" style={badgeStyle}>
                            {parcel.status}
                          </span>
                          {flowIndex !== -1 && (
                            <div
                              className="flow-track"
                              aria-label={`Delivery stage ${flowIndex + 1} of 4`}
                            >
                              {DELIVERY_FLOW.map((step, idx) => (
                                <span
                                  key={step}
                                  className={`flow-dot ${
                                    idx <= flowIndex ? 'completed' : ''
                                  }`}
                                  title={step}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                      <td>₹{parcel.charge}</td>
                      <td>
                        {nextStatus ? (
                          <button
                            type="button"
                            className="btn-blue btn-sm"
                            onClick={() => handleAdvanceStatus(parcel)}
                            disabled={Boolean(updatingParcelId)}
                          >
                            {isUpdating
                              ? 'Updating...'
                              : `Mark ${nextStatus}`}
                          </button>
                        ) : (
                          <span className="table-muted capitalize">
                            {parcel.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Hub Operations Section */}
      <div className="card agent-section-card">
        <div className="agent-card-header">
          <div>
            <h2>Hub Operations</h2>
            <p className="subtitle">
              Enable or disable hub availability. Updating a hub automatically
              invalidates the server hub cache.
            </p>
          </div>
          <div className="hub-header-actions">
            {!hubsLoading && !hubsError && hubs.length > 0 && (
              <span className="hub-summary-chip">
                {operationalHubCount} Operational · {inactiveHubCount} Inactive
              </span>
            )}
            {hubCacheStatus && (
              <span
                className={`cache-chip ${
                  hubCacheStatus === 'HIT' ? 'hit' : 'miss'
                }`}
              >
                X-Cache: {hubCacheStatus}
              </span>
            )}
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={loadHubs}
              disabled={hubsLoading}
            >
              {hubsLoading ? 'Refreshing...' : 'Refresh Hubs'}
            </button>
          </div>
        </div>

        {hubsError && <p className="alert-error">{hubsError}</p>}
        {hubFeedback && <div className="alert-success">{hubFeedback}</div>}

        {hubsLoading ? (
          <div className="empty-state">Loading hubs...</div>
        ) : hubsError ? null : hubs.length === 0 ? (
          <div className="empty-state">No hubs found.</div>
        ) : (
          <div className="agent-table-wrap">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Hub Name</th>
                  <th>City</th>
                  <th>Pincode</th>
                  <th>Operational Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {hubs.map((hub) => {
                  const isConfirming = confirmHubId === hub._id;
                  const isUpdating = updatingHubId === hub._id;

                  return (
                    <tr key={hub._id}>
                      <td>
                        <strong>{hub.name}</strong>
                      </td>
                      <td>{hub.city}</td>
                      <td>{hub.pincode}</td>
                      <td>
                        <span
                          className={`hub-status-pill ${
                            hub.isOperational ? 'operational' : 'inactive'
                          }`}
                        >
                          {hub.isOperational
                            ? 'Operational'
                            : 'Not Operational'}
                        </span>
                      </td>
                      <td>
                        {isConfirming ? (
                          <div className="inline-confirm">
                            <button
                              type="button"
                              className="btn-blue btn-sm"
                              onClick={() => handleConfirmToggleHub(hub)}
                              disabled={isUpdating}
                            >
                              {isUpdating
                                ? 'Saving...'
                                : `Confirm ${
                                    hub.isOperational ? 'Disable' : 'Enable'
                                  }`}
                            </button>
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() => setConfirmHubId(null)}
                              disabled={isUpdating}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={() => {
                              setHubFeedback('');
                              setHubsError('');
                              setConfirmHubId(hub._id);
                            }}
                            disabled={Boolean(updatingHubId)}
                          >
                            {hub.isOperational ? 'Disable' : 'Enable'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default AgentPanel;
