// Seed data from ~/clawd/mission-control/data/leads.json and ~/clawd/TASKS.md
// Run once to populate IndexedDB stores

import { put, getAll, type StoreName } from "./storage";

interface Lead {
  id: string;
  name: string;
  company?: string;
  contact?: string;
  notes?: string;
  nextAction?: string;
  category: string;
  status: string;
  createdAt: number;
}

interface Task {
  id: string;
  title: string;
  description?: string;
  status: "backlog" | "todo" | "running" | "done";
  priority?: "low" | "medium" | "high";
  createdAt: number;
}

// --- CRM Leads (from leads.json) ---

const LEADS: Lead[] = [
  // Closed Investors
  { id: "inv-001", name: "Patrick Mason (Tres)", contact: "@TresFlames", category: "investors", status: "closed", notes: "Largest investor — $50K", createdAt: Date.now() },
  { id: "inv-002", name: "NDF / NFTDefi", contact: "@NFTDefiFutures", category: "investors", status: "closed", notes: "North America", createdAt: Date.now() },
  { id: "inv-003", name: "Bera", contact: "@beracap", category: "investors", status: "closed", notes: "South Asia", createdAt: Date.now() },
  { id: "inv-004", name: "Edu Rio", contact: "@EduRio_", category: "investors", status: "closed", notes: "Europe", createdAt: Date.now() },
  { id: "inv-005", name: "Castillo", contact: "@CastilloTrading", category: "investors", status: "closed", notes: "", createdAt: Date.now() },
  { id: "inv-006", name: "Fernando", contact: "@fer_defi", category: "investors", status: "closed", notes: "", createdAt: Date.now() },
  { id: "inv-007", name: "Eric", category: "investors", status: "closed", notes: "Strykr investor", createdAt: Date.now() },

  // Advisors
  { id: "adv-001", name: "Glenn Rothwell", contact: "@glennonchain", category: "advisors", status: "contacted", notes: "Works at Alchemy. Connections to Archetype, Robot Ventures, Adventure Fund, Lightspeed, Flybridge, DeFiance Capital", createdAt: Date.now() },
  { id: "adv-002", name: "Dante", category: "advisors", status: "contacted", notes: "Consultant helping with fundraising for Strykr", createdAt: Date.now() },

  // Fundraising (17 VCs)
  { id: "fund-001", name: "Marcus", company: "IC Markets", category: "fundraising", status: "contacted", notes: "IC Markets connection", nextAction: "Follow up", createdAt: Date.now() },
  { id: "fund-002", name: "Echo", company: "Crowdfunding", category: "fundraising", status: "negotiating", notes: "Crowdfunding round — needs completion", nextAction: "Complete round", createdAt: Date.now() },
  { id: "fund-003", name: "1KX", category: "fundraising", status: "meeting", notes: "Calls scheduled this week — check Google Calendar", nextAction: "Prepare for calls", createdAt: Date.now() },
  { id: "fund-004", name: "OG Labs", category: "fundraising", status: "new", notes: "", createdAt: Date.now() },
  { id: "fund-005", name: "2048 Ventures", contact: "@2048vc", category: "fundraising", status: "new", notes: "Thesis-driven, leads pre-seed. Direct DM path.", nextAction: "DM on X", createdAt: Date.now() },
  { id: "fund-006", name: "Redbud VC", contact: "@redbudvc / @brettcalhounn", category: "fundraising", status: "new", notes: "Founders strengthened by struggle. Direct DM path.", nextAction: "DM on X", createdAt: Date.now() },
  { id: "fund-007", name: "Active Capital", contact: "@patmatthews / @christophersaum", category: "fundraising", status: "new", notes: "Pat Matthews GP. 18 deals in 2025. Solo technical founders. $100K-$1M checks. DMs open.", nextAction: "DM Pat", createdAt: Date.now() },
  { id: "fund-008", name: "Martin Tobias", contact: "@MartinGTobias", category: "fundraising", status: "new", notes: "Solo GP, 29 companies Fund I. $250K-$500K checks. Active on X.", nextAction: "DM on X", createdAt: Date.now() },
  { id: "fund-009", name: "Y Combinator", contact: "@ycombinator / @garrytan", category: "fundraising", status: "new", notes: "Long shot but high value.", nextAction: "Apply", createdAt: Date.now() },
  { id: "fund-010", name: "TheoryForge VC", contact: "@TheoryForgeVC / @MattPRD", category: "fundraising", status: "new", notes: "AI fund. Warm intro via Bera.", nextAction: "Ask Bera for intro", createdAt: Date.now() },
  { id: "fund-011", name: "Varrock VC", contact: "@richardchen39", category: "fundraising", status: "new", notes: "Richard Chen, $30M fund. Ex-1confirmation. Crypto-native. $600K-$900K checks.", nextAction: "DM on X", createdAt: Date.now() },
  { id: "fund-012", name: "Frachtis VC", contact: "@frachtisvc / @0xave", category: "fundraising", status: "new", notes: "Xave Meegan GP. OK pre-product/pre-revenue. Happy leading.", nextAction: "DM on X", createdAt: Date.now() },
  { id: "fund-013", name: "Archetype", contact: "@Archetypevc", category: "fundraising", status: "new", notes: "$100M crypto fund, NY-based. Warm intro via Glenn.", nextAction: "Ask Glenn for intro", createdAt: Date.now() },
  { id: "fund-014", name: "Robot Ventures", contact: "@robotventures", category: "fundraising", status: "new", notes: "Robert Leshner (Compound founder). Warm intro via Glenn.", nextAction: "Ask Glenn for intro", createdAt: Date.now() },
  { id: "fund-015", name: "a16z Crypto (APAC)", contact: "@sungmo_apac16z", category: "fundraising", status: "new", notes: "Crypto focus. Big but worth a shot.", nextAction: "Research application process", createdAt: Date.now() },
  { id: "fund-016", name: "Jesse Pollak (Base)", contact: "@jessepollak", category: "fundraising", status: "new", notes: "Warm intro via Castillo. Base ecosystem lead.", nextAction: "Ask Castillo for intro", createdAt: Date.now() },
  { id: "fund-017", name: "David Tso", company: "Base Ventures", contact: "@davidtsocy", category: "fundraising", status: "new", notes: "Warm intro via Castillo. Base ecosystem.", nextAction: "Ask Castillo for intro", createdAt: Date.now() },

  // Strykr Labs Sales
  { id: "sales-001", name: "Dexhub", category: "strykr-labs", status: "new", notes: "Strykr Labs potential client", createdAt: Date.now() },
  { id: "sales-002", name: "Lau", category: "strykr-labs", status: "new", notes: "Strykr Labs potential client", createdAt: Date.now() },
  { id: "sales-003", name: "Nick", category: "strykr-labs", status: "new", notes: "Strykr Labs potential client", createdAt: Date.now() },
  { id: "sales-004", name: "Julian", category: "strykr-labs", status: "new", notes: "Strykr Labs potential client", createdAt: Date.now() },

  // Hackathon Wins
  { id: "hack-001", name: "Base Chain Hackathon #1", category: "hackathons", status: "closed", notes: "Winner — on resume", createdAt: Date.now() },
  { id: "hack-002", name: "Base Chain Hackathon #2", category: "hackathons", status: "closed", notes: "Winner — on resume", createdAt: Date.now() },
  { id: "hack-003", name: "Worldchain Grant", category: "hackathons", status: "closed", notes: "Grant — on resume", createdAt: Date.now() },
  { id: "hack-004", name: "Deel 'The Pitch'", contact: "@deel", category: "hackathons", status: "new", notes: "Global startup pitch competition. Up to $1M (global) or $50K (regional). Strykr uses Deel for payroll — strong fit.", nextAction: "Apply", createdAt: Date.now() },

  // Hackathon Leads
  { id: "hack-005", name: "Surge", category: "hackathons", status: "new", notes: "Hackathon lead", createdAt: Date.now() },
  { id: "hack-006", name: "David Eisenhaur", category: "hackathons", status: "new", notes: "Hackathon lead", createdAt: Date.now() },
  { id: "hack-007", name: "NESA (Liz)", category: "hackathons", status: "new", notes: "Hackathon lead — contact is Liz", createdAt: Date.now() },
];

// --- Tasks (from TASKS.md) ---

const TASKS: Task[] = [
  // Company — High Priority
  { id: "task-001", title: "Categorize leads in CRM", description: "Pull leads from hackathons, fundraising, partnerships, acquisitions. Tag by category. Check chat history for prior lead work.", status: "done", priority: "high", createdAt: Date.now() },
  { id: "task-002", title: "Content strategy for Strykr", description: "Define content pillars. Plan LinkedIn posting cadence. Plan X.com posting cadence. Evaluate Facebook (worth it?).", status: "todo", priority: "high", createdAt: Date.now() },
  { id: "task-003", title: "Complete Echo crowdfunding round", description: "Review Echo platform status. Identify blockers. Complete required steps. Needs Ty.", status: "todo", priority: "high", createdAt: Date.now() },
  { id: "task-004", title: "Email drip campaign for Prism", description: "Define target audience. Write email sequence (5-7 emails). Set up in email platform.", status: "backlog", priority: "high", createdAt: Date.now() },
  { id: "task-005", title: "Scale Prism API", description: "Identify scaling bottlenecks. Infrastructure improvements. Pricing strategy for growth.", status: "backlog", priority: "high", createdAt: Date.now() },

  // Tomorrow's items
  { id: "task-006", title: "Cal.com → Lead creation webhook", description: "Auto-create leads from Cal.com bookings. Research Cal.com API.", status: "todo", priority: "high", createdAt: Date.now() },
  { id: "task-007", title: "Fireflies.ai → Notes extraction", description: "Extract meeting notes from Fireflies. Update leads with meeting context.", status: "todo", priority: "medium", createdAt: Date.now() },
  { id: "task-008", title: "Daily fitness reminders (cron)", description: "Set up cron jobs for daily workout, creatine, and protein reminders via Telegram.", status: "todo", priority: "medium", createdAt: Date.now() },
  { id: "task-009", title: "Content strategy draft for Strykr", description: "Draft content pillars and posting cadence. LinkedIn + X. Align with mission.", status: "todo", priority: "high", createdAt: Date.now() },

  // Personal goals
  { id: "task-010", title: "Hit $20K/month income", description: "Current: $60K+ revenue at Strykr. Levers: Strykr salary, side projects, passive income.", status: "backlog", priority: "high", createdAt: Date.now() },
  { id: "task-011", title: "Deploy Gateway Control UI", description: "Build and copy to gateway dist/control-ui/. Make it the live dashboard at :18789.", status: "todo", priority: "medium", createdAt: Date.now() },

  // Running
  { id: "task-012", title: "Import leads & seed tasks into control UI", description: "Populate CRM and kanban from leads.json and TASKS.md.", status: "running", priority: "high", createdAt: Date.now() },
];

// --- Seed function ---

export async function seedAll(): Promise<{ leads: number; tasks: number; skippedLeads: number; skippedTasks: number }> {
  const existingLeads = await getAll<Lead>("leads" as StoreName);
  const existingTasks = await getAll<Task>("tasks" as StoreName);

  const existingLeadIds = new Set(existingLeads.map((l) => l.id));
  const existingTaskIds = new Set(existingTasks.map((t) => t.id));

  let leadCount = 0;
  let skippedLeads = 0;
  for (const lead of LEADS) {
    if (existingLeadIds.has(lead.id)) {
      skippedLeads++;
      continue;
    }
    await put("leads" as StoreName, lead);
    leadCount++;
  }

  let taskCount = 0;
  let skippedTasks = 0;
  for (const task of TASKS) {
    if (existingTaskIds.has(task.id)) {
      skippedTasks++;
      continue;
    }
    await put("tasks" as StoreName, task);
    taskCount++;
  }

  return { leads: leadCount, tasks: taskCount, skippedLeads, skippedTasks };
}
