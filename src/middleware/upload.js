const multer = require('multer');
const { ApiError } = require('../utils/response');

const MAX_BYTES = 4 * 1024 * 1024; // Vercel accepts request bodies up to 4.5 MB

// The file stays in memory until the form is valid, then file.service stores it.
const uploader = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES, files: 1 } });

// Accepts one optional image in the form field "photo".
function singlePhoto(req, res, next) {
  uploader.single('photo')(req, res, (err) => {
    if (!err) {
      const isFlat = Object.values(req.body).every((value) => typeof value === 'string');
      return next(req.is('multipart') && !isFlat ? new ApiError(400, 'Send each form field once') : undefined);
    }
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(new ApiError(413, 'Photo must be 4 MB or smaller', { photo: 'Max 4 MB' }));
    }
    return next(new ApiError(400, 'The upload is not valid'));
  });
}

module.exports = { singlePhoto };
