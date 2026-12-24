const express = require('express');
const rateLimit = require('express-rate-limit');
const reports = require('../controllers/reports.controller');
const claims = require('../controllers/claims.controller');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const { singlePhoto } = require('../middleware/upload');
const { asyncHandler } = require('../utils/response');

const router = express.Router();

router.use(requireAuth);

// AI-4: at most 20 AI suggestions per day for each user
const suggestLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => String(req.user.id),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'You have used the AI helper 20 times today. Please fill the form yourself.' },
});

router.get('/', asyncHandler(reports.list));
router.get('/mine', asyncHandler(reports.mine)); // before "/:id" so "mine" is not read as an id
router.get('/:id', asyncHandler(reports.getOne));
router.post('/', singlePhoto, asyncHandler(reports.create));
router.post('/suggest', suggestLimiter, singlePhoto, asyncHandler(reports.suggest));
router.put('/:id', singlePhoto, asyncHandler(reports.update));
router.delete('/:id', asyncHandler(reports.remove));

// DSH-4: admin moves a report through its status lifecycle
router.patch('/:id/status', requireRole('ADMIN'), asyncHandler(reports.changeStatus));

// A student claims a found item (CLM-1 to CLM-3)
router.post('/:id/claims', requireRole('STUDENT'), singlePhoto, asyncHandler(claims.create));

module.exports = router;
