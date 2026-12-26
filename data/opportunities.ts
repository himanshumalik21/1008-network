export interface Opportunity {
  id: string;
  title: string;
  role: string;
  roleType: string;
  commitment: string;
  sector: string;
  location: string;
  equityRange: string;
  stipendOrSalary?: string;
  stage: string;
  skills: string[];
  fundingStatus: string;
  founderBackground: {
    name: string;
    headline: string;
    priorExperience: string;
    domainYears: number;
  };
  ventureThesis: string;
  problemStatement: string;
  idealCandidateProfile: string[];
  responsibilities: string[];
  studioBacked: boolean;
  createdAt: string;
  expiresInDays: number;
  applicantsCount: number;
  featured: boolean;
  companyName?: string;
  salaryRange?: string;
  jobType?: string;
}

export const initialOpportunities: Opportunity[] = [
  {
    id: "opp-health-diabetology-ai",
    title: "AI Diabetology & Clinical Decision Support System",
    role: "Technical Co-Founder (CTO)",
    roleType: "Co-Founder",
    commitment: "Full-time (Co-Founder)",
    sector: "Healthcare & HealthTech",
    location: "Other Location",
    equityRange: "25% - 35%",
    stipendOrSalary: "Milestone / Post-funding stipend",
    stage: "Feasibility & MVP",
    skills: [
      "Python",
      "FastAPI",
      "React Native",
      "Next.js",
      "AI / LLM Pipelines",
      "HealthTech / ABDM Standards",
      "PostgreSQL",
    ],
    fundingStatus: "Doctor-Led / Clinical MVP Phase",
    founderBackground: {
      name: "Dr. Saurabh Baheti",
      headline: "Consultant Physician & Diabetologist",
      priorExperience:
        "Practicing Consultant Physician and Diabetologist with direct patient care experience in chronic diabetes, glycemic variance, and clinical workflow friction in tier-2/3 Indian cities",
      domainYears: 8,
    },
    ventureThesis:
      "Developing an AI-assisted clinical workflow and continuous patient monitoring platform to empower physicians with predictive glycemic tracking, guideline adherence, and automated patient triage.",
    problemStatement:
      "Chronic disease management, especially type-2 diabetes, suffers from fragmented patient follow-ups, lack of continuous glycemic decision support for busy clinicians, and a high doctor-patient ratio across India. Most digital solutions lack clinician adoption because they are designed without frontline medical context.",
    idealCandidateProfile: [
      "Passionate full-stack/AI engineer with 3+ years experience building web/mobile products in Python, TypeScript, and modern frameworks",
      "Strong interest in healthcare AI, clinical decision support, and digital health privacy standards (ABDM/HIPAA)",
      "Ability to own technical architecture 0-to-1, ship an MVP rapidly, and work directly alongside a clinical practitioner founder",
    ],
    responsibilities: [
      "Architect and implement the core AI clinical decision support engine and patient telemetry ingestion pipelines",
      "Build the physician web portal and mobile-friendly patient glycemic logging interface",
      "Lead technical product validation, medical data security protocols, and cloud infrastructure setup",
    ],
    studioBacked: false,
    createdAt: "2026-11-09T19:19:26.214Z",
    expiresInDays: 60,
    applicantsCount: 3,
    featured: true,
    companyName: "Dr. Baheti HealthTech",
    salaryRange: "25% - 35% Equity + Post-Seed Living Stipend",
    jobType: "Co-Founder",
  },
  {
    id: "opp-commerce-indiafy",
    title: "Indiafy – Unified Digital Commerce Ecosystem",
    role: "Technical Co-Founder (CTO)",
    roleType: "Co-Founder",
    commitment: "Full-time (Co-Founder)",
    sector: "Trading, Wholesale & Distribution",
    location: "Delhi NCR",
    equityRange: "20% - 30%",
    stipendOrSalary: "Milestone-Linked / Post-Seed",
    stage: "Feasibility & MVP",
    skills: [
      "Next.js",
      "Node.js",
      "PostgreSQL",
      "Multi-Tenant Architecture",
      "Quick Commerce APIs",
      "Supply Chain & Inventory Management",
      "ONDC / Catalog Integration",
    ],
    fundingStatus: "Early Stage / Bootstrapped MVP",
    founderBackground: {
      name: "Vaibhav Singh",
      headline: "Founder, Indiafy",
      priorExperience:
        "Digital commerce venture builder focusing on Indian MSME vendor onboarding, B2B wholesale distribution, and hyper-local supply chain integration",
      domainYears: 4,
    },
    ventureThesis:
      "Bridging the gap between traditional wholesale markets and modern digital commerce by unifying B2B wholesale, B2C e-commerce, and quick-commerce fulfillment into a single vendor-first ecosystem.",
    problemStatement:
      "India's traditional wholesale markets and local manufacturers lack digital visibility, unified multi-channel order orchestration, and modern logistics coordination, leaving them vulnerable to closed retail monopolies.",
    idealCandidateProfile: [
      "Technical co-founder with hands-on experience scaling multi-tenant commerce, marketplace backends, or supply chain systems",
      "Deep understanding of distributed catalogs, real-time inventory synchronization, and API-first logistics dispatching",
      "Relentless builder mentality ready to partner full-time to lead product architecture from 0-to-1",
    ],
    responsibilities: [
      "Build the multi-vendor catalog management, ordering, and reconciliation backend",
      "Develop real-time inventory synchronization and location-based quick-commerce dispatch APIs",
      "Lead technical product roadmap, DevOps, and integrations with regional logistics partners",
    ],
    studioBacked: false,
    createdAt: "2026-11-10T14:18:54.967Z",
    expiresInDays: 60,
    applicantsCount: 5,
    featured: true,
    companyName: "Indiafy Commerce",
    salaryRange: "20% - 30% Equity + Milestone Allocation",
    jobType: "Co-Founder",
  },
  {
    id: "opp-gtm-dasharath",
    title: "Commercial Digital Platform — Founding GTM & Business Development Co-Founder",
    role: "Go-to-Market / Sales Co-Founder",
    roleType: "Co-Founder",
    commitment: "Full-time (Co-Founder)",
    sector: "Tech & Software Ventures",
    location: "Pan-India / Remote",
    equityRange: "25% - 35%",
    stipendOrSalary: "Performance & Milestone Linked",
    stage: "Idea / Pre-Seed",
    skills: [
      "B2B Sales",
      "Outbound Enterprise BD",
      "Client Discovery & Acquisition",
      "Channel Partnerships",
      "GTM Strategy",
    ],
    fundingStatus: "Early Stage / Pre-Seed",
    founderBackground: {
      name: "Narendra Dasharath",
      headline: "Founder & Product Builder",
      priorExperience:
        "Early-stage venture builder developing technology solutions for commercial enterprises and digital platforms",
      domainYears: 3,
    },
    ventureThesis:
      "Building commercial software solutions for Indian businesses with high distribution velocity and enterprise client relationships.",
    problemStatement:
      "Early-stage product requires an aggressive, relationship-driven business development co-founder to run customer discovery, secure commercial pilot contracts, and build distribution channels from scratch.",
    idealCandidateProfile: [
      "Hunter sales professional or commercial BD lead with experience securing corporate client contracts in India",
      "Comfortable navigating pre-seed ambiguity, setting up sales funnels, and negotiating pilot commercial terms",
      "Looking for a meaningful founding equity stake to drive revenue and enterprise expansion",
    ],
    responsibilities: [
      "Lead outbound client acquisition, lead generation, and discovery calls with target business owners",
      "Negotiate and close paid pilot agreements, commercial partnerships, and distribution contracts",
      "Collaborate directly with the founder to iterate on customer value proposition and product-market fit",
    ],
    studioBacked: false,
    createdAt: "2026-11-03T14:27:07.332Z",
    expiresInDays: 60,
    applicantsCount: 2,
    featured: false,
    companyName: "Commercial Digital Platform",
    salaryRange: "25% - 35% Founding Equity",
    jobType: "Co-Founder",
  },
  {
    id: "opp-ai-bharat-bolo",
    title: "Bharat Bolo – Multilingual Indic Conversational AI Platform",
    role: "Technical Co-Founder (CTO)",
    roleType: "Co-Founder",
    commitment: "Full-time (Co-Founder)",
    sector: "B2B SaaS & Enterprise",
    location: "Mumbai",
    equityRange: "20% - 35%",
    stipendOrSalary: "Equity + Milestone Stipend Post-Seed",
    stage: "Idea / Pre-Seed",
    skills: [
      "Python",
      "Next.js",
      "React",
      "TypeScript",
      "LLM / Conversational AI",
      "Indic Speech Recognition & NLP",
      "PostgreSQL",
      "Cloud Scalability",
    ],
    fundingStatus: "Angel / Pre-Seed Validation Phase",
    founderBackground: {
      name: "Rama Moorthi",
      headline: "Founder & CEO, Bharat Bolo",
      priorExperience:
        "10+ years in lifecycle management of financial products, enterprise architecture, and multilingual consumer workflows",
      domainYears: 10,
    },
    ventureThesis:
      "Making AI accessible to every Indian, regardless of native language. Building a unified multilingual conversational platform to help businesses and customer-facing teams communicate seamlessly across natural Indian languages (Hindi, Marathi, Tamil, etc.).",
    problemStatement:
      "Over 90% of India's population communicates primarily in non-English native languages. Businesses and SMEs struggle to automate multilingual customer communications, support workflows, and service delivery with high nuance and accuracy.",
    idealCandidateProfile: [
      "Hands-on CTO / AI architect with expertise in LLMs, Indic NLP, and speech recognition pipelines",
      "Proficiency in Next.js, Python, FastAPI, and scalable microservices",
      "Eagerness to take full ownership of technology 0-to-1 under an equity-led founding partnership",
    ],
    responsibilities: [
      "Define technology strategy, core AI architecture, and model selection",
      "Lead engineering decisions and develop the initial market-ready MVP",
      "Build scalable cloud infrastructure and recruit the future engineering team",
    ],
    studioBacked: false,
    createdAt: "2026-11-23T13:38:32.156Z",
    expiresInDays: 60,
    applicantsCount: 4,
    featured: true,
    companyName: "Bharat Bolo",
    salaryRange: "20% - 35% Equity + Post-Seed Living Stipend",
    jobType: "Co-Founder",
  },
  {
    id: "opp-health-poriseba",
    title: "Poriseba Healthcare – Scaled Home & Community Healthcare Network",
    role: "Go-to-Market / Sales Co-Founder",
    roleType: "Co-Founder",
    commitment: "Full-time (Co-Founder)",
    sector: "Healthcare & HealthTech",
    location: "Other Location",
    equityRange: "15% - 25%",
    stipendOrSalary: "Founding Equity + Operating Revenue Share",
    stage: "Early Revenue (₹25L - ₹1Cr)",
    skills: [
      "Healthcare BD",
      "Hospital Partnerships",
      "B2B Sales",
      "Operational Scaling",
      "Financial Discipline",
      "Team Leadership",
    ],
    fundingStatus: "Revenue Generating / Bootstrapped MSME",
    founderBackground: {
      name: "Suva Sankar Chatterjee",
      headline: "Founder, Poriseba Healthcare Services",
      priorExperience:
        "8+ years building service-oriented healthcare, elderly home care, and patient bedside assistance networks across West Bengal",
      domainYears: 8,
    },
    ventureThesis:
      "Organizing India's fragmented home healthcare and elderly care sector by delivering trusted, hospital-partnered bedside clinical care, rehabilitation, and assisted living at home.",
    problemStatement:
      "Urban families face immense challenges finding verified, compassionate, and medically supervised elderly care and home nursing, while hospital discharge planners lack structured home transition partners.",
    idealCandidateProfile: [
      "Entrepreneurial commercial leader with 3-5 years experience in sales, startup operations, or healthcare management",
      "Ability to establish institutional hospital tie-ups and drive repeatable revenue",
      "Based in Kolkata or willing to relocate to build a high-impact regional healthcare enterprise",
    ],
    responsibilities: [
      "Lead commercial growth, corporate tie-ups, and institutional hospital networks",
      "Structure sales operations, pricing tiers, and financial reporting",
      "Scale caregiver recruitment and patient relationship management systems",
    ],
    studioBacked: false,
    createdAt: "2026-11-22T20:07:08.896Z",
    expiresInDays: 60,
    applicantsCount: 3,
    featured: true,
    companyName: "Poriseba Healthcare Services",
    salaryRange: "15% - 25% Equity + Revenue Share",
    jobType: "Co-Founder",
  },
  {
    id: "opp-commerce-ple",
    title: "PLE E-Store & SpeedZeel – Integrated Electronics Commerce & Logistics Ecosystem",
    role: "Technical Co-Founder (CTO)",
    roleType: "Co-Founder",
    commitment: "Full-time (Co-Founder)",
    sector: "Trading, Wholesale & Distribution",
    location: "Other Location",
    equityRange: "Up to 3% - 10% (Role Dependent)",
    stipendOrSalary: "Equity + Milestone Stipend Post-Seed",
    stage: "Feasibility & MVP",
    skills: [
      "Full-Stack Development",
      "E-Commerce Architecture",
      "Logistics & TMS (SpeedZeel)",
      "API Security",
      "Cloud DevOps",
      "Inventory Systems",
    ],
    fundingStatus: "Early Stage / RoC Registered Private Limited",
    founderBackground: {
      name: "Mohammed Zaid Kankudti",
      headline: "Founder & CEO, People's League of Electronics Pvt. Ltd.",
      priorExperience:
        "2+ years in electronics distribution, B2B/B2C marketplace development, vendor onboarding, and logistics coordination",
      domainYears: 2,
    },
    ventureThesis:
      "Bringing the entire electronics commerce ecosystem under one umbrella, connecting retail buyers, enterprise procurement teams, and regional distributors with proprietary logistics (SpeedZeel).",
    problemStatement:
      "Electronics procurement in Tier-2/3 cities is plagued by opaque distributor margins, fragmented warranty logistics, and lack of unified enterprise procurement systems.",
    idealCandidateProfile: [
      "Hands-on technology builder with deep problem-solving skills in web/mobile systems and cloud architecture",
      "Ability to independently evaluate existing codebases and optimize multi-vendor marketplace performance",
      "Collaborative mindset with high ownership and adaptability",
    ],
    responsibilities: [
      "Serve as Founding CTO, leading system design and technical architecture",
      "Oversee PLE E-Store and SpeedZeel logistics tracking system integration",
      "Ensure AES-256 data security, payment gateway reliability, and cloud scalability",
    ],
    studioBacked: false,
    createdAt: "2026-11-19T15:03:17.774Z",
    expiresInDays: 60,
    applicantsCount: 4,
    featured: true,
    companyName: "People's League of Electronics Pvt. Ltd.",
    salaryRange: "Founding Equity + Post-Seed Living Stipend",
    jobType: "Co-Founder",
  },
  {
    id: "opp-fintech-b2b-intelligence",
    title: "CredTrust B2B – Counterparty Risk & Commercial Intelligence Platform",
    role: "Technical Co-Founder (CTO)",
    roleType: "Co-Founder",
    commitment: "Full-time (Co-Founder)",
    sector: "FinTech & Financial Infrastructure",
    location: "Other Location",
    equityRange: "25% - 35%",
    stipendOrSalary: "Founding Equity Split",
    stage: "Idea / Pre-Seed",
    skills: [
      "FinTech APIs",
      "MCA / GSTN Data Scraping",
      "Risk Algorithms",
      "Python / FastAPI",
      "Next.js",
      "B2B Credit Intelligence",
    ],
    fundingStatus: "Pre-Seed Validation",
    founderBackground: {
      name: "Vishal Sanghaani",
      headline: "Founder, CredTrust Intelligence",
      priorExperience:
        "Commercial entrepreneur exploring counterparty credit risk and B2B vendor verification systems across Central India",
      domainYears: 5,
    },
    ventureThesis:
      "Solving counterparty payment default risk for MSME traders and manufacturers by aggregating real-time GSTN, MCA, and court record creditworthiness before entering transactions.",
    problemStatement:
      "Indian MSMEs lose billions in unpaid invoices because they enter contracts with unverified buyers without visibility into their litigation history or tax compliance track record.",
    idealCandidateProfile: [
      "Technical co-founder interested in financial data aggregation, entity verification APIs, and workflow dashboards",
      "Ability to build quick prototypes and iterate with early business owners",
    ],
    responsibilities: [
      "Build data aggregation pipelines integrating official statutory sources (MCA, GSTN, e-Courts)",
      "Develop the risk scoring API and user-facing verification reports portal",
    ],
    studioBacked: false,
    createdAt: "2026-11-16T09:46:26.841Z",
    expiresInDays: 60,
    applicantsCount: 2,
    featured: false,
    companyName: "CredTrust B2B",
    salaryRange: "25% - 35% Founding Equity",
    jobType: "Co-Founder",
  },
  {
    id: "opp-turnaround-pacific-designs",
    title: "Pacific Designs – Turnkey Interior Fit-Outs & Design-Build Enterprise Reboot",
    role: "Go-to-Market / Sales Co-Founder",
    roleType: "Co-Founder",
    commitment: "Full-time (Co-Founder)",
    sector: "PropTech & Real Estate",
    location: "Pan-India / Remote",
    equityRange: "Up to 50% Equity Split",
    stipendOrSalary: "Equity Partnership / Profit-Sharing",
    stage: "Idea / Pre-Seed",
    skills: [
      "Commercial Fit-Outs",
      "Turnkey Interior Contracting",
      "Corporate Client Acquisition",
      "Project BOQ Estimation",
      "Working Capital Management",
      "Vendor Management",
    ],
    fundingStatus: "Venture Restart / Seeking Capital Partner",
    founderBackground: {
      name: "Prashant Shrivastava",
      headline: "Principal Interior Architect & Delivery Lead, Pacific Designs",
      priorExperience:
        "15+ years experience and 100+ executed commercial, corporate, and residential turnkey interior design-build projects across India",
      domainYears: 15,
    },
    ventureThesis:
      "Restructuring and scaling a professional turnkey interior architecture and design-build practice to capture corporate fit-outs and commercial renovation demand across India with institutional execution.",
    problemStatement:
      "Turnkey interior contracting in India is overwhelmingly unorganized, plagued by cashflow mismanagement and delayed handovers, presenting a massive opportunity for an organized design-build brand with institutional credibility.",
    idealCandidateProfile: [
      "Financially capable entrepreneur, angel investor, or commercial co-founder interested in the high-ticket interior design-build sector",
      "Strong acumen in corporate business development, client contracts, and working capital management",
      "Looking for a meaningful founding partnership (up to 50% equity) alongside a 15-year veteran execution lead",
    ],
    responsibilities: [
      "Lead commercial strategy, corporate client acquisition, and working capital financing",
      "Structure commercial contract documentation, client milestone billing, and banking facilities",
      "Co-own brand positioning, regional expansion, and joint venture partnerships",
    ],
    studioBacked: false,
    createdAt: "2026-11-26T12:03:19.000Z",
    expiresInDays: 60,
    applicantsCount: 1,
    featured: true,
    companyName: "Pacific Designs",
    salaryRange: "Up to 50% Founding Equity",
    jobType: "Co-Founder",
  },
  {
    id: "opp-marketplace-shotconnect",
    title: "ShotConnect – Commercial Photography & Visual Content Marketplace",
    role: "Go-to-Market / Sales Co-Founder",
    roleType: "Co-Founder",
    commitment: "Full-time (Co-Founder)",
    sector: "Retail, E-Commerce & D2C Brands",
    location: "Pan-India / Remote",
    equityRange: "5% Strategic Equity (₹2.5L Investment)",
    stipendOrSalary: "Co-Founder & Strategic Investor Partnership",
    stage: "Idea / Pre-Seed",
    skills: [
      "Marketplace Operations",
      "D2C Brand Partnerships",
      "Studio & Photographer Onboarding",
      "Commercial Photography",
      "B2B Sales",
      "Visual Content Production",
    ],
    fundingStatus: "Raising ₹2.5 Lakh for 5% Strategic Equity",
    founderBackground: {
      name: "Ramya Ramakrishna",
      headline: "Founder, ShotConnect",
      priorExperience:
        "Building an early-stage creative marketplace connecting commercial brands with verified photographers, studios, and stylists",
      domainYears: 4,
    },
    ventureThesis:
      "Creating India's dedicated marketplace connecting emerging and established brands with verified photographers, studios, and product stylists for catalog, commercial, and high-converting visual content.",
    problemStatement:
      "Brands struggle to find reliable, high-quality commercial photographers, rental studios, and stylists with transparent pricing and standardized deliverable timelines, while creative professionals lack continuous enterprise brand pipelines.",
    idealCandidateProfile: [
      "Entrepreneurial individual or strategic angel based in India with deep ties to D2C brands, e-commerce, or creative agencies",
      "Strong capabilities in business development, brand partnerships, customer acquisition, and marketplace growth",
      "Willing to commit strategic expertise and ₹2.5 lakh for 5% equity as an active Co-Founder / Strategic Partner",
    ],
    responsibilities: [
      "Drive business strategy, brand partnership outreach, and commercial client acquisition across D2C and retail brands",
      "Lead supply-side onboarding for top-tier commercial photographers, styling agencies, and rental studios across major metros",
      "Co-lead platform scaling, unit economics optimization, and fundraising roadmap",
    ],
    studioBacked: false,
    createdAt: "2026-11-28T13:10:00.000Z",
    expiresInDays: 60,
    applicantsCount: 1,
    featured: true,
    companyName: "ShotConnect",
    salaryRange: "5% Strategic Equity (₹2.5L Allocation)",
    jobType: "Co-Founder",
  },
];
