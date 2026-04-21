export type EntityStatus =
  | "queued"
  | "in_progress"
  | "verifying"
  | "blocked"
  | "recovering"
  | "awaiting_approval"
  | "completed"
  | "failed_terminal";

export type PriorityLevel = "critical" | "high" | "medium" | "low";

export type BlockerType =
  | "missing_dependency"
  | "credential_issue"
  | "rate_limit"
  | "approval_needed"
  | "unknown"
  | "none";

export type WorkLogKind =
  | "task_created"
  | "task_updated"
  | "status_transition"
  | "step_attempt"
  | "verification_result"
  | "recovery_plan_created"
  | "recovery_option_selected"
  | "approval"
  | "completion"
  | "evidence_added"
  | "operator_note"
  | "sync_packet";

export interface MainGoal {
  id: string;
  title: string;
  description: string;
  status: EntityStatus;
  priority: PriorityLevel;
  targetMetric: string;
  targetValue: number;
  currentValue: number;
  dueAt: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  mainGoalId: string;
  parentTaskId: string | null;
  title: string;
  description: string;
  status: EntityStatus;
  priority: PriorityLevel;
  owner: string;
  expectedDurationMinutes: number;
  dueAt: string;
  blockerType: BlockerType | null;
  blockerReason: string | null;
  evidence: string | null;
  nextAction: string | null;
  approvalRequired: boolean;
  dependencyLinks: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Step {
  id: string;
  taskId: string;
  parentStepId: string | null;
  title: string;
  description: string;
  status: EntityStatus;
  expectedDurationMinutes: number;
  resultSummary: string | null;
  evidence: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface RecoveryPlan {
  id: string;
  taskId: string;
  triggerReason: string;
  hypothesis: string;
  selectedStrategy: string;
  status: EntityStatus;
  approvalRequired: boolean;
  retryCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RecoveryOption {
  id: string;
  recoveryPlanId: string;
  title: string;
  description: string;
  likelihoodScore: number | null;
  selected: boolean;
  createdAt: string;
}

export interface WorkLogEntry {
  id: string;
  relatedGoalId: string | null;
  relatedTaskId: string | null;
  relatedStepId: string | null;
  kind: WorkLogKind;
  message: string;
  metadataJson: string;
  createdAt: string;
}

export interface AgentState {
  id: string;
  currentMainGoalId: string | null;
  currentTaskId: string | null;
  currentStepId: string | null;
  currentStatus: EntityStatus;
  activeBlocker: string | null;
  latestWorkNote: string;
  latestSyncPacket: string;
  latestRecoveryDecision: string;
  nextAction: string;
  updatedAt: string;
}

export interface SyncPacketRecord {
  id: string;
  text: string;
  json: string;
  generatedAt: string;
  injectedAt: string | null;
}

export interface MissionState {
  mainGoals: MainGoal[];
  tasks: Task[];
  steps: Step[];
  recoveryPlans: RecoveryPlan[];
  recoveryOptions: RecoveryOption[];
  workLogs: WorkLogEntry[];
  agentState: AgentState;
  syncPackets: SyncPacketRecord[];
}
