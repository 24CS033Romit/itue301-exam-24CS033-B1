const EventEmitter = require('events');

class ParcelEventEmitter extends EventEmitter {}

// Single shared EventEmitter instance across the backend
const parcelEvents = new ParcelEventEmitter();

module.exports = parcelEvents;
