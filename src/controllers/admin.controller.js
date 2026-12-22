const admin = require('../services/admin.service');
const { ok } = require('../utils/response');

const stats = async (req, res) => ok(res, await admin.stats(req.user));

module.exports = { stats };
