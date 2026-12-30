const nodemailer = require("nodemailer");
const config = require("../config/env");

let cachedTransporter = null;

function isSmtpConfigured() {
  return Boolean(config.smtp.host && config.smtp.user && config.smtp.pass);
}

function getTransporter() {
  if (!isSmtpConfigured()) {
    return null;
  }
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass,
      },
    });
  }
  return cachedTransporter;
}

async function sendPasswordResetEmail({ toEmail, username, resetUrl, ttlMinutes }) {
  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, reason: "SMTP_NOT_CONFIGURED" };
  }

  const subject = "AI Pulse — Reset Your Password";
  const text = [
    `Hello ${username || "Analyst"},`,
    "",
    `We received a request to reset your AI Pulse password.`,
    `Open the link below within ${ttlMinutes} minutes to set a new password:`,
    resetUrl,
    "",
    `If you did not request this, you can safely ignore this email.`,
  ].join("\n");

  const html = `
    <div style="font-family:Segoe UI,Arial,sans-serif;background:#070d18;color:#f8fafc;padding:28px;border-radius:12px;max-width:520px;margin:0 auto;">
      <h2 style="margin:0 0 12px;color:#38bdf8;">AI Pulse — Password Reset</h2>
      <p style="margin:0 0 16px;color:#cbd5e1;line-height:1.6;">
        Hello ${username || "Analyst"},<br/>
        Use the button below within <strong>${ttlMinutes} minutes</strong> to reset your account password.
      </p>
      <a href="${resetUrl}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:8px;">
        Reset Password
      </a>
      <p style="margin:18px 0 0;font-size:12px;color:#94a3b8;word-break:break-all;">
        Direct link: ${resetUrl}
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: config.smtp.from,
    to: toEmail,
    subject,
    text,
    html,
  });

  return { sent: true };
}

module.exports = {
  isSmtpConfigured,
  sendPasswordResetEmail,
};
