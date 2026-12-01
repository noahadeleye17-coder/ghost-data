import type { Category, Risk, Service } from "@/lib/types";

/*
 * Seeded inbox for demo mode.
 *
 * Every company here is made up, and every domain uses the fake `.demo`
 * TLD so nothing can resolve to (or look like an accusation against) a
 * real business. Dates are stored as "days ago" so the demo always looks
 * recent, whenever it's opened.
 */

const DAY = 24 * 60 * 60 * 1000;

const DATA_BY_CATEGORY: Record<Category, string[]> = {
  fintech: ["Name", "Email", "Phone number", "BVN", "Bank details", "Phone contacts"],
  betting: ["Name", "Email", "Phone number", "Date of birth", "Payment info"],
  shopping: ["Name", "Email", "Phone number", "Home address", "Payment info"],
  social: ["Name", "Email", "Phone number", "Photos", "Contacts"],
  education: ["Name", "Email", "Phone number", "School records"],
  newsletter: ["Email"],
  other: ["Name", "Email", "Phone number"],
};

const RISK_BY_CATEGORY: Record<Category, Risk> = {
  fintech: "high",
  betting: "high",
  shopping: "medium",
  social: "medium",
  education: "medium",
  newsletter: "low",
  other: "medium",
};

interface SeedRequest {
  sentDaysAgo: number;
  status: "requested" | "confirmed_deleted" | "ghost";
  /** For ghosts: emails that arrived after the request. */
  evidence?: { subject: string; daysAgo: number }[];
}

type Seed = [
  name: string,
  slug: string,
  category: Category,
  emailCount: number,
  firstSeenDaysAgo: number,
  lastSeenDaysAgo: number,
  request?: SeedRequest,
];

const SEEDS: Seed[] = [
  // Loan apps and fintech
  ["QuickNaira Loans", "quicknaira", "fintech", 64, 610, 2, {
    sentDaysAgo: 12,
    status: "ghost",
    evidence: [
      { subject: "We miss you! Get up to N50,000 in 5 minutes", daysAgo: 6 },
      { subject: "Your loan limit has been increased", daysAgo: 2 },
    ],
  }],
  ["CashDash NG", "cashdash", "fintech", 41, 420, 9],
  ["PaySwift Wallet", "payswift", "fintech", 88, 900, 1],
  ["NairaNest Savings", "nairanest", "fintech", 23, 300, 30, { sentDaysAgo: 20, status: "confirmed_deleted" }],
  ["LoanLeaf", "loanleaf", "fintech", 37, 500, 15, { sentDaysAgo: 18, status: "requested" }],
  ["KudiKart Credit", "kudikart", "fintech", 19, 260, 40],
  ["FastCash 247", "fastcash247", "fintech", 52, 380, 3, {
    sentDaysAgo: 25,
    status: "ghost",
    evidence: [{ subject: "Final reminder: your pre-approved offer expires today", daysAgo: 3 }],
  }],
  ["Ajo Circle", "ajocircle", "fintech", 12, 200, 60],

  // Betting
  ["LuckySpin NG", "luckyspin", "betting", 120, 730, 1, {
    sentDaysAgo: 10,
    status: "ghost",
    evidence: [
      { subject: "Your N1,000 free bet is waiting", daysAgo: 7 },
      { subject: "Weekend jackpot: double odds on every match", daysAgo: 4 },
      { subject: "Come back and claim your bonus", daysAgo: 1 },
    ],
  }],
  ["GoalRush Bet", "goalrush", "betting", 76, 540, 5],
  ["StakeStar 9ja", "stakestar", "betting", 33, 330, 22, { sentDaysAgo: 14, status: "requested" }],
  ["Jackpot Junction", "jackpotjunction", "betting", 15, 190, 90],

  // Shopping
  ["ShopMart Express", "shopmart", "shopping", 142, 1100, 1, {
    sentDaysAgo: 8,
    status: "ghost",
    evidence: [{ subject: "Flash sale: 70% off this weekend only", daysAgo: 3 }],
  }],
  ["MarketMama", "marketmama", "shopping", 58, 640, 4],
  ["GadgetHub NG", "gadgethub", "shopping", 27, 410, 18],
  ["Fashion Lane", "fashionlane", "shopping", 44, 520, 7],
  ["FreshBasket Groceries", "freshbasket", "shopping", 31, 280, 11, { sentDaysAgo: 30, status: "confirmed_deleted" }],
  ["BuyBay Deals", "buybay", "shopping", 66, 800, 2],
  ["KiddiesCorner", "kiddiescorner", "shopping", 9, 150, 70],

  // Social
  ["ChatterBox", "chatterbox", "social", 95, 1200, 1],
  ["VibeSnap", "vibesnap", "social", 48, 700, 6],
  ["LinkUp Pro", "linkuppro", "social", 39, 650, 3],
  ["CampusCircle", "campuscircle", "social", 14, 900, 200, { sentDaysAgo: 9, status: "requested" }],

  // Education
  ["UniPortal Plus", "uniportal", "education", 72, 1400, 12],
  ["ExamPrep Academy", "examprep", "education", 25, 980, 150],
  ["CodeCamp Lagos", "codecamplagos", "education", 18, 400, 35],
  ["LearnLoop", "learnloop", "education", 21, 310, 20],

  // Other services
  ["RideNow", "ridenow", "other", 57, 860, 3],
  ["BusLink NG", "buslink", "other", 13, 240, 45],
  ["FlyCheap Travel", "flycheap", "other", 22, 600, 80],
  ["StreamPlus TV", "streamplus", "other", 34, 500, 8],
  ["HealthFirst Clinic", "healthfirst", "other", 8, 350, 100],
  ["PowerTok Electricity", "powertok", "other", 46, 720, 5],

  // Newsletters
  ["Daily Naija Digest", "dailynaijadigest", "newsletter", 180, 900, 1],
  ["TechBrief Weekly", "techbrief", "newsletter", 52, 400, 4],
  ["Afrobeats Insider", "afrobeatsinsider", "newsletter", 40, 330, 6],
  ["Recipe Corner", "recipecorner", "newsletter", 29, 280, 13],
  ["Football Fanzone", "footballfanzone", "newsletter", 63, 520, 2],
  ["JobAlert NG", "jobalert", "newsletter", 110, 700, 1, { sentDaysAgo: 16, status: "requested" }],
  ["Crypto Daily Brief", "cryptodaily", "newsletter", 35, 260, 9],
];

/** Build the demo services relative to `now`, so dates always look recent. */
export function getDemoServices(now: number = Date.now()): Service[] {
  const daysAgo = (n: number) => now - n * DAY;

  return SEEDS.map(([name, slug, category, emailCount, first, last, req]) => {
    const domain = `${slug}.demo`;
    const service: Service = {
      domain,
      displayName: name,
      emailCount,
      firstSeen: daysAgo(first),
      lastSeen: daysAgo(last),
      category,
      risk: RISK_BY_CATEGORY[category],
      estDataHeld: DATA_BY_CATEGORY[category],
    };
    if (req) {
      service.request = {
        sentAt: daysAgo(req.sentDaysAgo),
        status: req.status,
        ghostEvidence: (req.evidence ?? []).map((e) => ({
          sender: `${name} <hello@${domain}>`,
          subject: e.subject,
          receivedAt: daysAgo(e.daysAgo),
        })),
      };
    }
    return service;
  });
}
