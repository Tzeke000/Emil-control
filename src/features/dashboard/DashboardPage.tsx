import { formatDateTime } from "../../lib/format";
import { MetricCard } from "../../components/ui/MetricCard";
import { MissionState } from "../../types/models";
import { StatusPill } from "../../components/ui/StatusPill";

interface Props {
  state: MissionState;
}

export function DashboardPage({ state }: Props) {
  const goal = state.mainGoals.find((item) => item.id === state.agentState.currentMainGoalId) ?? state.mainGoals[0];
  const currentTask = state.tasks.find((task) => task.id === state.agentState.currentTaskId);
  const currentStep = state.steps.find((step) => step.id === state.agentState.currentStepId);
  const lastVerified = state.workLogs.find((log) => log.kind === "verification_result");
  const completedToday = state.tasks.filter(
    (task) =>
      task.status === "completed" && new Date(task.updatedAt).toDateString() === new Date().toDateString(),
  ).length;
  const overdue = state.tasks.filter(
    (task) => task.status !== "completed" && new Date(task.dueAt).getTime() < Date.now(),
  ).length;

  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-xl font-semibold">Mission Dashboard</h2>
        <p className="mt-1 text-sm text-slate-400">
          Reporting is not completion. Progress is only real when it is verified and evidenced.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <MetricCard label="Active Main Goal" value={goal?.title ?? "N/A"} />
        <MetricCard label="Current Phase" value={state.agentState.currentStatus} />
        <MetricCard label="Current Task" value={currentTask?.title ?? "N/A"} />
        <MetricCard label="Current Step" value={currentStep?.title ?? "N/A"} />
        <MetricCard label="Active Blockers" value={state.tasks.filter((t) => t.status === "blocked").length} />
        <MetricCard label="Recovering Tasks" value={state.tasks.filter((t) => t.status === "recovering").length} />
        <MetricCard label="Overdue Tasks" value={overdue} />
        <MetricCard label="Completed Today" value={completedToday} />
        <MetricCard label="Last Verified Action" value={lastVerified?.message ?? "No verification yet"} />
        <MetricCard label="Next Planned Action" value={state.agentState.nextAction} />
        <MetricCard
          label="Leads / Outreach / Replies"
          value="42 / 18 / 3"
          helper="Demo metric stream"
        />
        <MetricCard label="Deals / Revenue" value="1 / $120" helper="Progress to first meaningful traction" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h3 className="text-sm uppercase tracking-wider text-slate-400">Operator View</h3>
          <div className="mt-3 space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Status</span>
              <StatusPill status={state.agentState.currentStatus} />
            </div>
            <p>
              <span className="text-slate-400">Main Goal:</span> {goal?.title ?? "N/A"}
            </p>
            <p>
              <span className="text-slate-400">Current Task:</span> {currentTask?.title ?? "N/A"}
            </p>
            <p>
              <span className="text-slate-400">Current Step:</span> {currentStep?.title ?? "N/A"}
            </p>
            <p>
              <span className="text-slate-400">Latest Work Note:</span> {state.agentState.latestWorkNote}
            </p>
            <p>
              <span className="text-slate-400">Latest Blocker:</span> {state.agentState.activeBlocker ?? "None"}
            </p>
            <p>
              <span className="text-slate-400">Latest Recovery Decision:</span>{" "}
              {state.agentState.latestRecoveryDecision}
            </p>
            <p>
              <span className="text-slate-400">Next Action:</span> {state.agentState.nextAction}
            </p>
          </div>
        </article>

        <article className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h3 className="text-sm uppercase tracking-wider text-slate-400">Mission Doctrine</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
            <li>- Reporting is not completion.</li>
            <li>- Attempted is not verified.</li>
            <li>- Blocked must transition into recovery planning.</li>
            <li>- Overdue must trigger replanning.</li>
            <li>- Completed requires evidence.</li>
          </ul>
          <p className="mt-4 text-xs text-slate-500">Last state update: {formatDateTime(state.agentState.updatedAt)}</p>
        </article>
      </section>
    </div>
  );
}
