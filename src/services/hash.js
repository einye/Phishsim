const crypto = require('crypto');

function hashInput(input) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.createHash('sha256').update(salt + String(input)).digest('hex');
  return { salt, hash };
}

module.exports = { hashInput };
