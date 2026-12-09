
import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp-relay.brevo.com',
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendPasswordResetEmail(
  recipientEmail: string,
  resetUrl: string
): Promise<void> {
  const emailFrom = process.env.EMAIL_FROM;

  if (
    !process.env.SMTP_USER ||
    !process.env.SMTP_PASS ||
    !emailFrom
  ) {
    throw new Error('Missing Brevo SMTP configuration in backend .env');
  }

  await transporter.sendMail({
    from: {
      name: 'BethlehemHub',
      address: emailFrom,
    },
    to: recipientEmail,
    subject: 'Reset your BethlehemHub password',
    text: `
Hello,

We received a request to reset your BethlehemHub password.

Use this link to choose a new password:

${resetUrl}

This link expires in 30 minutes.

If you did not request this, you can ignore this email.

Regards,
BethlehemHub Team
    `.trim(),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
        <h2>Reset your BethlehemHub password</h2>
        <p>We received a request to reset your password.</p>
        <p>
          <a href="${resetUrl}"
             style="background:#2563eb;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;">
            Reset My Password
          </a>
        </p>
        <p>This link expires in 30 minutes.</p>
        <p>If you did not request this, you can ignore this email.</p>
        <p>Regards,<br />BethlehemHub Team</p>
      </div>
    `,
  });
}
