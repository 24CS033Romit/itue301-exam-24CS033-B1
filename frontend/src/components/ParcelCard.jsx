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

function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const badgeStyle = STATUS_COLOR_MAP[status] || STATUS_COLOR_MAP.cancelled;
  const flowIndex = DELIVERY_FLOW.indexOf(status);

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div>
          <span className="parcel-label">Tracking ID</span>
          <h3 className="parcel-id">{trackingId}</h3>
        </div>
        <div className="parcel-badges">
          {serviceType === 'express' && (
            <span className="express-tag">EXPRESS</span>
          )}
          <span className="status-badge" style={badgeStyle}>
            {status}
          </span>
        </div>
      </div>

      {flowIndex !== -1 && (
        <div
          className="flow-track parcel-card-flow"
          aria-label={`Delivery stage ${flowIndex + 1} of 4`}
        >
          {DELIVERY_FLOW.map((step, idx) => (
            <span
              key={step}
              className={`flow-dot ${idx <= flowIndex ? 'completed' : ''}`}
              title={step}
            />
          ))}
        </div>
      )}

      <dl className="parcel-details">
        <div className="parcel-detail-row">
          <dt>Destination City</dt>
          <dd>{destinationCity}</dd>
        </div>
        <div className="parcel-detail-row">
          <dt>Weight</dt>
          <dd>{weightKg} kg</dd>
        </div>
        <div className="parcel-detail-row">
          <dt>Service Type</dt>
          <dd className="capitalize">{serviceType}</dd>
        </div>
        <div className="parcel-detail-row">
          <dt>Charge</dt>
          <dd>₹{charge}</dd>
        </div>
      </dl>

      {status === 'booked' && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn-danger"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}

export default ParcelCard;
