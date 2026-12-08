import { useContext, useState } from 'react';
import ParcelCard from '../components/ParcelCard';
import { AuthContext } from '../context/AuthContext';

const STATUS_OPTIONS = [
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

// Initial UI preview data for Task 1 (to be replaced with API data in Task 2)
const INITIAL_AGENT_PARCELS = [
  {
    trackingId: 'SP-2001',
    destinationCity: 'Bengaluru',
    weightKg: 3,
    serviceType: 'express',
    status: 'booked',
    charge: 165,
  },
  {
    trackingId: 'SP-2002',
    destinationCity: 'Jaipur',
    weightKg: 5,
    serviceType: 'standard',
    status: 'in-transit',
    charge: 150,
  },
  {
    trackingId: 'SP-2003',
    destinationCity: 'Hyderabad',
    weightKg: 2,
    serviceType: 'express',
    status: 'out-for-delivery',
    charge: 135,
  },
];

function AgentPanel() {
  const { customer } = useContext(AuthContext);
  const [parcels, setParcels] = useState(INITIAL_AGENT_PARCELS);

  const handleStatusChange = (trackingId, nextStatus) => {
    setParcels((prevParcels) =>
      prevParcels.map((parcel) =>
        parcel.trackingId === trackingId
          ? { ...parcel, status: nextStatus }
          : parcel
      )
    );
  };

  const handleCancel = (trackingId) => {
    handleStatusChange(trackingId, 'cancelled');
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Agent Operations Panel</h1>
        <p className="subtitle">
          Logged in as agent: {customer?.name || customer?.email || 'Agent'}
        </p>
      </div>

      <div className="parcel-grid">
        {parcels.map((parcel) => (
          <div key={parcel.trackingId} className="agent-parcel-item">
            <ParcelCard
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
            <div className="agent-status-control">
              <label htmlFor={`status-${parcel.trackingId}`}>Update Status</label>
              <select
                id={`status-${parcel.trackingId}`}
                value={parcel.status}
                onChange={(e) =>
                  handleStatusChange(parcel.trackingId, e.target.value)
                }
              >
                {STATUS_OPTIONS.map((statusOption) => (
                  <option key={statusOption} value={statusOption}>
                    {statusOption}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default AgentPanel;
