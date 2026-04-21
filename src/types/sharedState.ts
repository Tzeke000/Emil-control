import { AgentState, MainGoal, RecoveryOption, RecoveryPlan, Step, Task, WorkLogEntry } from "./models";

export interface SharedSyncPacketLatest {
  json: string;
  text: string;
}

export interface SharedStateBundle {
  schemaVersion: "emil-shared-state/v1";
  exportedAt: string;
  activeMission: {
    mainGoals: MainGoal[];
    tasks: Task[];
    steps: Step[];
    recoveryPlans: RecoveryPlan[];
    recoveryOptions: RecoveryOption[];
  };
  agentState: AgentState;
  workLog: WorkLogEntry[];
  syncPacketLatest: SharedSyncPacketLatest;
}
