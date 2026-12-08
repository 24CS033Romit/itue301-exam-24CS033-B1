const express = require('express');
const {
  createParcel,
  getAllParcels,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
} = require('../controllers/parcelController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

const router = express.Router();

router.post('/', authGuard, authorize('customer'), validateParcel, createParcel);
router.get('/', authGuard, authorize('agent'), getAllParcels);
router.get('/my', authGuard, authorize('customer'), getMyParcels);
router.patch('/:id/cancel', authGuard, cancelParcel);
router.patch('/:id/status', authGuard, authorize('agent'), updateParcelStatus);

module.exports = router;
