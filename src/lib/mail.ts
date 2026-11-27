import "server-only";

export function mailConfigured() {
  return !!process.env.SMTP_HOST;
}

/**
 * Send transactional mail through any SMTP provider (Resend, Postmark, SES, Gmail…).
 * Without SMTP settings, development builds print the message to the server log.
 */
export async function sendMail(to: string, subject: string, text: string, html?: string) {
  if (!mailConfigured()) {
    if (process.env.NODE_ENV !== "production" || process.env.MAIL_LOG === "1") {
      console.info(`\n[motly mail → ${to}] ${subject}\n${text}\n`);
    } else {
      console.warn("[motly] SMTP_HOST is not set; email not sent:", subject);
    }
    return;
  }
  const nodemailer = await import("nodemailer");
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  await transport.sendMail({ from: process.env.MAIL_FROM || "MOTLY <no-reply@motly.app>", to, subject, text, html });
}

export function appUrl() {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
}
