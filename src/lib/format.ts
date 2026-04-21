import { PriorityLevel } from "../types/models";

export const formatDateTime = (iso: string | null) => {
  if (!iso) return "N/A";
  return new Date(iso).toLocaleString();
};

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString();

export const priorityWeight: Record<PriorityLevel, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export const sortByPriority = <T extends { priority: PriorityLevel }>(items: T[]) =>
  [...items].sort((a, b) => priorityWeight[b.priority] - priorityWeight[a.priority]);

export const nowIso = () => new Date().toISOString();
