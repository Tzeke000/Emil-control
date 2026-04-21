import { ReactNode } from "react";
import { StatusPill } from "../ui/StatusPill";
import { AgentState, MissionState } from "../../types/models";
import { formatDateTime } from "../../lib/format";

export type AppPage = "dashboard" | "tasks" | "recovery" | "logs" | "sync";

const navItems: { id: AppPage; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "tasks", label: "Goals / Tasks / Steps" },
  { id: "recovery", label: "Blockers + Recovery" },
  { id: "logs", label: "Audit / Evidence" },
  { id: "sync", label: "Sync Packet" },
];

interface Props {
  page: AppPage;
  onNavigate: (page: AppPage) => void;
  state: MissionState;
  sharedStatePath: string | null;
  sharedWatchEnabled: boolean;
  onGeneratePacket: () => void;
  onLaunchEmil: () => void;
  onExport: () => void;
  onImport: () => void;
  onToggleSharedWatch: (enabled: boolean) => void;
  children: ReactNode;
}

function RightRail({ agentState, state }: { agentState: AgentState; state: MissionState }) {
  const currentTask = state.tasks.find((task) => task.id === agentState.currentTaskId);
  const blockerCount = state.tasks.filter((task) => task.status === "blocked").length;
  const recoveringCount = state.tasks.filter((task) => task.status === "recovering").length;

  return (
    <aside className="w-80 border-l border-slate-800 bg-slate-950 p-4">
      <h2 className="text-xs uppercase tracking-widest text-slate-400">Current Activity</h2>
      <div className="mt-3 space-y-4">
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
          <p className="text-sm font-semibold text-slate-200">{currentTask?.title ?? "No active task"}</p>
          <p className="mt-2 text-xs text-slate-400">{agentState.latestWorkNote}</p>
          <p className="mt-2 text-xs text-slate-500">Updated {formatDateTime(agentState.updatedAt)}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
          <p className="text-xs uppercase tracking-wider text-slate-400">Active Blocker</p>
          <p className="mt-1 text-sm text-slate-200">{agentState.activeBlocker ?? "No active blocker"}</p>
          <p className="mt-2 text-xs text-slate-500">
            Blocked: {blockerCount} | Recovering: {recoveringCount}
          </p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
          <p className="text-xs uppercase tracking-wider text-slate-400">Recovery Decision</p>
          <p className="mt-1 text-sm text-slate-200">{agentState.latestRecoveryDecision}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
          <p className="text-xs uppercase tracking-wider text-slate-400">Next Action</p>
          <p className="mt-1 text-sm text-slate-100">{agentState.nextAction}</p>
        </div>
      </div>
    </aside>
  );
}

export function AppShell({
  page,
  onNavigate,
  state,
  sharedStatePath,
  sharedWatchEnabled,
  onGeneratePacket,
  onLaunchEmil,
  onExport,
  onImport,
  onToggleSharedWatch,
  children,
}: Props) {
  const currentGoal = state.mainGoals.find((goal) => goal.id === state.agentState.currentMainGoalId) ?? state.mainGoals[0];

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      <aside className="w-64 border-r border-slate-800 bg-slate-950 p-4">
        <div className="mb-6">
          <p className="text-xs uppercase tracking-widest text-slate-500">Emil Mission Control</p>
          <h1 className="mt-1 text-lg font-semibold text-slate-50">Operational Console</h1>
        </div>
        <nav className="space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`w-full rounded-md px-3 py-2 text-left text-sm transition ${
                page === item.id ? "bg-slate-800 text-slate-100" : "text-slate-300 hover:bg-slate-900"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-6 py-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-slate-400">Emil Status</p>
            <div className="mt-1 flex items-center gap-3">
              <StatusPill status={state.agentState.currentStatus} />
              <p className="text-sm text-slate-300">{currentGoal?.title ?? "No active goal"}</p>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Shared state path: {sharedStatePath ?? "Desktop runtime not detected"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={sharedWatchEnabled}
                onChange={(event) => onToggleSharedWatch(event.target.checked)}
              />
              Watch Shared Files
            </label>
            <button
              className="rounded-md border border-cyan-700 bg-cyan-800/70 px-3 py-1.5 text-sm hover:bg-cyan-700"
              onClick={onLaunchEmil}
              type="button"
            >
              Launch Emil
            </button>
            <button
              className="rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm hover:bg-slate-700"
              onClick={onGeneratePacket}
              type="button"
            >
              Generate Sync Packet
            </button>
            <button
              className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm hover:bg-slate-800"
              onClick={onExport}
              type="button"
            >
              Export JSON
            </button>
            <button
              className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm hover:bg-slate-800"
              onClick={onImport}
              type="button"
            >
              Import JSON
            </button>
          </div>
        </header>
        <section className="flex min-h-0 flex-1">
          <div className="min-w-0 flex-1 overflow-y-auto p-6">{children}</div>
          <RightRail agentState={state.agentState} state={state} />
        </section>
      </main>
    </div>
  );
}
