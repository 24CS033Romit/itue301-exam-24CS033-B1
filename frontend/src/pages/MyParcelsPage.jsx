import { useContext, useState } from 'react';
import ParcelCard from '../components/ParcelCard';
import { AuthContext } from '../context/AuthContext';

// Initial UI preview data for Task 1 (to be replaced with API data in Task 2)
const INITIAL_PARCELS = [
  {
    trackingId: 'SP-1001',
    destinationCity: 'Mumbai',
    weightKg: 2.5,
    serviceType: 'express',
    status: 'booked',
    charge: 150,
  },
  {
    trackingId: 'SP-1002',
    destinationCity: 'Pune',
    weightKg: 4,
    serviceType: 'standard',
    status: 'in-transit',
    charge: 130,
  },
  {
    trackingId: 'SP-1003',
    destinationCity: 'Delhi',
    weightKg: 1.5,
    serviceType: 'express',
    status: 'out-for-delivery',
    charge: 120,
  },
  {
    trackingId: 'SP-1004',
    destinationCity: 'Surat',
    weightKg: 3,
    serviceType: 'standard',
    status: 'delivered',
    charge: 110,
  },
];

function MyParcelsPage() {
  const { customer } = useContext(AuthContext);
  const [parcels, setParcels] = useState(INITIAL_PARCELS);

  const handleCancel = (trackingId) => {
    setParcels((prevParcels) =>
      prevParcels.map((parcel) =>
        parcel.trackingId === trackingId
          ? { ...parcel, status: 'cancelled' }
          : parcel
      )
    );
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>My Parcels</h1>
        <p className="subtitle">
          Showing shipments for {customer?.name || customer?.email || 'Customer'}
        </p>
      </div>

      {parcels.length === 0 ? (
        <div className="card empty-state">
          <p>No parcels booked yet.</p>
        </div>
      ) : (
        <div className="parcel-grid">
          {parcels.map((parcel) => (
            <ParcelCard
              key={parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default MyParcelsPage;
