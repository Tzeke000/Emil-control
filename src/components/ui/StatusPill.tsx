import { EntityStatus } from "../../types/models";
import { statusLabel } from "../../lib/statusRules";

const tone: Record<EntityStatus, string> = {
  queued: "bg-slate-800 text-slate-200 border-slate-700",
  in_progress: "bg-blue-900/40 text-blue-200 border-blue-700/60",
  verifying: "bg-amber-900/40 text-amber-200 border-amber-700/60",
  blocked: "bg-red-900/40 text-red-200 border-red-700/60",
  recovering: "bg-purple-900/40 text-purple-200 border-purple-700/60",
  awaiting_approval: "bg-orange-900/40 text-orange-200 border-orange-700/60",
  completed: "bg-emerald-900/40 text-emerald-200 border-emerald-700/60",
  failed_terminal: "bg-rose-900/40 text-rose-200 border-rose-700/60",
};

interface Props {
  status: EntityStatus;
}

export function StatusPill({ status }: Props) {
  return (
    <span className={`inline-flex rounded-md border px-2 py-1 text-xs font-semibold tracking-wide ${tone[status]}`}>
      {statusLabel[status]}
    </span>
  );
}
