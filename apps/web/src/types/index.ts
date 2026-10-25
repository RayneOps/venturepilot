// ─── Core domain types ──────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  display_name: string;
  role: string;
  timezone: string;
  avatar_url?: string;
  created_at: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  industry: string;
  stage: BusinessStage;
  description: string;
  website?: string;
  primary_market?: string;
  business_model?: string;
  logo_url?: string;
  created_at: string;
}

export type BusinessStage =
  | "idea"
  | "pre-seed"
  | "seed"
  | "series-a"
  | "series-b"
  | "growth"
  | "established";

// ─── Agents ────────────────────────────────────────────────────────────────

export type AgentRole =
  | "chief_of_staff"
  | "executive_strategy"
  | "market_research"
  | "product_manager"
  | "technical_architect"
  | "software_engineer"
  | "ux_designer"
  | "marketing_strategist"
  | "growth_specialist"
  | "finance_analyst"
  | "sales_operations"
  | "legal_compliance";

export type AgentStatus = "active" | "idle" | "busy" | "error" | "disabled";

export interface Agent {
  id: string;
  role: AgentRole;
  name: string;
  department: string;
  description: string;
  capabilities: string[];
  avatar_color: string;
  avatar_emoji: string;
  is_enabled: boolean;
  status: AgentStatus;
  current_task_count: number;
  model_settings: ModelConfig;
}

export interface ModelConfig {
  provider: "anthropic" | "openai" | "google" | "nvidia";
  model: string;
  temperature: number;
  max_tokens: number;
}

// Matches AgentResponse in services/api/routers/agents.py — this is the
// per-organization enablement record. Unlike `Agent` above, the backend does
// not return department/description/capabilities/avatar metadata; that
// static catalog data lives in `@/lib/agent-definitions` and is merged with
// this record client-side by `role`.
export interface OrgAgent {
  id: string;
  organization_id: string;
  role: AgentRole;
  name: string;
  is_enabled: boolean;
  model_config?: Record<string, unknown> | null;
  tool_allowlist?: string[] | null;
  budget_usd_per_month?: number | null;
  created_at: string;
}

// ─── Tasks ─────────────────────────────────────────────────────────────────

export type TaskStatus =
  | "draft"
  | "queued"
  | "assigned"
  | "running"
  | "waiting_dependency"
  | "waiting_approval"
  | "waiting_input"
  | "completed"
  | "failed"
  | "cancelled";

export type TaskPriority = "critical" | "high" | "medium" | "low";

export interface Task {
  id: string;
  organization_id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_agent_id?: string;
  assigned_agent?: Agent;
  project_id?: string;
  due_date?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  run_count: number;
  latest_run?: TaskRun;
  deliverables: Deliverable[];
}

export interface TaskRun {
  id: string;
  task_id: string;
  agent_id: string;
  status: "running" | "completed" | "failed" | "cancelled";
  started_at: string;
  ended_at?: string;
  model_used: string;
  input_tokens: number;
  output_tokens: number;
  estimated_cost_usd: number;
  tool_calls: number;
  error?: string;
  output_summary?: string;
}

export interface TaskEvent {
  id: string;
  task_id: string;
  run_id?: string;
  event_type: string;
  message: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

// ─── Projects ──────────────────────────────────────────────────────────────

export interface Project {
  id: string;
  organization_id: string;
  name: string;
  description: string;
  status: "active" | "paused" | "completed" | "archived";
  task_count: number;
  completed_task_count: number;
  created_at: string;
}

// ─── Deliverables ───────────────────────────────────────────────────────────

export interface Deliverable {
  id: string;
  task_id: string;
  title: string;
  type: "report" | "document" | "analysis" | "plan" | "code" | "other";
  content?: string;
  file_url?: string;
  created_at: string;
}

// ─── Messages & Chat ───────────────────────────────────────────────────────

// Matches ChannelResponse in services/api/routers/chat.py — the backend does
// not return `type`/`is_private`/`member_count`/`last_message_at`.
export interface Channel {
  id: string;
  organization_id: string;
  name: string;
  description?: string;
  channel_type: string;
  created_at: string;
}

// Matches MessageResponse in services/api/routers/chat.py — the backend does
// not return `sender_name`, `attachments`, or `is_streaming`.
export interface Message {
  id: string;
  channel_id: string;
  sender_id: string;
  sender_type: "user" | "agent";
  content: string;
  message_type: string;
  parent_message_id?: string;
  created_at: string;
}

export interface MessageAttachment {
  id: string;
  name: string;
  type: string;
  url: string;
  size: number;
}

// ─── Documents ─────────────────────────────────────────────────────────────

export type DocumentStatus = "uploaded" | "processing" | "indexed" | "failed";

export interface Document {
  id: string;
  organization_id: string;
  name: string;
  description?: string;
  file_type: string;
  file_size: number;
  file_url: string;
  status: DocumentStatus;
  folder?: string;
  tags: string[];
  created_by: string;
  created_at: string;
  updated_at: string;
}

// ─── Meetings ──────────────────────────────────────────────────────────────

export type MeetingStatus =
  | "scheduled"
  | "in_progress"
  | "completed"
  | "cancelled";

// Matches MeetingResponse in services/api/routers/meetings.py — the backend
// does not return `duration_minutes`, `facilitator_agent_id`, `livekit_room`,
// `participants`, `transcript_url`, or embedded `action_items` (those are
// fetched separately via /meetings/organizations/{org_id}/meetings/{id}/action-items).
// The agenda field is also named `agenda`, not `agenda_items`.
export interface Meeting {
  id: string;
  organization_id: string;
  title: string;
  description?: string;
  meeting_type: string;
  status: MeetingStatus;
  scheduled_at: string;
  started_at?: string;
  ended_at?: string;
  agenda?: string[];
  summary?: string;
  decisions?: string[];
  created_at: string;
}

export interface MeetingParticipant {
  id: string;
  meeting_id: string;
  user_id?: string;
  agent_id?: string;
  name: string;
  type: "human" | "ai";
  joined_at?: string;
  left_at?: string;
}

// Matches ActionItemResponse in services/api/routers/meetings.py.
export interface MeetingActionItem {
  id: string;
  meeting_id: string;
  description: string;
  assignee_type: "agent" | "human";
  assignee_id?: string;
  due_date?: string;
  status: string;
  created_at: string;
}

// ─── Approvals ─────────────────────────────────────────────────────────────

export type ApprovalStatus = "pending" | "approved" | "rejected" | "expired";
export type RiskLevel = "low" | "medium" | "high" | "critical";

export interface Approval {
  id: string;
  organization_id: string;
  requesting_agent_id: string;
  requesting_agent_name: string;
  operation_type: string;
  operation_description: string;
  operation_parameters: Record<string, unknown>;
  target: string;
  reason: string;
  risk_level: RiskLevel;
  estimated_cost_usd?: number;
  status: ApprovalStatus;
  expires_at: string;
  reviewed_by?: string;
  reviewed_at?: string;
  rejection_reason?: string;
  created_at: string;
}

// ─── Activity ──────────────────────────────────────────────────────────────

export interface ActivityEvent {
  id: string;
  organization_id: string;
  actor_type: "user" | "agent" | "system";
  actor_id: string;
  actor_name: string;
  event_type: string;
  description: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

// ─── Dashboard metrics ─────────────────────────────────────────────────────

export interface DashboardMetrics {
  active_agents: number;
  tasks_in_progress: number;
  tasks_awaiting_review: number;
  upcoming_meetings: number;
  recent_deliverables: number;
  pending_approvals: number;
  total_tokens_today: number;
  estimated_cost_today: number;
}
