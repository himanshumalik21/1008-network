import { Resend } from "resend";
import nodemailer from "nodemailer";

const ALERT_RECIPIENT = process.env.ALERT_EMAIL_RECIPIENT || "join@1008.network";
const SENDER_EMAIL = process.env.SENDER_EMAIL || (process.env.RESEND_API_KEY ? "onboarding@resend.dev" : "notifications@1008.network");
const WEB3FORMS_KEY = process.env.WEB3FORMS_ACCESS_KEY;
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

function escapeHtml(unsafe: string | undefined | null): string {
  if (!unsafe) return "";
  return String(unsafe)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

const smtpOptions = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  ? {
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    }
  : null;
const smtpTransport = smtpOptions ? nodemailer.createTransport(smtpOptions) : null;
const otpTransport = smtpOptions ? nodemailer.createTransport({ ...smtpOptions, requireTLS: !smtpOptions.secure }) : null;

interface EmailPayload {
  to?: string;
  subject: string;
  html: string;
  replyTo?: string;
}

export async function sendEmail({
  to = ALERT_RECIPIENT,
  subject,
  html,
  replyTo,
}: EmailPayload): Promise<{ success: boolean; error?: string }> {
  try {
    if (WEB3FORMS_KEY) {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject,
          from_name: "1008 Network Alert",
          replyto: replyTo || undefined,
          message: html,
        }),
      });

      const resData = await response.json();
      if (!response.ok || !resData.success) {
        console.error("[Email Error via Web3Forms]:", resData);
        return { success: false, error: resData.message || "Web3Forms submission failed" };
      }
      return { success: true };
    }

    if (resend) {
      const { error } = await resend.emails.send({
        from: `1008 Network <${SENDER_EMAIL}>`,
        to: [to],
        subject,
        html,
        replyTo: replyTo || undefined,
      });

      if (error) {
        console.error("[Email Error via Resend]:", error);
        return { success: false, error: error.message };
      }
      return { success: true };
    }

    if (smtpTransport) {
      await smtpTransport.sendMail({
        from: `1008 Network <${SENDER_EMAIL}>`,
        to,
        subject,
        html,
        replyTo: replyTo || undefined,
      });
      return { success: true };
    }

    console.log(`[EMAIL ALERT DISPATCHED TO: ${to}] Subject: ${subject}`);
    return { success: true };
  } catch (err) {
    console.error("[Email Dispatch Exception]:", err);
    return { success: false, error: (err as Error).message };
  }
}

export async function sendContactAlert(data: { name: string; email: string; company?: string; type: string; message: string }) {
  const subject = `[CONTACT INQUIRY]: ${escapeHtml(data.name)} (${escapeHtml(data.type)})`;
  const cleanEmail = encodeURI(data.email || "");

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #F6F9FC; color: #0A2540; padding: 24px; }
    .card { background-color: #FFFFFF; max-width: 600px; margin: 0 auto; border-radius: 16px; border: 1px solid #E6E8EB; overflow: hidden; }
    .header { background: #0A2540; color: #FFFFFF; padding: 20px 28px; }
    .content { padding: 28px; }
    .field { margin-bottom: 10px; font-size: 13px; }
    .label { color: #627D98; font-weight: bold; }
    .box { background-color: #F8FAFC; border: 1px solid #E6E8EB; border-radius: 10px; padding: 14px; margin: 16px 0; font-size: 13px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h3 style="margin:0; color:#FFFFFF;">New Contact Message</h3>
    </div>
    <div class="content">
      <div class="field"><span class="label">Name:</span> ${escapeHtml(data.name)}</div>
      <div class="field"><span class="label">Email:</span> <a href="mailto:${cleanEmail}">${escapeHtml(data.email)}</a></div>
      <div class="field"><span class="label">Company:</span> ${escapeHtml(data.company || "Not provided")}</div>
      <div class="field"><span class="label">Inquiry Type:</span> <strong>${escapeHtml(data.type)}</strong></div>

      <div class="box">
        <strong>Message:</strong><br/>
        ${escapeHtml(data.message)}
      </div>
    </div>
  </div>
</body>
</html>
`;

  return sendEmail({
    to: ALERT_RECIPIENT,
    subject,
    html,
    replyTo: data.email,
  });
}

/** Verification email must go directly to the address being verified. */
export async function sendCommunityCode(to: string, code: string, purpose: "signup" | "reset" | "email_change") {
  const action =
    purpose === "reset" ? "reset your password" :
    purpose === "email_change" ? "confirm your new email address" :
    "verify your account";
  const subject =
    purpose === "reset" ? "Reset your 1008 Network password" :
    purpose === "email_change" ? "Confirm your new 1008 Network email" :
    "Verify your 1008 Network account";
  const text = `Your code to ${action} is ${code}. It expires in 10 minutes. If you did not request it, ignore this email.`;
  return sendCommunityAccountEmail(to, subject, text);
}

export async function sendExistingCommunityAccountNotice(to: string) {
  const primaryOrigin = (process.env.COMMUNITY_ORIGIN ?? "https://www.1008.network").split(",")[0].trim();
  const signIn = new URL("/community", primaryOrigin);
  const reset = new URL(signIn);
  reset.searchParams.set("reset", "1");
  const text = [
    "A 1008 Network Community account already exists for this email address.",
    `Sign in: ${signIn}`,
    `Reset or set your password: ${reset}`,
    "If you did not request this, you can ignore this email.",
  ].join("\n\n");
  return sendCommunityAccountEmail(to, "You already have a 1008 Network account", text);
}

export async function sendCommunityAccountEmail(to: string, subject: string, text: string) {
  if (resend) {
    const { error } = await resend.emails.send({ from: `1008 Network <${SENDER_EMAIL}>`, to, subject, text });
    if (error) throw new Error("Community account email could not be delivered");
    return;
  }
  if (otpTransport) {
    await otpTransport.sendMail({ from: `1008 Network <${SENDER_EMAIL}>`, to, subject, text });
    return;
  }
  throw new Error("Community account email transport is unavailable");
}
