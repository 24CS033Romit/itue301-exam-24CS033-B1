const parcelEvents = require('../events/parcelEvents');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function handleParcelBooked(payload, delayMs = 2000) {
  try {
    if (
      !payload ||
      !payload.trackingId ||
      !payload.destinationCity ||
      !payload.customerEmail
    ) {
      throw new Error('Missing required fields in parcel-booked payload');
    }

    const { trackingId, destinationCity, customerEmail } = payload;

    console.log(
      `[NOTIFY] start [${new Date().toISOString()}] trackingId=${trackingId} destination=${destinationCity} email=${customerEmail}`
    );

    await delay(delayMs);

    console.log(
      `[NOTIFY] done [${new Date().toISOString()}] trackingId=${trackingId} email=${customerEmail}`
    );
  } catch (error) {
    console.error(
      `[NOTIFY] error [${new Date().toISOString()}]: ${error.message}`
    );
  }
}

// Register listener once when module is imported at server startup
if (parcelEvents.listenerCount('parcel-booked') === 0) {
  parcelEvents.on('parcel-booked', (payload) => {
    void handleParcelBooked(payload);
  });
}

module.exports = {
  handleParcelBooked,
};
