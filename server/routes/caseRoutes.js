const express = require('express');
const router = express.Router();
const { auth, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  getCases, getCase, createCase, scanDocument,
  confirmPriority, overridePriority, getStats,
  chatWithCaseAI, uploadEvidence
} = require('../controllers/caseController');

// Stats route must come before /:id to avoid conflict
router.get('/stats/overview', auth, getStats);

router.get('/', auth, getCases);
router.get('/:id', auth, getCase);

// Clerk routes
router.post('/scan-document', auth, authorize('clerk'), upload.single('document'), scanDocument);
router.post('/', auth, authorize('clerk'), createCase);
router.post('/:id/evidence', auth, authorize('clerk'), upload.array('evidence', 10), uploadEvidence);

// Judge routes
router.patch('/:id/confirm', auth, authorize('judge'), confirmPriority);
router.patch('/:id/override', auth, authorize('judge'), overridePriority);
router.post('/:id/chat', auth, authorize('judge'), chatWithCaseAI);

module.exports = router;
