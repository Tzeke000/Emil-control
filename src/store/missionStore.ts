import { create } from "zustand";
import { createId } from "../lib/id";
import { nowIso, priorityWeight } from "../lib/format";
import { canTransition } from "../lib/statusRules";
import { LocalJsonRepository } from "../lib/repository";
import { generateSyncPacket } from "../lib/syncPacket";
import {
  EntityStatus,
  MissionState,
  RecoveryPlan,
  Step,
  SyncPacketRecord,
  Task,
  WorkLogEntry,
} from "../types/models";

const repository = new LocalJsonRepository();
let stopSharedWatcher: (() => void) | null = null;
const WATCH_PREF_KEY = "emil_shared_state_watch_enabled";

type NewTaskInput = Pick<
  Task,
  "mainGoalId" | "title" | "description" | "priority" | "owner" | "expectedDurationMinutes" | "dueAt"
> & { parentTaskId?: string | null };

interface MissionStore {
  state: MissionState | null;
  loading: boolean;
  startupError: string | null;
  sharedStatePath: string | null;
  sharedWatchEnabled: boolean;
  selectedTaskId: string | null;
  search: string;
  statusFilter: EntityStatus | "all";
  priorityFilter: Task["priority"] | "all";
  sortBy: "priority" | "due" | "updated";
  boot: () => Promise<void>;
  selectTask: (id: string | null) => void;
  setSearch: (value: string) => void;
  setStatusFilter: (value: EntityStatus | "all") => void;
  setPriorityFilter: (value: Task["priority"] | "all") => void;
  setSortBy: (value: "priority" | "due" | "updated") => void;
  setSharedWatchEnabled: (enabled: boolean) => void;
  startSharedWatcher: () => void;
  stopSharedWatcher: () => void;
  createTask: (input: NewTaskInput) => void;
  editTask: (taskId: string, patch: Partial<Task>) => void;
  deleteTask: (taskId: string) => void;
  createRecoveryStep: (taskId: string, title: string, description: string) => void;
  createSubtask: (taskId: string, title: string) => void;
  updateTaskStatus: (taskId: string, to: EntityStatus, reason?: string) => void;
  reorderTaskPriority: (taskId: string, direction: "up" | "down") => void;
  approveTask: (taskId: string) => void;
  pauseTask: (taskId: string) => void;
  resumeTask: (taskId: string) => void;
  markBlocked: (taskId: string, reason: string) => void;
  markRecovering: (taskId: string, strategy: string) => void;
  attachEvidence: (taskId: string, evidence: string) => void;
  addOperatorNote: (taskId: string, note: string) => void;
  createWorkLog: (entry: Omit<WorkLogEntry, "id" | "createdAt">) => void;
  generatePacket: () => SyncPacketRecord | null;
  markInjected: (packetId: string) => void;
  exportState: () => Promise<void>;
  importState: () => Promise<void>;
  savePacketToDisk: (content: string, extension: "txt" | "json") => Promise<void>;
}

const withPersist = (state: MissionState | null) => {
  if (state) {
    repository.save(state);
  }
};

const updateTask = (state: MissionState, taskId: string, patch: Partial<Task>) => {
  const now = nowIso();
  state.tasks = state.tasks.map((task) => (task.id === taskId ? { ...task, ...patch, updatedAt: now } : task));
  state.agentState.updatedAt = now;
};

export const useMissionStore = create<MissionStore>((set, get) => ({
  state: null,
  loading: true,
  startupError: null,
  sharedStatePath: null,
  sharedWatchEnabled: localStorage.getItem(WATCH_PREF_KEY) !== "false",
  selectedTaskId: null,
  search: "",
  statusFilter: "all",
  priorityFilter: "all",
  sortBy: "priority",
  boot: async () => {
    console.info("[startup] store hydration start");
    try {
      const state = await repository.load();
      await repository.save(state);
      const sharedStatePath = await repository.getSharedStatePath();
      console.info("[startup] store hydration success");
      set({
        state,
        loading: false,
        startupError: null,
        sharedStatePath,
        selectedTaskId: state.agentState.currentTaskId,
      });
      if (get().sharedWatchEnabled) {
        get().startSharedWatcher();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error("[startup] store hydration failure", error);
      set({
        state: null,
        loading: false,
        startupError: `Store hydration failed: ${message}`,
      });
    }
  },
  selectTask: (id) => set({ selectedTaskId: id }),
  setSearch: (value) => set({ search: value }),
  setStatusFilter: (value) => set({ statusFilter: value }),
  setPriorityFilter: (value) => set({ priorityFilter: value }),
  setSortBy: (value) => set({ sortBy: value }),
  setSharedWatchEnabled: (enabled) => {
    localStorage.setItem(WATCH_PREF_KEY, String(enabled));
    set({ sharedWatchEnabled: enabled });
    if (enabled) {
      get().startSharedWatcher();
    } else {
      get().stopSharedWatcher();
    }
  },
  startSharedWatcher: () => {
    const store = get();
    if (!store.sharedWatchEnabled || stopSharedWatcher) return;
    console.info("[shared-state] watcher enabled");
    stopSharedWatcher = repository.watchSharedState((next) => {
      set({ state: next, selectedTaskId: next.agentState.currentTaskId, loading: false, startupError: null });
    });
  },
  stopSharedWatcher: () => {
    if (stopSharedWatcher) {
      stopSharedWatcher();
      stopSharedWatcher = null;
      console.info("[shared-state] watcher disabled");
    }
  },
  createTask: (input) => {
    const store = get();
    if (!store.state) return;
    const now = nowIso();
    const task: Task = {
      id: createId("task"),
      mainGoalId: input.mainGoalId,
      parentTaskId: input.parentTaskId ?? null,
      title: input.title,
      description: input.description,
      status: "queued",
      priority: input.priority,
      owner: input.owner,
      expectedDurationMinutes: input.expectedDurationMinutes,
      dueAt: input.dueAt,
      blockerType: null,
      blockerReason: null,
      evidence: null,
      nextAction: null,
      approvalRequired: false,
      dependencyLinks: [],
      notes: "",
      createdAt: now,
      updatedAt: now,
    };
    const state = { ...store.state, tasks: [task, ...store.state.tasks] };
    withPersist(state);
    set({ state });
    store.createWorkLog({
      relatedGoalId: task.mainGoalId,
      relatedTaskId: task.id,
      relatedStepId: null,
      kind: "task_created",
      message: `Task created: ${task.title}`,
      metadataJson: "{}",
    });
  },
  editTask: (taskId, patch) => {
    const store = get();
    if (!store.state) return;
    const state = { ...store.state, tasks: [...store.state.tasks] };
    updateTask(state, taskId, patch);
    withPersist(state);
    set({ state });
    store.createWorkLog({
      relatedGoalId: null,
      relatedTaskId: taskId,
      relatedStepId: null,
      kind: "task_updated",
      message: "Task updated by operator.",
      metadataJson: JSON.stringify(patch),
    });
  },
  deleteTask: (taskId) => {
    const store = get();
    if (!store.state) return;
    const currentState = store.state;
    const removedPlanIds = currentState.recoveryPlans.filter((plan) => plan.taskId === taskId).map((plan) => plan.id);
    const state: MissionState = {
      ...currentState,
      tasks: currentState.tasks.filter((task) => task.id !== taskId),
      steps: currentState.steps.filter((step) => step.taskId !== taskId),
      recoveryPlans: currentState.recoveryPlans.filter((plan) => plan.taskId !== taskId),
      recoveryOptions: currentState.recoveryOptions.filter((option) => !removedPlanIds.includes(option.recoveryPlanId)),
    };
    withPersist(state);
    set({ state, selectedTaskId: null });
    store.createWorkLog({
      relatedGoalId: null,
      relatedTaskId: taskId,
      relatedStepId: null,
      kind: "task_updated",
      message: "Task deleted by operator.",
      metadataJson: "{}",
    });
  },
  createRecoveryStep: (taskId, title, description) => {
    const store = get();
    if (!store.state) return;
    const now = nowIso();
    const step: Step = {
      id: createId("step"),
      taskId,
      parentStepId: null,
      title,
      description,
      status: "recovering",
      expectedDurationMinutes: 30,
      resultSummary: null,
      evidence: null,
      notes: "",
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    };
    const state = { ...store.state, steps: [step, ...store.state.steps] };
    withPersist(state);
    set({ state });
    store.createWorkLog({
      relatedGoalId: null,
      relatedTaskId: taskId,
      relatedStepId: step.id,
      kind: "step_attempt",
      message: `Recovery step added: ${title}`,
      metadataJson: "{}",
    });
  },
  createSubtask: (taskId, title) => {
    const store = get();
    if (!store.state) return;
    const parent = store.state.tasks.find((task) => task.id === taskId);
    if (!parent) return;
    get().createTask({
      mainGoalId: parent.mainGoalId,
      parentTaskId: taskId,
      title,
      description: "Subtask created by operator.",
      priority: parent.priority,
      owner: parent.owner,
      expectedDurationMinutes: 30,
      dueAt: parent.dueAt,
    });
  },
  updateTaskStatus: (taskId, to, reason) => {
    const store = get();
    if (!store.state) return;
    const task = store.state.tasks.find((item) => item.id === taskId);
    if (!task || !canTransition(task.status, to)) return;
    const state = { ...store.state, tasks: [...store.state.tasks] };
    updateTask(state, taskId, {
      status: to,
      blockerReason: to === "blocked" ? reason ?? task.blockerReason : task.blockerReason,
    });
    if (state.agentState.currentTaskId === taskId) {
      state.agentState.currentStatus = to;
      state.agentState.updatedAt = nowIso();
    }
    withPersist(state);
    set({ state });
    store.createWorkLog({
      relatedGoalId: task.mainGoalId,
      relatedTaskId: taskId,
      relatedStepId: null,
      kind: "status_transition",
      message: `Status moved from ${task.status} to ${to}.`,
      metadataJson: JSON.stringify({ from: task.status, to, reason }),
    });
  },
  reorderTaskPriority: (taskId, direction) => {
    const store = get();
    if (!store.state) return;
    const task = store.state.tasks.find((item) => item.id === taskId);
    if (!task) return;
    const levels: Task["priority"][] = ["low", "medium", "high", "critical"];
    const currentIndex = levels.indexOf(task.priority);
    const nextIndex =
      direction === "up" ? Math.min(levels.length - 1, currentIndex + 1) : Math.max(0, currentIndex - 1);
    get().editTask(taskId, { priority: levels[nextIndex] });
  },
  approveTask: (taskId) => {
    get().editTask(taskId, { approvalRequired: false });
    get().createWorkLog({
      relatedGoalId: null,
      relatedTaskId: taskId,
      relatedStepId: null,
      kind: "approval",
      message: "Task approved by operator.",
      metadataJson: "{}",
    });
  },
  pauseTask: (taskId) => get().updateTaskStatus(taskId, "awaiting_approval", "Paused by operator"),
  resumeTask: (taskId) => get().updateTaskStatus(taskId, "in_progress"),
  markBlocked: (taskId, reason) => {
    const store = get();
    if (!store.state) return;
    get().editTask(taskId, { blockerReason: reason, blockerType: "unknown" });
    const task = store.state.tasks.find((item) => item.id === taskId);
    if (!task) return;
    if (task.status === "in_progress") {
      get().updateTaskStatus(taskId, "blocked", reason);
    }
  },
  markRecovering: (taskId, strategy) => {
    const store = get();
    if (!store.state) return;
    const now = nowIso();
    const plan: RecoveryPlan = {
      id: createId("recovery"),
      taskId,
      triggerReason: "Task was blocked",
      hypothesis: "Alternative route can unblock execution",
      selectedStrategy: strategy,
      status: "recovering",
      approvalRequired: false,
      retryCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    const state = { ...store.state, recoveryPlans: [plan, ...store.state.recoveryPlans] };
    updateTask(state, taskId, { status: "recovering" });
    state.agentState.latestRecoveryDecision = strategy;
    state.agentState.updatedAt = now;
    withPersist(state);
    set({ state });
    store.createWorkLog({
      relatedGoalId: null,
      relatedTaskId: taskId,
      relatedStepId: null,
      kind: "recovery_plan_created",
      message: `Recovery started with strategy: ${strategy}`,
      metadataJson: JSON.stringify(plan),
    });
  },
  attachEvidence: (taskId, evidence) => {
    get().editTask(taskId, { evidence });
    get().createWorkLog({
      relatedGoalId: null,
      relatedTaskId: taskId,
      relatedStepId: null,
      kind: "evidence_added",
      message: "Evidence attached to task.",
      metadataJson: JSON.stringify({ evidence }),
    });
  },
  addOperatorNote: (taskId, note) => {
    const store = get();
    if (!store.state) return;
    const task = store.state.tasks.find((item) => item.id === taskId);
    if (!task) return;
    get().editTask(taskId, { notes: `${task.notes}\n${note}`.trim() });
    get().createWorkLog({
      relatedGoalId: null,
      relatedTaskId: taskId,
      relatedStepId: null,
      kind: "operator_note",
      message: note,
      metadataJson: "{}",
    });
  },
  createWorkLog: (entry) => {
    const store = get();
    if (!store.state) return;
    const item: WorkLogEntry = {
      id: createId("log"),
      createdAt: nowIso(),
      ...entry,
    };
    const state = { ...store.state, workLogs: [item, ...store.state.workLogs] };
    withPersist(state);
    set({ state });
  },
  generatePacket: () => {
    const store = get();
    if (!store.state) return null;
    const packet = generateSyncPacket(store.state);
    const item: SyncPacketRecord = {
      id: createId("packet"),
      text: packet.text,
      json: packet.json,
      generatedAt: nowIso(),
      injectedAt: null,
    };
    const state = {
      ...store.state,
      syncPackets: [item, ...store.state.syncPackets],
      agentState: {
        ...store.state.agentState,
        latestSyncPacket: packet.text,
        updatedAt: nowIso(),
      },
    };
    withPersist(state);
    set({ state });
    get().createWorkLog({
      relatedGoalId: store.state.agentState.currentMainGoalId,
      relatedTaskId: store.state.agentState.currentTaskId,
      relatedStepId: null,
      kind: "sync_packet",
      message: "Sync packet generated.",
      metadataJson: packet.json,
    });
    return item;
  },
  markInjected: (packetId) => {
    const store = get();
    if (!store.state) return;
    const state = {
      ...store.state,
      syncPackets: store.state.syncPackets.map((packet) =>
        packet.id === packetId ? { ...packet, injectedAt: nowIso() } : packet,
      ),
    };
    withPersist(state);
    set({ state });
  },
  exportState: async () => {
    const store = get();
    if (!store.state) return;
    await repository.exportState(store.state);
  },
  importState: async () => {
    try {
      const imported = await repository.importState();
      if (!imported) return;
      await repository.save(imported);
      set({ state: imported, selectedTaskId: imported.agentState.currentTaskId });
    } catch (error) {
      console.error("[shared-state] import failed", error);
      window.alert(error instanceof Error ? error.message : String(error));
    }
  },
  savePacketToDisk: async (content, extension) => {
    await repository.saveSyncPacket(content, extension);
  },
}));

export const selectVisibleTasks = (store: MissionStore) => {
  if (!store.state) return [];
  let filtered = store.state.tasks;
  if (store.search.trim()) {
    const query = store.search.toLowerCase();
    filtered = filtered.filter(
      (task) =>
        task.title.toLowerCase().includes(query) ||
        task.description.toLowerCase().includes(query) ||
        task.notes.toLowerCase().includes(query),
    );
  }
  if (store.statusFilter !== "all") {
    filtered = filtered.filter((task) => task.status === store.statusFilter);
  }
  if (store.priorityFilter !== "all") {
    filtered = filtered.filter((task) => task.priority === store.priorityFilter);
  }
  return [...filtered].sort((a, b) => {
    if (store.sortBy === "due") return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
    if (store.sortBy === "updated") return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    return priorityWeight[b.priority] - priorityWeight[a.priority];
  });
};
