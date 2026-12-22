const express = require('express');
const savedItems = require('../controllers/saved-items.controller');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const { asyncHandler } = require('../utils/response');

const router = express.Router();

// Students: their own saved items (SAV-2 to SAV-6)
router.use(requireAuth, requireRole('STUDENT'));

router.get('/', asyncHandler(savedItems.list));
router.post('/', asyncHandler(savedItems.create));
router.delete('/', asyncHandler(savedItems.clear));
router.get('/:id', asyncHandler(savedItems.getOne));
router.put('/:id', asyncHandler(savedItems.update));
router.delete('/:id', asyncHandler(savedItems.remove));

module.exports = router;
