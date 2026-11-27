import { emailDeliveryEnabled, transporter } from '../config/email.js';
import { env } from '../config/env.js';

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  })[character]);
}

export async function sendPasswordResetOtp({ email, name, otp }) {
  const safeName = escapeHtml(name);
  const result = await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: email,
    subject: 'Your CloudVault password reset code',
    text: `Hello ${name},\n\nYour CloudVault password reset code is ${otp}. It expires in 5 minutes. If you did not request this, you can ignore this email.`,
    html: `<p>Hello ${safeName},</p><p>Your CloudVault password reset code is:</p><p style="font-size:28px;font-weight:700;letter-spacing:4px">${otp}</p><p>It expires in 5 minutes. If you did not request this, you can ignore this email.</p>`
  });

  if (!emailDeliveryEnabled) {
    console.warn('SMTP is not configured; password-reset email was not delivered. Configure SMTP before deploying.', result.messageId);
  }
}

