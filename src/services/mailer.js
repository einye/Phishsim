const nodemailer = require('nodemailer');

function createTransport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'localhost',
    port: parseInt(process.env.SMTP_PORT || '1025', 10),
    secure: (process.env.SMTP_SECURE === 'true') || false,
    tls: { rejectUnauthorized: false }
  });
}

async function sendMail(opts) {
  const transporter = createTransport();
  const info = await transporter.sendMail(opts);
  console.log('Mail sent (demo):', info && info.messageId);
  return info;
}

module.exports = { sendMail };
