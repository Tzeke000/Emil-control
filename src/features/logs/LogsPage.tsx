import { MissionState } from "../../types/models";
import { formatDateTime } from "../../lib/format";

interface Props {
  state: MissionState;
}

export function LogsPage({ state }: Props) {
  return (
    <div className="space-y-4">
      <section>
        <h2 className="text-xl font-semibold">Audit / Evidence Log</h2>
        <p className="mt-1 text-sm text-slate-400">
          Timeline of execution evidence: creation, transitions, attempts, verification, approvals, and completions.
        </p>
      </section>
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <div className="space-y-3">
          {state.workLogs.map((log) => (
            <article key={log.id} className="rounded-md border border-slate-800 bg-slate-950 p-3">
              <p className="text-xs uppercase tracking-wider text-slate-500">{log.kind}</p>
              <p className="mt-1 text-sm text-slate-200">{log.message}</p>
              <p className="mt-2 text-xs text-slate-500">
                Goal: {log.relatedGoalId ?? "N/A"} | Task: {log.relatedTaskId ?? "N/A"} | Step: {log.relatedStepId ?? "N/A"}
              </p>
              <p className="mt-1 text-xs text-slate-600">Metadata: {log.metadataJson}</p>
              <p className="mt-1 text-xs text-slate-500">{formatDateTime(log.createdAt)}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
