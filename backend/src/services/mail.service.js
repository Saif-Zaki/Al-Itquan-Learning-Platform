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

/** Sends an e-mail. Without SMTP configuration the message is logged and `delivered` is false. */
export async function sendMail({ to, subject, text, html }) {
  const tx = getTransporter();
  if (!tx) {
    console.info(`[mail] SMTP not configured - message to ${to}: ${subject}\n${text}`);
    return { delivered: false };
  }
  await tx.sendMail({ from: env.smtp.from, to, subject, text, html });
  return { delivered: true };
}
