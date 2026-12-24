const express = require('express');
const rateLimit = require('express-rate-limit');
const admin = require('../controllers/admin.controller');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const { asyncHandler } = require('../utils/response');

const router = express.Router();

router.use(requireAuth, requireRole('ADMIN'));

// DSH-1, DSH-2: dashboard counters
router.get('/stats', asyncHandler(admin.stats));

// AST-1: chat assistant, at most 100 messages per day for each admin
const chatLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: 100,
  keyGenerator: (req) => String(req.user.id),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'You have sent 100 messages to the assistant today. Please continue tomorrow.' },
});
router.post('/assistant', chatLimiter, asyncHandler(admin.chat));

module.exports = router;
