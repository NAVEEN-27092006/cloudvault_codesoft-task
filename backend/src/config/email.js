import nodemailer from 'nodemailer';
import { env } from './env.js';

export const emailDeliveryEnabled = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

export const transporter = emailDeliveryEnabled
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS }
    })
  : nodemailer.createTransport({ jsonTransport: true });

