const admin = require('../services/admin.service');
const assistant = require('../services/assistant.service');
const { ok } = require('../utils/response');

const stats = async (req, res) => ok(res, await admin.stats(req.user));
const chat = async (req, res) => ok(res, await assistant.chat(req.body?.messages, req.user));

module.exports = { stats, chat };
