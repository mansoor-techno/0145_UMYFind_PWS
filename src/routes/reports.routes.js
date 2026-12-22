const express = require('express');
const reports = require('../controllers/reports.controller');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const { singlePhoto } = require('../middleware/upload');
const { asyncHandler } = require('../utils/response');

const router = express.Router();

router.use(requireAuth);

router.get('/', asyncHandler(reports.list));
router.get('/mine', asyncHandler(reports.mine)); // before "/:id" so "mine" is not read as an id
router.get('/:id', asyncHandler(reports.getOne));
router.post('/', singlePhoto, asyncHandler(reports.create));
router.put('/:id', singlePhoto, asyncHandler(reports.update));
router.delete('/:id', asyncHandler(reports.remove));

// DSH-4: admin moves a report through its status lifecycle
router.patch('/:id/status', requireRole('ADMIN'), asyncHandler(reports.changeStatus));

module.exports = router;
