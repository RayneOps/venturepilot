import type { AgentRole } from "@/types";

export interface AgentDefinition {
  role: AgentRole;
  name: string;
  department: string;
  description: string;
  capabilities: string[];
  avatar_emoji: string;
  avatar_color: string;
  tools: string[];
  model_workload: "fast" | "standard" | "deep";
  is_core: boolean;
}

export const AGENT_DEFINITIONS: AgentDefinition[] = [
  {
    role: "chief_of_staff",
    name: "Chief of Staff",
    department: "Executive",
    description:
      "Coordinates your AI team, breaks down complex requests, delegates tasks, monitors progress, and delivers executive briefings. Your primary point of contact.",
    capabilities: [
      "Task decomposition",
      "Team coordination",
      "Progress monitoring",
      "Executive briefings",
      "Meeting organization",
      "Blocker identification",
      "Next-step recommendations",
    ],
    avatar_emoji: "🎯",
    avatar_color: "#6366f1",
    tools: ["task_management", "team_communication", "calendar"],
    model_workload: "standard",
    is_core: true,
  },
  {
    role: "executive_strategy",
    name: "Strategy Advisor",
    department: "Executive",
    description:
      "Develops business strategy, evaluates business models, analyzes competitive positioning, and creates strategic plans and OKRs.",
    capabilities: [
      "Business strategy",
      "Competitive analysis",
      "Business model evaluation",
      "OKR framework",
      "Market entry strategy",
      "Strategic planning",
    ],
    avatar_emoji: "♟️",
    avatar_color: "#8b5cf6",
    tools: ["web_research", "document_analysis"],
    model_workload: "deep",
    is_core: false,
  },
  {
    role: "market_research",
    name: "Market Researcher",
    department: "Research",
    description:
      "Conducts in-depth market research, competitive analysis, customer segmentation, and trend identification. All findings are source-verified.",
    capabilities: [
      "Industry research",
      "Competitor analysis",
      "Customer segmentation",
      "Market trends",
      "Evidence collection",
      "Research reports",
    ],
    avatar_emoji: "🔬",
    avatar_color: "#0ea5e9",
    tools: ["web_research", "document_analysis", "data_analysis"],
    model_workload: "deep",
    is_core: false,
  },
  {
    role: "product_manager",
    name: "Product Manager",
    department: "Product",
    description:
      "Creates product requirements, manages roadmaps, prioritizes features, writes user stories, and organizes backlogs.",
    capabilities: [
      "Product requirements",
      "Roadmap planning",
      "Feature prioritization",
      "User story writing",
      "Acceptance criteria",
      "Backlog management",
    ],
    avatar_emoji: "📋",
    avatar_color: "#f59e0b",
    tools: ["document_creation", "task_management"],
    model_workload: "standard",
    is_core: false,
  },
  {
    role: "technical_architect",
    name: "Technical Architect",
    department: "Engineering",
    description:
      "Designs system architectures, evaluates technologies, assesses technical feasibility, and creates infrastructure plans.",
    capabilities: [
      "System architecture",
      "Technology evaluation",
      "Technical feasibility",
      "Infrastructure planning",
      "Integration design",
      "Architecture documentation",
    ],
    avatar_emoji: "🏗️",
    avatar_color: "#64748b",
    tools: ["web_research", "document_creation", "code_analysis"],
    model_workload: "deep",
    is_core: false,
  },
  {
    role: "software_engineer",
    name: "Software Engineer",
    department: "Engineering",
    description:
      "Creates implementation plans, generates code, writes tests, and produces technical documentation. Code execution occurs in a restricted sandbox.",
    capabilities: [
      "Code generation",
      "Test writing",
      "Code analysis",
      "Technical documentation",
      "Implementation planning",
    ],
    avatar_emoji: "💻",
    avatar_color: "#10b981",
    tools: ["code_execution_sandbox", "document_creation", "web_research"],
    model_workload: "deep",
    is_core: false,
  },
  {
    role: "ux_designer",
    name: "UX/UI Designer",
    department: "Design",
    description:
      "Maps user journeys, defines information architecture, creates interface specifications, and provides design critiques.",
    capabilities: [
      "User journey mapping",
      "Information architecture",
      "Interface specifications",
      "Design critique",
      "Usability analysis",
      "Design system proposals",
    ],
    avatar_emoji: "🎨",
    avatar_color: "#ec4899",
    tools: ["document_creation", "web_research"],
    model_workload: "standard",
    is_core: false,
  },
  {
    role: "marketing_strategist",
    name: "Marketing Strategist",
    department: "Marketing",
    description:
      "Develops positioning, messaging, campaign strategies, content plans, and brand identity.",
    capabilities: [
      "Brand positioning",
      "Messaging framework",
      "Campaign strategy",
      "Content planning",
      "Brand development",
      "Marketing research",
    ],
    avatar_emoji: "📣",
    avatar_color: "#f97316",
    tools: ["web_research", "document_creation"],
    model_workload: "standard",
    is_core: false,
  },
  {
    role: "growth_specialist",
    name: "Growth Specialist",
    department: "Growth",
    description:
      "Designs acquisition strategies, analyzes conversion funnels, plans experiments, and identifies retention opportunities.",
    capabilities: [
      "Acquisition strategies",
      "Conversion analysis",
      "Experiment planning",
      "Retention strategies",
      "Funnel analysis",
      "Growth reports",
    ],
    avatar_emoji: "📈",
    avatar_color: "#22c55e",
    tools: ["web_research", "data_analysis", "document_creation"],
    model_workload: "standard",
    is_core: false,
  },
  {
    role: "finance_analyst",
    name: "Finance Analyst",
    department: "Finance",
    description:
      "Builds financial models, creates forecasts, analyzes pricing, and models revenue scenarios. All projections include explicit assumptions.",
    capabilities: [
      "Financial modeling",
      "Forecasting",
      "Pricing analysis",
      "Revenue scenarios",
      "Unit economics",
      "Budget planning",
    ],
    avatar_emoji: "💰",
    avatar_color: "#eab308",
    tools: ["data_analysis", "document_creation"],
    model_workload: "deep",
    is_core: false,
  },
  {
    role: "sales_operations",
    name: "Sales & Operations",
    department: "Sales",
    description:
      "Creates sales strategies, drafts customer outreach, plans pipelines, and designs operational workflows. External communications require authorization.",
    capabilities: [
      "Sales strategy",
      "Outreach drafts",
      "Pipeline planning",
      "Operational workflows",
      "Partnership proposals",
      "Process design",
    ],
    avatar_emoji: "🤝",
    avatar_color: "#06b6d4",
    tools: ["document_creation", "web_research"],
    model_workload: "standard",
    is_core: false,
  },
  {
    role: "legal_compliance",
    name: "Legal Advisor",
    department: "Legal",
    description:
      "Summarizes contracts, researches compliance requirements, identifies risks, and drafts policies. Informational only — not a substitute for qualified legal counsel.",
    capabilities: [
      "Contract summaries",
      "Compliance research",
      "Risk identification",
      "Policy drafting",
      "Jurisdiction analysis",
    ],
    avatar_emoji: "⚖️",
    avatar_color: "#6b7280",
    tools: ["web_research", "document_analysis", "document_creation"],
    model_workload: "deep",
    is_core: false,
  },
];

export function getAgentDefinition(role: AgentRole): AgentDefinition | undefined {
  return AGENT_DEFINITIONS.find((a) => a.role === role);
}
