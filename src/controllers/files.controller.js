const files = require('../services/file.service');

// GET /uploads/:name. A name is never reused, so browsers may keep the photo.
async function download(req, res) {
  const file = await files.get(req.params.name);
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.set('X-Content-Type-Options', 'nosniff');
  return res.type(file.mimeType).send(file.content);
}

module.exports = { download };
