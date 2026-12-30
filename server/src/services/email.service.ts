import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const sendEmail = async (to: string, subject: string, htmlContent: string) => {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.brevoApiKey, "content-type": "application/json" },
    body: JSON.stringify({
      sender: { name: "Inventory App", email: env.emailFrom },
      to: [{ email: to }],
      subject,
      htmlContent,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`Brevo error ${response.status}: ${await response.text()}`);
  }
};

const sendLink = async (to: string, name: string, subject: string, path: string, token: string) => {
  const link = `${env.clientUrl}/${path}?token=${token}`;

  // Lets you test locally if the email is slow or lands in spam
  if (env.nodeEnv === "development") logger.debug(`${subject}: ${link}`);

  await sendEmail(
    to,
    subject,
    `<p>Hi ${escapeHtml(name)},</p><p><a href="${link}">${subject}</a></p>`
  );
};

export const sendInviteEmail = (to: string, name: string, token: string) =>
  sendLink(to, name, "Set up your account", "accept-invite", token);

export const sendResetEmail = (to: string, name: string, token: string) =>
  sendLink(to, name, "Reset your password", "reset-password", token);