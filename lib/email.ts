import { Resend } from "resend";
import nodemailer from "nodemailer";
import {
  StudioApplicationData,
  NetworkPostData,
} from "./types";

const ALERT_RECIPIENT = process.env.ALERT_EMAIL_RECIPIENT || "join@1008.network";
// Use onboarding@resend.dev as safe fallback for unverified domains in Resend
const SENDER_EMAIL = process.env.SENDER_EMAIL || (process.env.RESEND_API_KEY ? "onboarding@resend.dev" : "notifications@1008.network");

// Web3Forms Access Key
const WEB3FORMS_KEY = process.env.WEB3FORMS_ACCESS_KEY;

// Initialize Resend if API key is provided
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

/**
 * Escapes HTML characters in user input to prevent HTML injection in email templates
 */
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
    // 1. Try Web3Forms if WEB3FORMS_ACCESS_KEY is provided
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

    // 2. Try Resend API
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

    // 2. Try SMTP Nodemailer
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

    // 3. Dev / Staging Fallback (Logs to server console with full JSON payload)
    console.log(`\n=======================================================`);
    console.log(`📨 [EMAIL ALERT DISPATCHED TO: ${to}]`);
    console.log(`📌 Subject: ${subject}`);
    console.log(`📧 Reply-To: ${replyTo || "N/A"}`);
    console.log(`=======================================================\n`);
    return { success: true };
  } catch (err) {
    console.error("[Email Dispatch Exception]:", err);
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Venture Studio Pitch Email Alert Formatter
 */
export async function sendStudioPitchAlert(data: StudioApplicationData) {
  const subject = `⚡ [NEW VENTURE PITCH]: ${escapeHtml(data.fullName)} (${escapeHtml(data.primaryDomain)}) - ${escapeHtml(data.city)}`;

  const cleanEmail = encodeURI(data.email || "");
  const cleanPhone = encodeURI(data.phone || "");
  const cleanLinkedIn = data.linkedinUrl
    ? (data.linkedinUrl.startsWith("http") ? data.linkedinUrl : `https://${data.linkedinUrl}`)
    : "#";

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F6F9FC; color: #0A2540; margin: 0; padding: 24px; }
    .card { background-color: #FFFFFF; max-width: 620px; margin: 0 auto; border-radius: 16px; border: 1px solid #E6E8EB; overflow: hidden; box-shadow: 0 4px 12px rgba(10,37,64,0.05); }
    .header { background: linear-gradient(135deg, #0A2540 0%, #1A365D 100%); color: #FFFFFF; padding: 24px 32px; }
    .badge { display: inline-block; background-color: rgba(99,91,255,0.25); color: #00D4B2; font-family: monospace; font-size: 11px; font-weight: bold; padding: 4px 8px; border-radius: 6px; border: 1px solid rgba(0,212,178,0.4); text-transform: uppercase; }
    .content { padding: 32px; }
    .field-row { display: flex; justify-content: space-between; border-bottom: 1px solid #F1F5F9; padding: 10px 0; font-size: 13px; }
    .label { color: #627D98; font-weight: 600; width: 38%; }
    .value { color: #0A2540; font-weight: bold; width: 62%; text-align: right; }
    .box { background-color: #F8FAFC; border: 1px solid #E6E8EB; border-radius: 12px; padding: 16px; margin: 20px 0; }
    .box-title { font-size: 11px; font-family: monospace; font-weight: bold; color: #635BFF; text-transform: uppercase; margin-bottom: 6px; }
    .box-text { font-size: 13px; line-height: 1.6; color: #425466; }
    .button { display: inline-block; background-color: #635BFF; color: #FFFFFF !important; font-weight: bold; font-size: 13px; text-decoration: none; padding: 12px 24px; border-radius: 8px; margin-top: 16px; }
    .footer { background-color: #F6F9FC; border-top: 1px solid #E6E8EB; padding: 16px 32px; font-size: 11px; color: #829AB1; text-align: center; font-family: monospace; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <span class="badge">1008 Studio // New Venture Pitch</span>
      <h2 style="margin: 12px 0 4px 0; font-size: 22px; font-weight: 800; color: #FFFFFF;">${escapeHtml(data.fullName)}</h2>
      <div style="font-size: 13px; color: #CBD5E1;">${escapeHtml(data.currentRole)} at ${escapeHtml(data.currentCompany || "Independent")} • ${escapeHtml(String(data.yearsOfExperience))}+ Years Depth</div>
    </div>

    <div class="content">
      <div class="field-row">
        <span class="label">Domain Sector:</span>
        <span class="value" style="color: #635BFF;">${escapeHtml(data.primaryDomain)}</span>
      </div>
      <div class="field-row">
        <span class="label">Location:</span>
        <span class="value">${escapeHtml(data.city)}</span>
      </div>
      <div class="field-row">
        <span class="label">Email:</span>
        <span class="value"><a href="mailto:${cleanEmail}" style="color: #635BFF; text-decoration: none;">${escapeHtml(data.email)}</a></span>
      </div>
      <div class="field-row">
        <span class="label">Phone:</span>
        <span class="value"><a href="tel:${cleanPhone}" style="color: #0A2540; text-decoration: none;">${escapeHtml(data.phone || "Not provided")}</a></span>
      </div>
      <div class="field-row">
        <span class="label">LinkedIn Profile:</span>
        <span class="value"><a href="${encodeURI(cleanLinkedIn)}" target="_blank" rel="noopener noreferrer" style="color: #635BFF; text-decoration: none;">View LinkedIn →</a></span>
      </div>
      <div class="field-row">
        <span class="label">Time Commitment:</span>
        <span class="value">${escapeHtml(data.timeCommitment)}</span>
      </div>
      <div class="field-row">
        <span class="label">Co-Founders / Talent Needed:</span>
        <span class="value" style="font-size: 12px;">${escapeHtml((data.teamNeeds || []).join(", ") || "None specified")}</span>
      </div>

      <!-- Problem Thesis -->
      <div class="box">
        <div class="box-title">Venture Thesis & Market Bottleneck</div>
        <div class="box-text">${escapeHtml(data.problemThesis)}</div>
      </div>

      <!-- Target Customer -->
      <div class="box">
        <div class="box-title">Target Customer & Revenue Model</div>
        <div class="box-text">${escapeHtml(data.targetCustomer)}</div>
      </div>

      <!-- Unfair Advantage -->
      ${
        data.unfairAdvantage
          ? `
      <div class="box">
        <div class="box-title">Domain Unfair Advantage & Defensibility</div>
        <div class="box-text">${escapeHtml(data.unfairAdvantage)}</div>
      </div>`
          : ""
      }

      <div style="text-align: center; margin-top: 24px;">
        <a href="mailto:${cleanEmail}?subject=1008%20Network%20//%20Venture%20Diagnostic%20Call%20Schedule&body=Hi%20${encodeURIComponent(data.fullName)},%0A%0AThank%20you%20for%20sharing%20your%20venture%20thesis%20with%201008%20Network.%20Our%20partners%20have%20reviewed%20your%20submission%20and%20would%20like%20to%20schedule%20a%2030-minute%20Operational%20Diagnostic%20Call." class="button">
          Reply & Schedule Diagnostic Call →
        </a>
      </div>
    </div>

    <div class="footer">
      1008 Network • Turnkey Operations & Syndicate Partner • join@1008.network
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

/**
 * Co-Founder Opportunity Posting Alert
 */
export async function sendNetworkPostAlert(data: NetworkPostData) {
  const subject = `🤝 [NEW NETWORK POSTING]: ${escapeHtml(data.roleNeeded)} in ${escapeHtml(data.sector)} - ${escapeHtml(data.founderName)}`;
  const cleanEmail = encodeURI(data.founderEmail || "");

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #F6F9FC; color: #0A2540; padding: 24px; }
    .card { background-color: #FFFFFF; max-width: 600px; margin: 0 auto; border-radius: 16px; border: 1px solid #E6E8EB; overflow: hidden; }
    .header { background: #0A2540; color: #FFFFFF; padding: 24px; }
    .content { padding: 28px; }
    .field { margin-bottom: 12px; font-size: 13px; }
    .label { color: #627D98; font-weight: bold; }
    .box { background-color: #F8FAFC; border: 1px solid #E6E8EB; border-radius: 10px; padding: 14px; margin: 16px 0; font-size: 13px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h3 style="margin:0; color:#FFFFFF;">New Co-Founder Listing Submitted</h3>
      <p style="margin:4px 0 0 0; color:#CBD5E1; font-size:13px;">${escapeHtml(data.opportunityTitle)}</p>
    </div>
    <div class="content">
      <div class="field"><span class="label">Founder:</span> ${escapeHtml(data.founderName)} (<a href="mailto:${cleanEmail}">${escapeHtml(data.founderEmail)}</a>)</div>
      <div class="field"><span class="label">Role Needed:</span> <strong>${escapeHtml(data.roleNeeded)}</strong></div>
      <div class="field"><span class="label">Sector:</span> ${escapeHtml(data.sector)} • ${escapeHtml(data.location)}</div>
      <div class="field"><span class="label">Equity Offered:</span> <strong>${escapeHtml(data.equityOffered)}</strong> (${escapeHtml(data.stipendOffered || "Equity only")})</div>
      <div class="field"><span class="label">Experience:</span> ${escapeHtml(String(data.domainYears))} years (${escapeHtml(data.founderPriorExperience)})</div>

      <div class="box">
        <strong>Venture Thesis:</strong><br/>
        ${escapeHtml(data.ventureThesis)}
      </div>

      <div class="box">
        <strong>Ideal Candidate:</strong><br/>
        ${escapeHtml(data.idealCandidateProfile)}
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
    replyTo: data.founderEmail,
  });
}

/**
 * Contact Inquiry Alert
 */
export async function sendContactAlert(data: { name: string; email: string; company?: string; type: string; message: string }) {
  const subject = `💬 [CONTACT INQUIRY]: ${escapeHtml(data.name)} (${escapeHtml(data.type)})`;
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

/**
 * Investor Onboarding Profile Alert
 */
export async function sendInvestorProfileAlert(data: {
  name: string;
  email: string;
  phone: string;
  investorType: string;
  capitalAmount: string;
  riskAppetite: string;
  preferredIndustries: string[];
  notes?: string;
}) {
  const subject = `💰 [INVESTOR ONBOARDING]: ${escapeHtml(data.name)} (${escapeHtml(data.capitalAmount)}) - ${escapeHtml(data.investorType)}`;
  const cleanEmail = encodeURI(data.email || "");
  const cleanPhone = encodeURI(data.phone || "");

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #F6F9FC; color: #0A2540; padding: 24px; }
    .card { background-color: #FFFFFF; max-width: 600px; margin: 0 auto; border-radius: 16px; border: 1px solid #E6E8EB; overflow: hidden; }
    .header { background: #0A2540; color: #FFFFFF; padding: 24px; }
    .content { padding: 28px; }
    .field { margin-bottom: 10px; font-size: 13px; }
    .label { color: #627D98; font-weight: bold; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h3 style="margin:0; color:#FFFFFF;">New Investor Registration</h3>
      <p style="margin:4px 0 0 0; color:#00D4B2; font-size:13px; font-weight:bold;">${escapeHtml(data.capitalAmount)} • ${escapeHtml(data.investorType)}</p>
    </div>
    <div class="content">
      <div class="field"><span class="label">Investor Name:</span> ${escapeHtml(data.name)}</div>
      <div class="field"><span class="label">Email:</span> <a href="mailto:${cleanEmail}">${escapeHtml(data.email)}</a></div>
      <div class="field"><span class="label">Phone:</span> <a href="tel:${cleanPhone}">${escapeHtml(data.phone)}</a></div>
      <div class="field"><span class="label">Risk Profile:</span> ${escapeHtml(data.riskAppetite)}</div>
      <div class="field"><span class="label">Preferred Industries:</span> ${escapeHtml((data.preferredIndustries || []).join(", "))}</div>
      ${data.notes ? `<div class="field"><span class="label">Mandate Notes:</span> ${escapeHtml(data.notes)}</div>` : ""}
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

/**
 * Startup Capital Raising Intake Alert
 */
export async function sendStartupCapitalAlert(data: {
  startupName: string;
  founderName: string;
  email: string;
  phone: string;
  sector: string;
  currentStage: string;
  targetCapital: string;
  capitalUse: string;
  pitchDeckUrl?: string;
  thesis: string;
}) {
  const subject = `🚀 [STARTUP SEEKING CAPITAL]: ${escapeHtml(data.startupName)} (${escapeHtml(data.targetCapital)}) - ${escapeHtml(data.sector)}`;
  const cleanEmail = encodeURI(data.email || "");
  const cleanPhone = encodeURI(data.phone || "");
  const cleanDeck = data.pitchDeckUrl
    ? (data.pitchDeckUrl.startsWith("http") ? data.pitchDeckUrl : `https://${data.pitchDeckUrl}`)
    : "";

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #F6F9FC; color: #0A2540; padding: 24px; }
    .card { background-color: #FFFFFF; max-width: 600px; margin: 0 auto; border-radius: 16px; border: 1px solid #E6E8EB; overflow: hidden; }
    .header { background: #0A2540; color: #FFFFFF; padding: 24px; }
    .content { padding: 28px; }
    .field { margin-bottom: 10px; font-size: 13px; }
    .label { color: #627D98; font-weight: bold; }
    .box { background-color: #F8FAFC; border: 1px solid #E6E8EB; border-radius: 10px; padding: 14px; margin: 16px 0; font-size: 13px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h3 style="margin:0; color:#FFFFFF;">New Startup Seeking Capital</h3>
      <p style="margin:4px 0 0 0; color:#635BFF; font-size:13px; font-weight:bold;">${escapeHtml(data.startupName)} • Target: ${escapeHtml(data.targetCapital)}</p>
    </div>
    <div class="content">
      <div class="field"><span class="label">Founder:</span> ${escapeHtml(data.founderName)} (<a href="mailto:${cleanEmail}">${escapeHtml(data.email)}</a>)</div>
      <div class="field"><span class="label">Phone:</span> <a href="tel:${cleanPhone}">${escapeHtml(data.phone)}</a></div>
      <div class="field"><span class="label">Sector:</span> ${escapeHtml(data.sector)}</div>
      <div class="field"><span class="label">Current Stage:</span> <strong>${escapeHtml(data.currentStage)}</strong></div>
      <div class="field"><span class="label">Capital Target:</span> <strong>${escapeHtml(data.targetCapital)}</strong></div>
      <div class="field"><span class="label">Deployment Purpose:</span> ${escapeHtml(data.capitalUse)}</div>
      ${cleanDeck ? `<div class="field"><span class="label">Pitch Deck / Link:</span> <a href="${encodeURI(cleanDeck)}" target="_blank" rel="noopener noreferrer">View Materials →</a></div>` : ""}

      <div class="box">
        <strong>Venture Thesis & Traction:</strong><br/>
        ${escapeHtml(data.thesis)}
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

/**
 * Invest in 1008 Network Parent Studio Alert
 */
export async function sendStudioInvestmentAlert(data: {
  fullName: string;
  email: string;
  phone: string;
  intendedTicket: string;
  investorType: string;
  notes?: string;
}) {
  const subject = `💎 [INVEST IN 1008 NETWORK]: ${escapeHtml(data.fullName)} (${escapeHtml(data.intendedTicket)}) - ${escapeHtml(data.investorType)}`;
  const cleanEmail = encodeURI(data.email || "");
  const cleanPhone = encodeURI(data.phone || "");

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #F6F9FC; color: #0A2540; padding: 24px; }
    .card { background-color: #FFFFFF; max-width: 600px; margin: 0 auto; border-radius: 16px; border: 1px solid #E6E8EB; overflow: hidden; }
    .header { background: linear-gradient(135deg, #0A2540 0%, #1A365D 100%); color: #FFFFFF; padding: 24px; }
    .content { padding: 28px; }
    .field { margin-bottom: 10px; font-size: 13px; }
    .label { color: #627D98; font-weight: bold; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <span style="display:inline-block; background:rgba(99,91,255,0.3); color:#00D4B2; font-family:monospace; font-size:10px; padding:3px 8px; border-radius:4px; font-weight:bold;">1008 NETWORK STUDIO EQUITY ROUND</span>
      <h3 style="margin:8px 0 0 0; color:#FFFFFF;">New 1008 Network Investor Lead</h3>
      <p style="margin:4px 0 0 0; color:#00D4B2; font-size:13px; font-weight:bold;">${escapeHtml(data.intendedTicket)} • ${escapeHtml(data.investorType)}</p>
    </div>
    <div class="content">
      <div class="field"><span class="label">Investor Name:</span> ${escapeHtml(data.fullName)}</div>
      <div class="field"><span class="label">Email:</span> <a href="mailto:${cleanEmail}">${escapeHtml(data.email)}</a></div>
      <div class="field"><span class="label">Phone:</span> <a href="tel:${cleanPhone}">${escapeHtml(data.phone)}</a></div>
      <div class="field"><span class="label">Intended Allocation:</span> <strong>${escapeHtml(data.intendedTicket)}</strong></div>
      <div class="field"><span class="label">Investor Category:</span> ${escapeHtml(data.investorType)}</div>
      ${data.notes ? `<div class="field"><span class="label">Strategic Value & Notes:</span> ${escapeHtml(data.notes)}</div>` : ""}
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
