import nodemailer from 'nodemailer';

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

function getSmtpConfig(): SmtpConfig | null {
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.trim();
  const fromOverride = process.env.MAIL_FROM?.trim();

  if (smtpHost && smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT?.trim() || '587');
    const secure =
      process.env.SMTP_SECURE === 'true' || port === 465;
    return {
      host: smtpHost,
      port: Number.isFinite(port) && port > 0 ? port : 587,
      secure,
      user: smtpUser,
      pass: smtpPass,
      from: fromOverride || smtpUser,
    };
  }

  if (gmailUser && gmailPass) {
    return {
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      user: gmailUser,
      pass: gmailPass.replace(/\s+/g, ''),
      from: fromOverride || `Auto-web <${gmailUser}>`,
    };
  }

  return null;
}

export function isEmailConfigured(): boolean {
  return getSmtpConfig() !== null;
}

export async function sendPasswordResetOtpEmail(params: {
  to: string;
  name: string;
  otpCode: string;
  expiresMinutes: number;
}): Promise<{ delivered: boolean; devPreview: boolean }> {
  const smtp = getSmtpConfig();
  if (!smtp) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(
        `[Auto-web dev OTP] Password reset PIN for ${params.to}: ${params.otpCode} (expires in ${params.expiresMinutes} min)`
      );
      return { delivered: false, devPreview: true };
    }
    throw new Error('Email delivery is not configured on this server.');
  }

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
  });

  const safeName = escapeHtml(params.name || 'there');
  const safeOtp = escapeHtml(params.otpCode);

  const text = [
    `Hello ${params.name || 'there'},`,
    '',
    `Your Auto-web password reset verification PIN is: ${params.otpCode}`,
    '',
    `This PIN expires in ${params.expiresMinutes} minutes and can only be used once.`,
    'If you did not request a password reset, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #111315; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #E5E7EB; border-radius: 8px; background: #FFFFFF;">
      <p style="margin: 0 0 16px; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #6B7280; font-family: monospace;">Auto-web Security</p>
      <h1 style="margin: 0 0 12px; font-size: 20px; font-weight: 600; color: #111315;">Reset your password</h1>
      <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.5; color: #374151;">Hello ${safeName}, use the 6-digit verification PIN below to reset your password.</p>
      <div style="margin: 0 0 20px; padding: 16px; background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 6px; text-align: center;">
        <span style="font-family: 'SFMono-Regular', Consolas, monospace; font-size: 28px; font-weight: 700; letter-spacing: 0.3em; color: #111315;">${safeOtp}</span>
      </div>
      <p style="margin: 0 0 8px; font-size: 13px; color: #4B5563;">This PIN expires in <strong>${params.expiresMinutes} minutes</strong> and can be used once.</p>
      <p style="margin: 0; font-size: 12px; color: #6B7280;">If you did not request this reset, you can safely ignore this message.</p>
    </div>
  `;

  await transporter.sendMail({
    from: smtp.from,
    to: params.to,
    subject: `${params.otpCode} is your Auto-web password reset PIN`,
    text,
    html,
  });

  return { delivered: true, devPreview: false };
}
