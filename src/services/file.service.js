const crypto = require('crypto');
const path = require('path');
const files = require('../repositories/file.repository');
const { ApiError } = require('../utils/response');

const PREFIX = '/uploads/';
const TYPES = [
  { mimeType: 'image/jpeg', extension: '.jpg', signature: Buffer.from([0xff, 0xd8, 0xff]) },
  { mimeType: 'image/png', extension: '.png', signature: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
];

// SEC-5: the first bytes decide the type. The name and type sent by the browser can be faked.
const detectType = (buffer) => TYPES.find((t) => buffer.subarray(0, t.signature.length).equals(t.signature));

function checkImage(file) {
  if (file && !detectType(file.buffer)) {
    throw new ApiError(400, 'Photo must be a JPG or PNG image', { photo: 'Only JPG or PNG' });
  }
}

// Saves an uploaded photo under a random name and returns its public path, or null without a file.
async function store(file, transaction) {
  if (!file) return null;
  checkImage(file);
  const { mimeType, extension } = detectType(file.buffer);
  const name = crypto.randomBytes(16).toString('hex') + extension;
  await files.create({ name, mimeType, content: file.buffer }, transaction);
  return PREFIX + name;
}

async function remove(urls, transaction) {
  const names = [urls].flat().filter((url) => url && url.startsWith(PREFIX)).map((url) => path.posix.basename(url));
  if (names.length) await files.removeByNames(names, transaction);
}

async function get(name) {
  const file = await files.findByName(name);
  if (!file) throw new ApiError(404, 'File not found');
  return file;
}

module.exports = { store, remove, get, checkImage, detectType };
