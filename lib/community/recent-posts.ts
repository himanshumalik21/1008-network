import type { Pillar, PostSource } from "./shared";

type RecentPost = {
  id: string;
  pillar: Pillar;
  title: string;
  body: string;
  source: PostSource;
};

export const recentPosts: RecentPost[] = [
  {
    id: "b00955ef-97e3-4335-92d6-a0f6d83e3e80", pillar: "network",
    title: "Paytm is hiring a data-focused product manager in Noida",
    body: "Paytm has an on-site product role in Noida for someone with two to five years of experience. The team wants a PM who can take a problem from a business such as lending, test a data or AI solution, and show that it improved a business metric. The employer's careers page has the full role and application.\n\nIf you were hiring your first data-focused PM, what work sample would tell you the most?",
    source: { name: "Paytm Careers", date: "24 Dec 2026", url: "https://jobs.lever.co/paytm/54bf71dc-4496-4d3d-a6db-24d7e71f54b9" },
  },
  {
    id: "12f29bb6-3c97-4b11-90c9-976fb0267fe0", pillar: "capital",
    title: "IndiGo Ventures invests in NuPlay AI after working with the startup",
    body: "IndiGo Ventures extended NuPlay AI's Series A after the two companies had already worked together on tools for hiring and onboarding. The investment amount was undisclosed. Their expanded collaboration will include customer service and tools for frontline staff.\n\nIf an enterprise pilot opens the door to an investment, what terms would help you stay free to sell to other customers?",
    source: { name: "Press Trust of India via Business Standard", date: "21 Dec 2026", url: "https://www.business-standard.com/companies/news/indigo-ventures-invests-in-enterprise-agentic-ai-company-nuplay-ai-126122100354_1.html" },
  },
  {
    id: "95c5179f-b93a-4088-96f0-56c810c3b5e2", pillar: "capital",
    title: "Brahma AI closes the first $65 million of its $150 million round",
    body: "In a stock exchange filing on 24 December, Prime Focus said the first $65 million of Brahma AI's Multiples-led round was funded on 23 December. The filing says the remaining $85 million is due at a second closing by 31 January 2027.\n\nFor founders who have raised in tranches, how did you decide which hires or purchases could go ahead after the first close?",
    source: { name: "Prime Focus filing with NSE", date: "24 Dec 2026", url: "https://nsearchives.nseindia.com/corporate/PFOCUS_24122026121457_PFLReg30Multiples24122026.pdf" },
  },
  {
    id: "84ed1d22-602d-4241-b196-146b406ea196", pillar: "studio",
    title: "What should an ONDC onboarding partner handle for a small brand?",
    body: "India's Ministry of MSME reported that 15,522 micro and small enterprises were live on ONDC as of 30 November. The ministry says sellers join through Seller Network Participants, directly or through aggregators, and that its TEAM scheme supports micro and small enterprises.\n\nIf you outsourced onboarding, which tasks stayed with the partner after launch: catalog updates, order exceptions, returns, or payment reconciliation?",
    source: { name: "Press Information Bureau, Ministry of MSME", date: "21 Dec 2026", url: "https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2352411&lang=2&reg=48" },
  },
  {
    id: "2d27cd09-83ae-445b-ac82-3da858c5d705", pillar: "studio",
    title: "What records do you keep when a buyer pays late?",
    body: "A December update from India's Ministry of MSME describes changes to the process for resolving delayed payments to micro and small suppliers, including timelines for mediation and arbitration and an online dispute resolution mechanism.\n\nIf an outside bookkeeper runs your receivables, what do you make sure your own team can retrieve quickly: signed POs, delivery acknowledgements, invoice approvals, or follow-up history?",
    source: { name: "Press Information Bureau, Ministry of MSME", date: "21 Dec 2026", url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2352404&lang=1&reg=3" },
  },
  {
    id: "7d5cb195-ac63-407d-9e21-145e09e01242", pillar: "gigs",
    title: "Student teams can pitch an AI-for-science prototype to India’s NSM",
    body: "In its 23 December post, the National Supercomputing Mission invited teams of two to five science and engineering students or research scholars to propose a project for its AI for Science Hackathon. Proposals close on 4 January at 11:59 p.m. IST or when the first 600 submissions arrive, whichever comes first.\n\nIf you qualify and need a teammate, which skills can you bring and what would you aim to demonstrate in the first week?",
    source: { name: "National Supercomputing Mission", date: "23 Dec 2026", url: "https://nsmindia.in/human-resource-development-nsm-ai-for-science-hackathon-2027/" },
  },
];

export function recentPostSource(id: string) {
  return recentPosts.find(post => post.id === id)?.source;
}
