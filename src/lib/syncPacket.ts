import { sortByPriority } from "./format";
import { MissionState, Task } from "../types/models";

const topByStatus = (tasks: Task[], statuses: Task["status"][], limit = 5) =>
  sortByPriority(tasks.filter((task) => statuses.includes(task.status))).slice(0, limit);

export interface SyncPacketResult {
  text: string;
  json: string;
}

export const generateSyncPacket = (state: MissionState): SyncPacketResult => {
  const goal = state.mainGoals.find((g) => g.id === state.agentState.currentMainGoalId) ?? state.mainGoals[0];
  const currentTask = state.tasks.find((task) => task.id === state.agentState.currentTaskId) ?? null;
  const blockedTasks = state.tasks.filter((task) => task.status === "blocked" || task.status === "recovering");
  const activeTasks = state.tasks.filter((task) =>
    ["in_progress", "verifying", "recovering", "blocked", "awaiting_approval"].includes(task.status),
  );
  const selectedRecoveryPlans = state.recoveryPlans.filter((plan) =>
    ["recovering", "awaiting_approval", "in_progress"].includes(plan.status),
  );
  const priorities = topByStatus(
    state.tasks,
    ["in_progress", "recovering", "verifying", "queued", "awaiting_approval"],
    4,
  );

  const packet = {
    generatedAt: new Date().toISOString(),
    mainGoal: goal
      ? {
          id: goal.id,
          title: goal.title,
          status: goal.status,
          currentValue: goal.currentValue,
          targetValue: goal.targetValue,
        }
      : null,
    currentPhase: state.agentState.currentStatus,
    topPriorities: priorities.map((task) => ({
      id: task.id,
      title: task.title,
      status: task.status,
      nextAction: task.nextAction,
    })),
    currentTask: currentTask
      ? {
          id: currentTask.id,
          title: currentTask.title,
          status: currentTask.status,
          blockerReason: currentTask.blockerReason,
          nextAction: currentTask.nextAction,
        }
      : null,
    activeTasks: activeTasks.map((task) => ({
      id: task.id,
      title: task.title,
      status: task.status,
      priority: task.priority,
    })),
    blockedTasks: blockedTasks.map((task) => ({
      id: task.id,
      title: task.title,
      blockerType: task.blockerType,
      blockerReason: task.blockerReason,
    })),
    selectedRecoveryPlans: selectedRecoveryPlans.map((plan) => ({
      id: plan.id,
      taskId: plan.taskId,
      selectedStrategy: plan.selectedStrategy,
      status: plan.status,
    })),
    todaysFocus: priorities.map((task) => task.title),
    rules: [
      "reporting is not completion",
      "blocked tasks require recovery planning",
      "completed tasks require evidence",
    ],
    nextActions: priorities.map((task) => task.nextAction).filter(Boolean),
  };

  const text = [
    "# Emil Sync Packet",
    `Generated: ${packet.generatedAt}`,
    "",
    "## Main Goal",
    packet.mainGoal ? `${packet.mainGoal.title} (${packet.mainGoal.currentValue}/${packet.mainGoal.targetValue})` : "N/A",
    "",
    "## Current Phase",
    packet.currentPhase,
    "",
    "## Top Priorities",
    ...packet.topPriorities.map((priority, index) => `${index + 1}. ${priority.title} [${priority.status}]`),
    "",
    "## Current Task",
    packet.currentTask ? `${packet.currentTask.title} -> ${packet.currentTask.nextAction ?? "No next action set"}` : "N/A",
    "",
    "## Active Blockers",
    ...packet.blockedTasks.map((task) => `- ${task.title}: ${task.blockerReason ?? "Unknown reason"}`),
    "",
    "## Selected Recovery Plans",
    ...packet.selectedRecoveryPlans.map((plan) => `- ${plan.taskId}: ${plan.selectedStrategy}`),
    "",
    "## Rules",
    ...packet.rules.map((rule) => `- ${rule}`),
    "",
    "## Next Actions",
    ...packet.nextActions.map((action) => `- ${action}`),
  ].join("\n");

  return { text, json: JSON.stringify(packet, null, 2) };
};
