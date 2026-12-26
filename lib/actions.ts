"use server";

import { headers } from "next/headers";
import { getDb } from "./db";
import { sendContactAlert } from "./email";
import { limit, transaction } from "./community/db";
import { requestAddress } from "./community/security";
import { sanitizeInput, isValidEmail, isBotHoneypot } from "./validation";

const ALLOWED_CONTACT_TYPES = new Set([
  "Studio Inquiry",
  "Partner Network",
  "Investor / Syndicate",
  "Media / General",
  "Other",
]);

export interface ActionResult<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

function checkMemoryRateLimit(identifier: string, maxRequests = 5, windowMs = 60000): boolean {
  const now = Date.now();
  if (rateLimitMap.size > 500) {
    for (const [key, entry] of rateLimitMap) {
      if (now > entry.resetTime) rateLimitMap.delete(key);
    }
  }
  const userRate = rateLimitMap.get(identifier);

  if (!userRate || now > userRate.resetTime) {
    rateLimitMap.set(identifier, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (userRate.count >= maxRequests) {
    return false;
  }

  userRate.count += 1;
  return true;
}

function cleanString(val: unknown, maxLen = 5000): string {
  if (!val || typeof val !== "string") return "";
  return sanitizeInput(val).slice(0, maxLen);
}

export async function submitContactInquiry(payload: {
  name: string;
  email: string;
  company?: string;
  type: string;
  message: string;
  _hp_trap?: string;
}): Promise<ActionResult> {
  try {
    if (isBotHoneypot(payload._hp_trap)) {
      return { success: true, message: "Inquiry received." };
    }

    const name = cleanString(payload.name, 120);
    const email = cleanString(payload.email, 254);
    const message = cleanString(payload.message, 5000);

    if (!name || !email || !message) {
      return {
        success: false,
        message: "Please fill out all required contact fields.",
      };
    }

    if (!isValidEmail(email)) {
      return {
        success: false,
        message: "Please enter a valid email address.",
        error: "INVALID_EMAIL",
      };
    }

    const ip = requestAddress(await headers());
    const db = getDb();
    let rateLimited = false;
    if (db) {
      try {
        await transaction(async (tx) => {
          await limit(tx, "contact-ip", ip, ip === "shared" ? 20 : 10, 60_000);
          await limit(tx, "contact-email", email.toLowerCase(), 5, 3_600_000);
        });
      } catch (err) {
        if (err && typeof err === "object" && "status" in err && (err as { status?: number }).status === 429) {
          rateLimited = true;
        } else if (!checkMemoryRateLimit(`contact:ip:${ip}`, 10, 60000) || !checkMemoryRateLimit(`contact:${email.toLowerCase()}`, 5, 60000)) {
          rateLimited = true;
        }
      }
    } else if (!checkMemoryRateLimit(`contact:ip:${ip}`, 10, 60000) || !checkMemoryRateLimit(`contact:${email.toLowerCase()}`, 5, 60000)) {
      rateLimited = true;
    }

    if (rateLimited) {
      return {
        success: false,
        message: "Too many requests. Please wait a minute before submitting again.",
        error: "RATE_LIMITED",
      };
    }

    const rawType = cleanString(payload.type, 100);
    const sanitizedData = {
      name,
      email,
      company: cleanString(payload.company, 150),
      type: ALLOWED_CONTACT_TYPES.has(rawType) ? rawType : "Other",
      message,
    };

    let recordId = `inq-${Date.now()}`;
    if (db) {
      const created = await db.contactInquiry.create({
        data: {
          name: sanitizedData.name,
          email: sanitizedData.email,
          company: sanitizedData.company || null,
          type: sanitizedData.type,
          message: sanitizedData.message,
        },
        select: { id: true },
      });
      recordId = created.id;
    }

    await sendContactAlert(sanitizedData).catch((err) => {
      console.error("[Non-blocking Email Error]:", err);
    });

    return {
      success: true,
      message: "Thank you for reaching out to 1008 Network. Our team in Delhi NCR will review and get in touch within 24 hours.",
      data: { id: recordId },
    };
  } catch (err) {
    console.error("[submitContactInquiry error]:", err);
    return {
      success: false,
      message: "Error sending inquiry. Please email join@1008.network directly.",
    };
  }
}
