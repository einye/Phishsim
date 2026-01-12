const nodemailer = require('nodemailer');

function createTransport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'localhost',
    port: parseInt(process.env.SMTP_PORT || '1025', 10),
    secure: process.env.SMTP_SECURE === 'true',
    tls: { rejectUnauthorized: false }
  });
}

/**
 * Internal helper – do not use directly outside this file
 */
async function sendMail(opts) {
  const transporter = createTransport();
  const info = await transporter.sendMail(opts);
  console.log('Mail sent (demo):', info && info.messageId);
  return info;
}

/**
 * Public API for sending phishing emails
 * @param {Object} params
 * @param {string} params.to
 * @param {string} params.token
 * @param {Object} params.campaign
 */
async function sendPhishMail({ to, token, campaign }) {
  if (!to || !token) {
    throw new Error('sendPhishMail requires to + token');
  }

  const baseUrl = process.env.APP_BASE_URL || 'http://localhost:3000';
  const link = `${baseUrl}/track/click/${token}`;

  const subject =
    (campaign && campaign.name)
      ? campaign.name
      : 'Security Notification';

  const from =
    (campaign && campaign.from_email)
      ? campaign.from_email
      : 'no-reply@example.com';

  return sendMail({
    from,
    to,
    subject,
    html: `
      <p>Hello,</p>
      <p>Please review the following message:</p>
      <p>
        <a href="${link}">View message</a>
      </p>
    `
  });
}

module.exports = { sendPhishMail };

