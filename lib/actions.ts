"use server";

import { StudioApplicationData, NetworkPostData, GigApplicationData } from "./types";
import { getDb } from "./db";
import {
  sendStudioPitchAlert,
  sendNetworkPostAlert,
  sendContactAlert,
  sendInvestorProfileAlert,
  sendStartupCapitalAlert,
  sendStudioInvestmentAlert,
} from "./email";
import { sanitizeInput, isValidEmail, isBotHoneypot } from "./validation";

export interface ActionResult<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

function checkServerRateLimit(identifier: string, maxRequests = 5, windowMs = 60000): boolean {
  const now = Date.now();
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

export async function submitStudioApplication(formData: StudioApplicationData): Promise<ActionResult> {
  try {
    const fullName = cleanString(formData.fullName, 120);
    const email = cleanString(formData.email, 254);
    const problemThesis = cleanString(formData.problemThesis, 5000);

    if (!fullName || !email || !problemThesis) {
      return {
        success: false,
        message: "Please provide your full name, email, and problem thesis.",
        error: "VALIDATION_FAILED",
      };
    }

    if (!isValidEmail(email)) {
      return {
        success: false,
        message: "Please enter a valid work or personal email address.",
        error: "INVALID_EMAIL",
      };
    }

    if (!checkServerRateLimit(`studio:${email}`, 4, 60000)) {
      return {
        success: false,
        message: "Too many requests. Please wait a minute before submitting again.",
        error: "RATE_LIMITED",
      };
    }

    const sanitizedData: StudioApplicationData = {
      ...formData,
      fullName,
      email,
      phone: cleanString(formData.phone, 30),
      city: (formData.city || "Delhi NCR") as StudioApplicationData["city"],
      currentRole: cleanString(formData.currentRole, 100),
      currentCompany: cleanString(formData.currentCompany, 100),
      primaryDomain: (formData.primaryDomain || "Tech & Software Ventures") as StudioApplicationData["primaryDomain"],
      linkedinUrl: cleanString(formData.linkedinUrl, 250),
      problemThesis,
      targetCustomer: cleanString(formData.targetCustomer, 2000),
      unfairAdvantage: cleanString(formData.unfairAdvantage, 2000),
      timeCommitment: (formData.timeCommitment || "Full-Time Immediate") as StudioApplicationData["timeCommitment"],
      teamNeeds: Array.isArray(formData.teamNeeds)
        ? formData.teamNeeds.map((t) => cleanString(t, 100)).filter(Boolean)
        : [],
    };

    const db = getDb();
    let recordId = `app-studio-${Date.now()}`;
    if (db) {
      const created = await db.studioApplication.create({
        data: {
          fullName: sanitizedData.fullName,
          email: sanitizedData.email,
          phone: sanitizedData.phone,
          linkedinUrl: sanitizedData.linkedinUrl,
          currentRole: sanitizedData.currentRole,
          currentCompany: sanitizedData.currentCompany,
          yearsOfExperience: Number(sanitizedData.yearsOfExperience) || 0,
          primaryDomain: sanitizedData.primaryDomain,
          city: sanitizedData.city,
          problemThesis: sanitizedData.problemThesis,
          targetCustomer: sanitizedData.targetCustomer,
          unfairAdvantage: sanitizedData.unfairAdvantage,
          timeCommitment: sanitizedData.timeCommitment,
          teamNeeds: sanitizedData.teamNeeds,
          referralSource: cleanString(formData.referralSource, 200) || null,
        },
        select: { id: true },
      });
      recordId = created.id;
    }

    await sendStudioPitchAlert(sanitizedData).catch((err) => {
      console.error("[Non-blocking Email Error]:", err);
    });

    return {
      success: true,
      message:
        "Your application to Build With 1008 Network has been received. Our venture partners review every submission and respond within 48 business hours under NDA.",
      data: { id: recordId },
    };
  } catch (err) {
    console.error("[submitStudioApplication error]:", err);
    return {
      success: false,
      message: "An unexpected error occurred while submitting your application. Please email join@1008.network directly.",
      error: "SUBMISSION_FAILED",
    };
  }
}

export async function submitNetworkOpportunity(
  formData: NetworkPostData & { _hp_trap?: string }
): Promise<ActionResult> {
  try {
    if (isBotHoneypot(formData._hp_trap)) {
      return { success: true, message: "Opportunity submitted successfully." };
    }

    const founderName = cleanString(formData.founderName, 120);
    const founderEmail = cleanString(formData.founderEmail, 254);
    const opportunityTitle = cleanString(formData.opportunityTitle, 200);
    const roleNeeded = cleanString(formData.roleNeeded, 120) as NetworkPostData["roleNeeded"];

    if (!founderName || !founderEmail || !opportunityTitle || !roleNeeded) {
      return {
        success: false,
        message: "Missing required fields for publishing opportunity.",
        error: "VALIDATION_FAILED",
      };
    }

    if (!isValidEmail(founderEmail)) {
      return {
        success: false,
        message: "Please enter a valid email address.",
        error: "INVALID_EMAIL",
      };
    }

    if (!checkServerRateLimit(`opp:${founderEmail}`, 4, 60000)) {
      return {
        success: false,
        message: "Too many requests. Please wait a minute before submitting again.",
        error: "RATE_LIMITED",
      };
    }

    const sanitizedData: NetworkPostData = {
      ...formData,
      founderName,
      founderEmail,
      founderLinkedin: cleanString(formData.founderLinkedin, 250) || "Not provided",
      founderPriorExperience: cleanString(formData.founderPriorExperience, 300) || "Founder / Operator",
      domainYears: Number(formData.domainYears) || 0,
      opportunityTitle,
      roleNeeded,
      sector: cleanString(formData.sector, 120) as NetworkPostData["sector"],
      location: cleanString(formData.location, 120) as NetworkPostData["location"],
      equityOffered: cleanString(formData.equityOffered, 80) || "Negotiable / Role-dependent",
      stipendOffered: cleanString(formData.stipendOffered, 120),
      ventureThesis: cleanString(formData.ventureThesis, 5000),
      idealCandidateProfile: cleanString(formData.idealCandidateProfile, 5000),
    };

    const db = getDb();
    let recordId = `opp-${Date.now()}`;
    if (db) {
      const created = await db.opportunity.create({
        data: {
          title: sanitizedData.opportunityTitle,
          role: sanitizedData.roleNeeded,
          sector: sanitizedData.sector || "Other Sector / Cross-Industry",
          location: sanitizedData.location || "Delhi NCR",
          equityRange: sanitizedData.equityOffered,
          stipendOrSalary: sanitizedData.stipendOffered || null,
          founderName: sanitizedData.founderName,
          founderHeadline: sanitizedData.founderPriorExperience,
          founderPriorExp: sanitizedData.founderLinkedin,
          founderDomainYears: sanitizedData.domainYears,
          founderEmail: sanitizedData.founderEmail,
          ventureThesis: sanitizedData.ventureThesis,
          problemStatement: sanitizedData.ventureThesis,
          idealCandidateProfile: sanitizedData.idealCandidateProfile
            ? [sanitizedData.idealCandidateProfile]
            : [],
          responsibilities: [],
          isApproved: false,
          expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        },
        select: { id: true },
      });
      recordId = created.id;
    }

    await sendNetworkPostAlert(sanitizedData).catch((err) => {
      console.error("[Non-blocking Email Error]:", err);
    });

    return {
      success: true,
      message:
        "Opportunity submitted successfully for 1008 Network editorial review. Upon 60-day listing approval, it will be published to the live Network board.",
      data: { id: recordId },
    };
  } catch (err) {
    console.error("[submitNetworkOpportunity error]:", err);
    return {
      success: false,
      message: "Unable to submit opportunity. Please reach out to join@1008.network.",
      error: "SUBMISSION_FAILED",
    };
  }
}

export async function applyToOpportunity(
  oppId: string,
  payload: {
    name: string;
    email: string;
    phone: string;
    linkedin: string;
    yearsOfExp: number;
    pitch: string;
    opportunityTitle?: string;
    currentCompanyOrRole?: string;
    commitment?: string;
    _hp_trap?: string;
  }
): Promise<ActionResult> {
  try {
    if (isBotHoneypot(payload._hp_trap)) {
      return { success: true, message: "Connection request received." };
    }

    const name = cleanString(payload.name, 120);
    const email = cleanString(payload.email, 254);
    const pitch = cleanString(payload.pitch, 3000);
    const cleanOppId = cleanString(oppId, 100);

    if (!name || !email || !pitch) {
      return {
        success: false,
        message: "Please complete your name, email, and introductory pitch.",
      };
    }

    if (!isValidEmail(email)) {
      return {
        success: false,
        message: "Please enter a valid email address.",
        error: "INVALID_EMAIL",
      };
    }

    if (!checkServerRateLimit(`apply:${email}`, 5, 60000)) {
      return {
        success: false,
        message: "Too many requests. Please wait a minute before submitting again.",
        error: "RATE_LIMITED",
      };
    }

    const phone = cleanString(payload.phone, 30);
    const linkedin = cleanString(payload.linkedin, 250);
    const yearsOfExp = Number(payload.yearsOfExp) || 0;
    const opportunityTitle = cleanString(payload.opportunityTitle, 200);

    const db = getDb();
    let recordId = `app-net-${Date.now()}`;
    if (db) {
      const existingOpp = await db.opportunity.findUnique({
        where: { id: cleanOppId },
        select: { id: true },
      });
      const created = await db.opportunityApplication.create({
        data: {
          opportunityId: existingOpp ? existingOpp.id : null,
          opportunityRef: cleanOppId,
          opportunityTitle: opportunityTitle || null,
          applicantName: name,
          email,
          phone,
          linkedinUrl: linkedin,
          yearsOfExp,
          pitchNote: pitch,
          portfolioUrl: cleanString(payload.currentCompanyOrRole, 200) || null,
        },
        select: { id: true },
      });
      recordId = created.id;
    }

    await sendContactAlert({
      name,
      email,
      company: cleanString(payload.currentCompanyOrRole, 150) || undefined,
      type: `Network Interest: ${opportunityTitle || cleanOppId}`,
      message: `[EXPRESS INTEREST]\nOpportunity ID: ${cleanOppId}\nTitle: ${opportunityTitle || "N/A"}\nPhone: ${phone || "Not provided"}\nLinkedIn: ${linkedin || "Not provided"}\nExperience: ${yearsOfExp} years\nCommitment: ${cleanString(payload.commitment, 100) || "N/A"}\n\nPitch:\n${pitch}`,
    }).catch((err) => {
      console.error("[Non-blocking Email Error]:", err);
    });

    return {
      success: true,
      message:
        "Connection request and profile forwarded directly to the founder. If there is mutual conviction, an introductory call will be coordinated within 3 business days.",
      data: { id: recordId },
    };
  } catch (err) {
    console.error("[applyToOpportunity error]:", err);
    return {
      success: false,
      message: "Submission failed. Please try again or email join@1008.network.",
      error: "SUBMISSION_FAILED",
    };
  }
}

export async function submitTalentProfile(payload: {
  fullName: string;
  email: string;
  phone?: string;
  linkedinUrl: string;
  currentRole: string;
  yearsOfExperience: number;
  primaryFunction: string;
  location: string;
  preferredCommitment: string;
  targetEquityRange?: string;
  keySkills?: string;
  sectorsOfInterest?: string;
  bio?: string;
  _hp_trap?: string;
}): Promise<ActionResult> {
  try {
    if (isBotHoneypot(payload._hp_trap)) {
      return { success: true, message: "Profile registered successfully." };
    }

    const fullName = cleanString(payload.fullName, 120);
    const email = cleanString(payload.email, 254);
    const linkedinUrl = cleanString(payload.linkedinUrl, 250);

    if (!fullName || !email || !linkedinUrl) {
      return {
        success: false,
        message: "Please provide your full name, email, and LinkedIn profile URL.",
        error: "VALIDATION_FAILED",
      };
    }

    if (!isValidEmail(email)) {
      return {
        success: false,
        message: "Please enter a valid email address.",
        error: "INVALID_EMAIL",
      };
    }

    if (!checkServerRateLimit(`talent:${email}`, 4, 60000)) {
      return {
        success: false,
        message: "Too many requests. Please wait a minute before submitting again.",
        error: "RATE_LIMITED",
      };
    }

    const cleanData = {
      fullName,
      email,
      phone: cleanString(payload.phone, 30) || null,
      linkedinUrl,
      currentRole: cleanString(payload.currentRole, 150) || "Operator / Builder",
      yearsOfExperience: Number(payload.yearsOfExperience) || 0,
      primaryFunction: cleanString(payload.primaryFunction, 120),
      location: cleanString(payload.location, 100),
      preferredCommitment: cleanString(payload.preferredCommitment, 100),
      targetEquityRange: cleanString(payload.targetEquityRange, 100) || null,
      keySkills: cleanString(payload.keySkills, 500) || null,
      sectorsOfInterest: cleanString(payload.sectorsOfInterest, 500) || null,
      bio: cleanString(payload.bio, 3000) || null,
    };

    const db = getDb();
    let recordId = `talent-${Date.now()}`;
    if (db) {
      const created = await db.talentProfile.create({
        data: cleanData,
        select: { id: true },
      });
      recordId = created.id;
    }

    await sendContactAlert({
      name: fullName,
      email,
      company: cleanData.currentRole,
      type: `Talent Pool Registration: ${cleanData.primaryFunction}`,
      message: `[TALENT PROFILE]\nPhone: ${cleanData.phone || "Not provided"}\nLinkedIn: ${linkedinUrl}\nExperience: ${cleanData.yearsOfExperience} yrs\nLocation: ${cleanData.location}\nCommitment: ${cleanData.preferredCommitment}\nEquity Range: ${cleanData.targetEquityRange || "N/A"}\nSkills: ${cleanData.keySkills || "N/A"}\nSectors: ${cleanData.sectorsOfInterest || "N/A"}\n\nBio:\n${cleanData.bio || "N/A"}`,
    }).catch((err) => {
      console.error("[Non-blocking Email Error]:", err);
    });

    return {
      success: true,
      message:
        "Your profile has been registered with the 1008 Partner & Talent Network. Our team reviews every profile and coordinates high-conviction introductions directly with founders.",
      data: { id: recordId },
    };
  } catch (err) {
    console.error("[submitTalentProfile error]:", err);
    return {
      success: false,
      message: "Failed to submit profile. Please contact join@1008.network directly.",
      error: "SUBMISSION_FAILED",
    };
  }
}

export async function submitDealEOI(payload: {
  dealId: string;
  name: string;
  email: string;
  phone: string;
  investorType: string;
  ticketSizeINR: number;
  notes?: string;
}): Promise<ActionResult> {
  try {
    const name = cleanString(payload.name, 120);
    const email = cleanString(payload.email, 254);
    const ticketSizeINR = Number(payload.ticketSizeINR) || 0;
    const cleanDealId = cleanString(payload.dealId, 100);

    if (!name || !email || !ticketSizeINR) {
      return {
        success: false,
        message: "Please provide your name, accredited email, and target allocation amount.",
      };
    }

    if (!isValidEmail(email)) {
      return {
        success: false,
        message: "Please enter a valid email address.",
        error: "INVALID_EMAIL",
      };
    }

    if (!checkServerRateLimit(`eoi:${email}`, 5, 60000)) {
      return {
        success: false,
        message: "Too many requests. Please wait a minute before submitting again.",
        error: "RATE_LIMITED",
      };
    }

    const phone = cleanString(payload.phone, 30);
    const investorType = cleanString(payload.investorType, 100);
    const notes = cleanString(payload.notes, 2000);

    const db = getDb();
    let recordId = `eoi-${Date.now()}`;
    if (db) {
      const existingDeal = await db.dealCard.findUnique({
        where: { id: cleanDealId },
        select: { id: true },
      });
      const created = await db.dealExpressionOfInterest.create({
        data: {
          dealId: existingDeal ? existingDeal.id : null,
          dealRef: cleanDealId,
          investorName: name,
          investorEmail: email,
          investorPhone: phone,
          investorType,
          ticketSizeINR,
          notes: notes || null,
        },
        select: { id: true },
      });
      recordId = created.id;
    }

    await sendContactAlert({
      name,
      email,
      type: `Deal EOI: ${cleanDealId} (₹${ticketSizeINR}L)`,
      message: `[DEAL EOI]\nDeal ID: ${cleanDealId}\nInvestor Type: ${investorType}\nTicket Size: ₹${ticketSizeINR} Lakhs\nPhone: ${phone}\nNotes: ${notes || "None"}`,
    }).catch((err) => {
      console.error("[Non-blocking Email Error]:", err);
    });

    return {
      success: true,
      message: `Expression of Interest recorded for ₹${ticketSizeINR} Lakhs allocation. The 1008 Network syndicate team will share the complete data room and term sheet overview.`,
      data: { id: recordId },
    };
  } catch (err) {
    console.error("[submitDealEOI error]:", err);
    return {
      success: false,
      message: "Failed to record EOI. Please contact join@1008.network.",
      error: "SUBMISSION_FAILED",
    };
  }
}

export async function submitInvestorProfile(payload: {
  name: string;
  email: string;
  phone: string;
  investorType: string;
  capitalAmount: string;
  riskAppetite: string;
  preferredIndustries: string[];
  notes?: string;
}): Promise<ActionResult> {
  try {
    const name = cleanString(payload.name, 120);
    const email = cleanString(payload.email, 254);
    const phone = cleanString(payload.phone, 30);
    const capitalAmount = cleanString(payload.capitalAmount, 100);

    if (!name || !email || !phone || !capitalAmount) {
      return {
        success: false,
        message: "Please fill out your name, email, phone number, and capital allocation.",
      };
    }

    if (!isValidEmail(email)) {
      return {
        success: false,
        message: "Please enter a valid email address.",
        error: "INVALID_EMAIL",
      };
    }

    if (!checkServerRateLimit(`investor:${email}`, 4, 60000)) {
      return {
        success: false,
        message: "Too many requests. Please wait a minute before submitting again.",
        error: "RATE_LIMITED",
      };
    }

    const sanitizedData = {
      name,
      email,
      phone,
      investorType: cleanString(payload.investorType, 100),
      capitalAmount,
      riskAppetite: cleanString(payload.riskAppetite, 100),
      preferredIndustries: (payload.preferredIndustries || []).map((ind) => cleanString(ind, 100)).filter(Boolean),
      notes: cleanString(payload.notes, 2000),
    };

    const db = getDb();
    let recordId = `inv-${Date.now()}`;
    if (db) {
      const created = await db.investorProfile.create({
        data: {
          ...sanitizedData,
          notes: sanitizedData.notes || null,
        },
        select: { id: true },
      });
      recordId = created.id;
    }

    await sendInvestorProfileAlert(sanitizedData).catch((err) => {
      console.error("[Non-blocking Email Error]:", err);
    });

    return {
      success: true,
      message:
        "Thank you! Your investor profile has been registered. Our venture partners will curate and introduce businesses matching your capital range and risk appetite within 24–48 hours.",
      data: { id: recordId },
    };
  } catch (err) {
    console.error("[submitInvestorProfile error]:", err);
    return {
      success: false,
      message: "Unable to submit your investor profile. Please email us directly at join@1008.network.",
      error: "SUBMISSION_FAILED",
    };
  }
}

export async function submitStartupCapitalRequest(payload: {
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
}): Promise<ActionResult> {
  try {
    const startupName = cleanString(payload.startupName, 150);
    const founderName = cleanString(payload.founderName, 120);
    const email = cleanString(payload.email, 254);
    const phone = cleanString(payload.phone, 30);
    const targetCapital = cleanString(payload.targetCapital, 100);

    if (!startupName || !founderName || !email || !phone || !targetCapital) {
      return {
        success: false,
        message: "Please fill out all required startup and founder fields.",
      };
    }

    if (!isValidEmail(email)) {
      return {
        success: false,
        message: "Please enter a valid email address.",
        error: "INVALID_EMAIL",
      };
    }

    if (!checkServerRateLimit(`scap:${email}`, 4, 60000)) {
      return {
        success: false,
        message: "Too many requests. Please wait a minute before submitting again.",
        error: "RATE_LIMITED",
      };
    }

    const sanitizedData = {
      startupName,
      founderName,
      email,
      phone,
      sector: cleanString(payload.sector, 100),
      currentStage: cleanString(payload.currentStage, 100),
      targetCapital,
      capitalUse: cleanString(payload.capitalUse, 2000),
      pitchDeckUrl: cleanString(payload.pitchDeckUrl, 300),
      thesis: cleanString(payload.thesis, 5000),
    };

    const db = getDb();
    let recordId = `scap-${Date.now()}`;
    if (db) {
      const created = await db.startupCapitalRequest.create({
        data: {
          ...sanitizedData,
          pitchDeckUrl: sanitizedData.pitchDeckUrl || null,
        },
        select: { id: true },
      });
      recordId = created.id;
    }

    await sendStartupCapitalAlert(sanitizedData).catch((err) => {
      console.error("[Non-blocking Email Error]:", err);
    });

    return {
      success: true,
      message:
        "Your startup capital and co-building application has been received under Mutual NDA. Our partners will evaluate your thesis and reach out within 48 business hours.",
      data: { id: recordId },
    };
  } catch (err) {
    console.error("[submitStartupCapitalRequest error]:", err);
    return {
      success: false,
      message: "Unable to submit your capital request. Please email us directly at join@1008.network.",
      error: "SUBMISSION_FAILED",
    };
  }
}

export async function submitStudioInvestmentRequest(payload: {
  fullName: string;
  email: string;
  phone: string;
  intendedTicket: string;
  investorType: string;
  notes?: string;
}): Promise<ActionResult> {
  try {
    const fullName = cleanString(payload.fullName, 120);
    const email = cleanString(payload.email, 254);
    const phone = cleanString(payload.phone, 30);
    const intendedTicket = cleanString(payload.intendedTicket, 100);

    if (!fullName || !email || !phone || !intendedTicket) {
      return {
        success: false,
        message: "Please provide your full name, email, phone number, and intended allocation.",
      };
    }

    if (!isValidEmail(email)) {
      return {
        success: false,
        message: "Please enter a valid email address.",
        error: "INVALID_EMAIL",
      };
    }

    if (!checkServerRateLimit(`studio-inv:${email}`, 4, 60000)) {
      return {
        success: false,
        message: "Too many requests. Please wait a minute before submitting again.",
        error: "RATE_LIMITED",
      };
    }

    const sanitizedData = {
      fullName,
      email,
      phone,
      intendedTicket,
      investorType: cleanString(payload.investorType, 100),
      notes: cleanString(payload.notes, 2000),
    };

    const db = getDb();
    let recordId = `inv-1008-${Date.now()}`;
    if (db) {
      const created = await db.studioInvestmentRequest.create({
        data: {
          ...sanitizedData,
          notes: sanitizedData.notes || null,
        },
        select: { id: true },
      });
      recordId = created.id;
    }

    await sendStudioInvestmentAlert(sanitizedData).catch((err) => {
      console.error("[Non-blocking Email Error]:", err);
    });

    return {
      success: true,
      message:
        "Thank you for your interest in investing in 1008 Network parent studio. Our founders will review your profile and share the investor deck & confidential data room within 24 business hours.",
      data: { id: recordId },
    };
  } catch (err) {
    console.error("[submitStudioInvestmentRequest error]:", err);
    return {
      success: false,
      message: "Unable to submit investment expression. Please email us directly at join@1008.network.",
      error: "SUBMISSION_FAILED",
    };
  }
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

    if (!checkServerRateLimit(`contact:${email}`, 5, 60000)) {
      return {
        success: false,
        message: "Too many requests. Please wait a minute before submitting again.",
        error: "RATE_LIMITED",
      };
    }

    const sanitizedData = {
      name,
      email,
      company: cleanString(payload.company, 150),
      type: cleanString(payload.type, 100),
      message,
    };

    const db = getDb();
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

export async function subscribeNewsletter(email: string): Promise<ActionResult> {
  try {
    const cleanMail = cleanString(email, 254).toLowerCase();
    if (!isValidEmail(cleanMail)) {
      return {
        success: false,
        message: "Please provide a valid email address.",
      };
    }

    if (!checkServerRateLimit(`newsletter:${cleanMail}`, 3, 60000)) {
      return {
        success: false,
        message: "Too many requests. Please wait a minute before submitting again.",
        error: "RATE_LIMITED",
      };
    }

    const db = getDb();
    if (db) {
      await db.newsletterSubscriber.upsert({
        where: { email: cleanMail },
        update: {},
        create: { email: cleanMail, source: "website_footer" },
      });
    }

    return {
      success: true,
      message: "You are subscribed to 1008 Network Venture Dispatch. High-signal memos only.",
    };
  } catch (err) {
    console.error("[subscribeNewsletter error]:", err);
    return {
      success: false,
      message: "Subscription failed. Please try again.",
    };
  }
}

export async function submitGigRequest(data: Record<string, unknown>): Promise<ActionResult> {
  try {
    const honeypot = String(data._hp_trap || "");
    if (isBotHoneypot(honeypot)) {
      return { success: true, message: "Gig request submitted successfully." };
    }

    const businessName = cleanString(data.businessName, 200);
    const contactName = cleanString(data.contactName, 200);
    const contactEmail = cleanString(data.contactEmail, 254);
    const gigTitle = cleanString(data.gigTitle, 300);
    const budgetINR = cleanString(data.budgetINR, 100);
    const goalSummary = cleanString(data.goalSummary, 3000);
    const deliverables = cleanString(data.deliverables, 3000);

    if (!businessName || !contactName || !contactEmail || !gigTitle || !goalSummary) {
      return {
        success: false,
        message: "Please fill in all required fields (Business Name, Contact Name, Email, Gig Title, and Goal).",
      };
    }

    if (!isValidEmail(contactEmail)) {
      return {
        success: false,
        message: "Please provide a valid work email address.",
      };
    }

    if (!checkServerRateLimit(`gig:${contactEmail}`, 4, 60000)) {
      return {
        success: false,
        message: "Too many requests. Please wait a minute before submitting again.",
      };
    }

    const cleanRecord = {
      businessName,
      contactName,
      contactEmail,
      contactPhone: cleanString(data.contactPhone, 30) || null,
      gigTitle,
      category: cleanString(data.category, 120) || "Other Specialized Gig",
      budgetINR: budgetINR || "TBD",
      duration: cleanString(data.duration, 100) || "2 - 4 Weeks (Sprint)",
      workMode: cleanString(data.workMode, 40) || "Remote",
      location: cleanString(data.location, 100) || "Pan-India / Remote",
      goalSummary,
      deliverables: deliverables || goalSummary,
      skillsRequired: cleanString(data.skillsRequired, 500) || null,
    };

    const db = getDb();
    let recordId = `gig-${Date.now()}`;
    if (db) {
      const created = await db.gigRequest.create({
        data: cleanRecord,
        select: { id: true },
      });
      recordId = created.id;
    }

    await sendContactAlert({
      name: `${contactName} (${businessName})`,
      email: contactEmail,
      type: `Gig Request: ${gigTitle}`,
      company: businessName,
      message: `[GIG REQUEST POSTED]\nBusiness: ${businessName}\nPhone: ${cleanRecord.contactPhone || "Not provided"}\nBudget: ${cleanRecord.budgetINR}\nCategory: ${cleanRecord.category}\nDuration: ${cleanRecord.duration}\nLocation: ${cleanRecord.location} (${cleanRecord.workMode})\nGoal: ${goalSummary}\nDeliverables: ${cleanRecord.deliverables}\nSkills: ${cleanRecord.skillsRequired || "None specified"}`,
    }).catch((err) => {
      console.error("[Gig non-blocking email error]:", err);
    });

    return {
      success: true,
      message: "Gig request published to 1008 Community. Our ops team will review and connect you with qualified specialists within 24 hours.",
      data: { id: recordId },
    };
  } catch (err) {
    console.error("[submitGigRequest error]:", err);
    return {
      success: false,
      message: "Error submitting gig request. Please contact ops@1008.network directly.",
    };
  }
}

export async function applyToGig(payload: GigApplicationData & { _hp_trap?: string }): Promise<ActionResult> {
  try {
    if (isBotHoneypot(payload._hp_trap)) {
      return { success: true, message: "Interest submitted successfully." };
    }

    const freelancerName = cleanString(payload.freelancerName, 120);
    const freelancerEmail = cleanString(payload.freelancerEmail, 254);
    const profileUrl = cleanString(payload.profileUrl, 300);
    const pitchNote = cleanString(payload.pitchNote, 3000);

    if (!freelancerName || !freelancerEmail || !pitchNote) {
      return {
        success: false,
        message: "Please provide your name, email, and a brief note / pitch.",
      };
    }

    if (!isValidEmail(freelancerEmail)) {
      return {
        success: false,
        message: "Please provide a valid work email address.",
      };
    }

    if (!checkServerRateLimit(`gig-app:${freelancerEmail}`, 5, 60000)) {
      return {
        success: false,
        message: "Too many requests. Please wait a minute before submitting again.",
      };
    }

    const cleanRecord = {
      gigId: cleanString(payload.gigId, 120),
      gigTitle: cleanString(payload.gigTitle, 300),
      businessName: cleanString(payload.businessName, 200),
      freelancerName,
      freelancerEmail,
      freelancerPhone: cleanString(payload.freelancerPhone, 30) || null,
      profileUrl,
      pitchNote,
      proposedTimeline: cleanString(payload.proposedTimeline, 100) || null,
      expectedPay: cleanString(payload.expectedPay, 100) || null,
    };

    const db = getDb();
    let recordId = `gig-app-${Date.now()}`;
    if (db) {
      const created = await db.gigApplication.create({
        data: cleanRecord,
        select: { id: true },
      });
      recordId = created.id;
    }

    await sendContactAlert({
      name: `${freelancerName} (Specialist Candidate)`,
      email: freelancerEmail,
      type: `Gig Application: ${cleanRecord.gigTitle}`,
      company: cleanRecord.businessName,
      message: `[SPECIALIST INTEREST EXPRESSED FOR GIG]\nGig ID: ${cleanRecord.gigId}\nGig Title: ${cleanRecord.gigTitle}\nClient: ${cleanRecord.businessName}\nSpecialist: ${freelancerName}\nEmail: ${freelancerEmail}\nPhone: ${cleanRecord.freelancerPhone || "Not provided"}\nProfile URL: ${profileUrl || "Not provided"}\nTimeline: ${cleanRecord.proposedTimeline || "Immediate / As per sprint"}\nProposed Pay: ${cleanRecord.expectedPay || "Matches budget"}\n\nPitch & Proof of Work:\n${pitchNote}`,
    }).catch((err) => {
      console.error("[Gig Application non-blocking email error]:", err);
    });

    return {
      success: true,
      message: "Interest submitted! 1008 Network ops will assess your profile and introduce you to the business poster within 24-48 hours.",
      data: { id: recordId },
    };
  } catch (err) {
    console.error("[applyToGig error]:", err);
    return {
      success: false,
      message: "Error submitting interest. Please contact ops@1008.network directly.",
    };
  }
}

export async function submitGetStartedRequest(payload: {
  pillar: string;
  fullName: string;
  email: string;
  phone: string;
  city?: string;
  stage: string;
  details: string;
  _hp_trap?: string;
}): Promise<ActionResult> {
  try {
    if (isBotHoneypot(payload._hp_trap)) {
      return { success: true, message: "Request submitted successfully." };
    }

    const fullName = cleanString(payload.fullName, 120);
    const email = cleanString(payload.email, 254);
    const phone = cleanString(payload.phone, 30);
    const details = cleanString(payload.details, 3000);

    if (!fullName || !email || !phone || !details) {
      return {
        success: false,
        message: "Please fill in all required fields.",
      };
    }

    if (!isValidEmail(email)) {
      return {
        success: false,
        message: "Please enter a valid email address.",
      };
    }

    if (!checkServerRateLimit(`start:${email}`, 4, 60000)) {
      return {
        success: false,
        message: "Too many requests. Please wait a minute before submitting again.",
      };
    }

    const cleanRecord = {
      pillar: cleanString(payload.pillar, 80) || "general",
      fullName,
      email,
      phone,
      city: cleanString(payload.city, 100) || null,
      stage: cleanString(payload.stage, 120) || "Early Stage",
      details,
    };

    const db = getDb();
    let recordId = `start-${Date.now()}`;
    if (db) {
      const created = await db.getStartedSubmission.create({
        data: cleanRecord,
        select: { id: true },
      });
      recordId = created.id;
    }

    await sendContactAlert({
      name: fullName,
      email,
      company: cleanRecord.city || undefined,
      type: `Get Started: ${cleanRecord.pillar}`,
      message: `[GET STARTED]\nPillar: ${cleanRecord.pillar}\nPhone: ${phone}\nCity: ${cleanRecord.city || "Not specified"}\nStage: ${cleanRecord.stage}\n\nDetails:\n${details}`,
    }).catch((err) => {
      console.error("[Get Started non-blocking email error]:", err);
    });

    return {
      success: true,
      message: "Your request has been received. Our team will reach out within 24-48 hours.",
      data: { id: recordId },
    };
  } catch (err) {
    console.error("[submitGetStartedRequest error]:", err);
    return {
      success: false,
      message: "Submission failed. Please email join@1008.network directly.",
    };
  }
}
