import { useState } from 'react';

function BookParcelPage() {
  const [originHub, setOriginHub] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');
  const [error, setError] = useState('');
  const [bookingSummary, setBookingSummary] = useState(null);

  const numericWeight = Number(weightKg);
  const isValidWeight = Number.isFinite(numericWeight) && numericWeight > 0;
  const estimatedCharge = isValidWeight
    ? Math.round((50 + 20 * numericWeight) * (serviceType === 'express' ? 1.5 : 1))
    : 0;

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!originHub.trim() || !destinationCity.trim() || !isValidWeight) {
      setError('Please enter origin hub, destination city, and a valid weight greater than 0.');
      setBookingSummary(null);
      return;
    }

    setError('');
    setBookingSummary({
      originHub: originHub.trim(),
      destinationCity: destinationCity.trim(),
      weightKg: numericWeight,
      serviceType,
      charge: estimatedCharge,
    });
  };

  return (
    <section className="page-container narrow">
      <div className="card">
        <div className="card-header">
          <h1>Book a Parcel</h1>
          <p className="subtitle">
            Enter shipment details to view the instant courier fare and confirm booking.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="form" noValidate>
          {error && <p className="alert-error">{error}</p>}

          <div className="form-group">
            <label htmlFor="origin-hub">Origin Hub</label>
            <input
              id="origin-hub"
              type="text"
              value={originHub}
              onChange={(e) => setOriginHub(e.target.value)}
              placeholder="e.g., Ahmedabad Hub"
              required
            />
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

          <button type="submit" className="btn-primary btn-full">
            Confirm Booking
          </button>
        </form>

        {bookingSummary && (
          <div className="alert-success">
            <strong>Booking details prepared!</strong>
            <p>
              {bookingSummary.originHub} → {bookingSummary.destinationCity} |{' '}
              {bookingSummary.weightKg} kg ({bookingSummary.serviceType}) — ₹
              {bookingSummary.charge}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default BookParcelPage;
