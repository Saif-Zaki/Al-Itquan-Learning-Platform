import nodemailer from 'nodemailer';
import env from '../config/env.js';

let transporter = null;
const getTransporter = () => {
  if (!env.smtp.enabled) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    });
  }
  return transporter;
};

async function sendWithResend({ to, subject, text, html }) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.resend.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: env.resend.from, to: [to], subject, text, html }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`Resend email delivery failed (HTTP ${response.status})`);
  }
  await response.body?.cancel();
}

/** Sends an e-mail without logging message content, reset codes, or reset links. */
export async function sendMail({ to, subject, text, html }) {
  if (env.resend.enabled) {
    await sendWithResend({ to, subject, text, html });
    return { delivered: true };
  }

  const tx = getTransporter();
  if (!tx) {
    console.info('[mail] No email provider configured; email not delivered.');
    return { delivered: false };
  }
  await tx.sendMail({ from: env.smtp.from, to, subject, text, html });
  return { delivered: true };
}

export async function verifyMailConnection() {
  if (env.resend.enabled) {
    const response = await fetch('https://api.resend.com/domains', {
      headers: { Authorization: `Bearer ${env.resend.apiKey}` },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`Resend API verification failed (HTTP ${response.status})`);
    }
    await response.body?.cancel();
    return 'Resend API key verified';
  }

  const tx = getTransporter();
  if (!tx) {
    throw new Error('Email is not configured. Set RESEND_API_KEY and RESEND_FROM, or configure SMTP in backend/.env.');
  }
  await tx.verify();
  return 'SMTP connection verified';
}
