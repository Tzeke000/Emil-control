import { EntityStatus } from "../types/models";

const transitions: Record<EntityStatus, EntityStatus[]> = {
  queued: ["in_progress", "failed_terminal"],
  in_progress: ["verifying", "blocked", "awaiting_approval", "failed_terminal"],
  verifying: ["completed", "recovering", "failed_terminal"],
  blocked: ["recovering", "awaiting_approval", "failed_terminal"],
  recovering: ["in_progress", "blocked", "awaiting_approval", "failed_terminal"],
  awaiting_approval: ["in_progress", "recovering", "failed_terminal"],
  completed: [],
  failed_terminal: [],
};

export const statusLabel: Record<EntityStatus, string> = {
  queued: "Queued",
  in_progress: "In Progress",
  verifying: "Verifying",
  blocked: "Blocked",
  recovering: "Recovering",
  awaiting_approval: "Awaiting Approval",
  completed: "Completed",
  failed_terminal: "Failed Terminal",
};

export const canTransition = (from: EntityStatus, to: EntityStatus) =>
  transitions[from].includes(to);

export const transitionOptions = (status: EntityStatus) => transitions[status];
