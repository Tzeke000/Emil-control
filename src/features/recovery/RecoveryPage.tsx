import { formatDateTime } from "../../lib/format";
import { MissionState } from "../../types/models";
import { StatusPill } from "../../components/ui/StatusPill";

interface Props {
  state: MissionState;
}

export function RecoveryPage({ state }: Props) {
  const blockedOrRecovering = state.tasks.filter((task) => ["blocked", "recovering"].includes(task.status));

  return (
    <div className="space-y-4">
      <section>
        <h2 className="text-xl font-semibold">Blockers and Recovery</h2>
        <p className="mt-1 text-sm text-slate-400">
          This view enforces recovery behavior: blocked work must move to hypothesis-driven alternatives.
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h3 className="text-sm uppercase tracking-wider text-slate-400">Blocked / Recovering Tasks</h3>
          <div className="mt-3 space-y-3">
            {blockedOrRecovering.length === 0 ? (
              <p className="text-sm text-slate-500">No blocked tasks right now.</p>
            ) : (
              blockedOrRecovering.map((task) => (
                <div key={task.id} className="rounded-md border border-slate-800 bg-slate-950 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-200">{task.title}</p>
                    <StatusPill status={task.status} />
                  </div>
                  <p className="mt-2 text-xs text-slate-400">Blocker Type: {task.blockerType ?? "unknown"}</p>
                  <p className="mt-1 text-xs text-slate-400">Blocker Reason: {task.blockerReason ?? "N/A"}</p>
                  <p className="mt-1 text-xs text-slate-500">Next Action: {task.nextAction ?? "Unset"}</p>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h3 className="text-sm uppercase tracking-wider text-slate-400">Recovery Plans</h3>
          <div className="mt-3 space-y-3">
            {state.recoveryPlans.map((plan) => {
              const task = state.tasks.find((item) => item.id === plan.taskId);
              const options = state.recoveryOptions.filter((option) => option.recoveryPlanId === plan.id);
              const selected = options.find((option) => option.selected);
              return (
                <div key={plan.id} className="rounded-md border border-slate-800 bg-slate-950 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-200">{task?.title ?? "Unknown task"}</p>
                    <StatusPill status={plan.status} />
                  </div>
                  <p className="mt-2 text-xs text-slate-400">Why failed: {plan.triggerReason}</p>
                  <p className="mt-1 text-xs text-slate-400">Hypothesis: {plan.hypothesis}</p>
                  <p className="mt-1 text-xs text-slate-300">Selected Plan: {plan.selectedStrategy}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Retry Count: {plan.retryCount} | Approval Required: {plan.approvalRequired ? "Yes" : "No"}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">Recovery Options:</p>
                  <ul className="mt-1 space-y-1 text-xs text-slate-500">
                    {options.map((option) => (
                      <li key={option.id}>
                        - {option.title} ({option.likelihoodScore ?? "n/a"}){selected?.id === option.id ? " [selected]" : ""}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-slate-500">Updated: {formatDateTime(plan.updatedAt)}</p>
                </div>
              );
            })}
          </div>
        </article>
      </div>
    </div>
  );
}
