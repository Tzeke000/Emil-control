import { FormEvent, useMemo, useState } from "react";
import { formatDateTime } from "../../lib/format";
import { transitionOptions } from "../../lib/statusRules";
import { EntityStatus, MissionState, Task } from "../../types/models";
import { StatusPill } from "../../components/ui/StatusPill";

interface Props {
  state: MissionState;
  visibleTasks: Task[];
  selectedTaskId: string | null;
  search: string;
  statusFilter: EntityStatus | "all";
  priorityFilter: Task["priority"] | "all";
  sortBy: "priority" | "due" | "updated";
  onSelectTask: (id: string) => void;
  onSearch: (value: string) => void;
  onStatusFilter: (value: EntityStatus | "all") => void;
  onPriorityFilter: (value: Task["priority"] | "all") => void;
  onSortBy: (value: "priority" | "due" | "updated") => void;
  onCreateTask: (input: {
    mainGoalId: string;
    title: string;
    description: string;
    priority: Task["priority"];
    owner: string;
    expectedDurationMinutes: number;
    dueAt: string;
  }) => void;
  onEditTask: (taskId: string, patch: Partial<Task>) => void;
  onDeleteTask: (taskId: string) => void;
  onCreateSubtask: (taskId: string, title: string) => void;
  onCreateRecoveryStep: (taskId: string, title: string, description: string) => void;
  onUpdateTaskStatus: (taskId: string, status: EntityStatus, reason?: string) => void;
  onReorderPriority: (taskId: string, direction: "up" | "down") => void;
  onApproveTask: (taskId: string) => void;
  onPauseTask: (taskId: string) => void;
  onResumeTask: (taskId: string) => void;
  onMarkBlocked: (taskId: string, reason: string) => void;
  onMarkRecovering: (taskId: string, strategy: string) => void;
  onAttachEvidence: (taskId: string, evidence: string) => void;
  onAddNote: (taskId: string, note: string) => void;
}

export function TasksPage(props: Props) {
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [newTaskDueAt, setNewTaskDueAt] = useState(new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16));
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [recoveryStepTitle, setRecoveryStepTitle] = useState("");
  const [recoveryStepDesc, setRecoveryStepDesc] = useState("");
  const [evidenceInput, setEvidenceInput] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [recoveryStrategy, setRecoveryStrategy] = useState("");

  const selectedTask = useMemo(
    () => props.state.tasks.find((task) => task.id === props.selectedTaskId) ?? props.visibleTasks[0] ?? null,
    [props.selectedTaskId, props.state.tasks, props.visibleTasks],
  );

  const onSubmitTask = (event: FormEvent) => {
    event.preventDefault();
    if (!newTaskTitle.trim()) return;
    props.onCreateTask({
      mainGoalId: props.state.mainGoals[0].id,
      title: newTaskTitle.trim(),
      description: newTaskDesc.trim(),
      priority: "medium",
      owner: "Emil",
      expectedDurationMinutes: 45,
      dueAt: new Date(newTaskDueAt).toISOString(),
    });
    setNewTaskTitle("");
    setNewTaskDesc("");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(420px,1fr)_minmax(360px,420px)]">
      <section className="space-y-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h2 className="text-lg font-semibold">Goal / Task / Step Hierarchy</h2>
          <p className="mt-1 text-sm text-slate-400">
            Keep execution visible. Blocked tasks must transition to recovery, not remain idle.
          </p>
          <div className="mt-4 grid gap-2 md:grid-cols-2">
            <input
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              value={props.search}
              onChange={(event) => props.onSearch(event.target.value)}
              placeholder="Search tasks"
            />
            <select
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              value={props.statusFilter}
              onChange={(event) => props.onStatusFilter(event.target.value as EntityStatus | "all")}
            >
              <option value="all">All statuses</option>
              <option value="queued">Queued</option>
              <option value="in_progress">In Progress</option>
              <option value="verifying">Verifying</option>
              <option value="blocked">Blocked</option>
              <option value="recovering">Recovering</option>
              <option value="awaiting_approval">Awaiting Approval</option>
              <option value="completed">Completed</option>
              <option value="failed_terminal">Failed Terminal</option>
            </select>
            <select
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              value={props.priorityFilter}
              onChange={(event) => props.onPriorityFilter(event.target.value as Task["priority"] | "all")}
            >
              <option value="all">All priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              value={props.sortBy}
              onChange={(event) => props.onSortBy(event.target.value as "priority" | "due" | "updated")}
            >
              <option value="priority">Sort: Priority</option>
              <option value="due">Sort: Due Date</option>
              <option value="updated">Sort: Last Updated</option>
            </select>
          </div>
        </div>

        <form className="rounded-xl border border-slate-800 bg-slate-900 p-4" onSubmit={onSubmitTask}>
          <h3 className="text-sm uppercase tracking-wider text-slate-400">Create Task</h3>
          <div className="mt-3 grid gap-2">
            <input
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              placeholder="Task title"
              value={newTaskTitle}
              onChange={(event) => setNewTaskTitle(event.target.value)}
            />
            <textarea
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              placeholder="Task description"
              rows={2}
              value={newTaskDesc}
              onChange={(event) => setNewTaskDesc(event.target.value)}
            />
            <input
              type="datetime-local"
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              value={newTaskDueAt}
              onChange={(event) => setNewTaskDueAt(event.target.value)}
            />
            <button className="rounded-md border border-slate-700 bg-blue-700 px-3 py-2 text-sm font-medium hover:bg-blue-600">
              Create Task
            </button>
          </div>
        </form>

        <div className="space-y-3">
          {props.visibleTasks.map((task) => (
            <article
              key={task.id}
              className={`cursor-pointer rounded-xl border p-4 ${
                selectedTask?.id === task.id
                  ? "border-blue-600 bg-slate-900"
                  : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
              }`}
              onClick={() => props.onSelectTask(task.id)}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-100">{task.title}</p>
                  <p className="mt-1 text-xs text-slate-400">{task.description}</p>
                </div>
                <StatusPill status={task.status} />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span>Priority: {task.priority}</span>
                <span>Due: {formatDateTime(task.dueAt)}</span>
                <span>Owner: {task.owner}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <aside className="space-y-4">
        {selectedTask ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-lg font-semibold">{selectedTask.title}</h3>
              <StatusPill status={selectedTask.status} />
            </div>
            <p className="mt-2 text-sm text-slate-400">{selectedTask.description}</p>
            <p className="mt-2 text-xs text-slate-500">Updated: {formatDateTime(selectedTask.updatedAt)}</p>
            <p className="mt-1 text-xs text-slate-500">Next Action: {selectedTask.nextAction ?? "Unset"}</p>

            <div className="mt-4 space-y-2">
              <label className="text-xs uppercase tracking-wider text-slate-400">Status Transition</label>
              <div className="grid grid-cols-2 gap-2">
                {transitionOptions(selectedTask.status).map((option) => (
                  <button
                    key={option}
                    type="button"
                    className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-xs hover:bg-slate-700"
                    onClick={() => props.onUpdateTaskStatus(selectedTask.id, option)}
                  >
                    Move to {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                className="rounded-md border border-slate-700 px-2 py-1 text-xs hover:bg-slate-800"
                onClick={() => props.onReorderPriority(selectedTask.id, "up")}
              >
                Priority Up
              </button>
              <button
                type="button"
                className="rounded-md border border-slate-700 px-2 py-1 text-xs hover:bg-slate-800"
                onClick={() => props.onReorderPriority(selectedTask.id, "down")}
              >
                Priority Down
              </button>
              <button
                type="button"
                className="rounded-md border border-slate-700 px-2 py-1 text-xs hover:bg-slate-800"
                onClick={() => props.onPauseTask(selectedTask.id)}
              >
                Pause Task
              </button>
              <button
                type="button"
                className="rounded-md border border-slate-700 px-2 py-1 text-xs hover:bg-slate-800"
                onClick={() => props.onResumeTask(selectedTask.id)}
              >
                Resume Task
              </button>
              <button
                type="button"
                className="rounded-md border border-slate-700 px-2 py-1 text-xs hover:bg-slate-800"
                onClick={() => props.onApproveTask(selectedTask.id)}
              >
                Approve Task
              </button>
              <button
                type="button"
                className="rounded-md border border-red-800 px-2 py-1 text-xs text-red-300 hover:bg-red-900/30"
                onClick={() => props.onDeleteTask(selectedTask.id)}
              >
                Delete Task
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <input
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                placeholder="Subtask title"
                value={subtaskTitle}
                onChange={(event) => setSubtaskTitle(event.target.value)}
              />
              <button
                type="button"
                className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700"
                onClick={() => {
                  if (!subtaskTitle.trim()) return;
                  props.onCreateSubtask(selectedTask.id, subtaskTitle.trim());
                  setSubtaskTitle("");
                }}
              >
                Create Subtask
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <input
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                placeholder="Blocker reason"
                value={blockReason}
                onChange={(event) => setBlockReason(event.target.value)}
              />
              <button
                type="button"
                className="w-full rounded-md border border-amber-700 bg-amber-900/40 px-3 py-2 text-sm hover:bg-amber-900/60"
                onClick={() => props.onMarkBlocked(selectedTask.id, blockReason || "Operator marked blocked")}
              >
                Mark Blocked
              </button>
              <input
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                placeholder="Recovery strategy"
                value={recoveryStrategy}
                onChange={(event) => setRecoveryStrategy(event.target.value)}
              />
              <button
                type="button"
                className="w-full rounded-md border border-purple-700 bg-purple-900/40 px-3 py-2 text-sm hover:bg-purple-900/60"
                onClick={() =>
                  props.onMarkRecovering(selectedTask.id, recoveryStrategy || "Fallback route selected by operator")
                }
              >
                Mark Recovering
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <input
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                placeholder="Recovery step title"
                value={recoveryStepTitle}
                onChange={(event) => setRecoveryStepTitle(event.target.value)}
              />
              <textarea
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                rows={2}
                placeholder="Recovery step description"
                value={recoveryStepDesc}
                onChange={(event) => setRecoveryStepDesc(event.target.value)}
              />
              <button
                type="button"
                className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700"
                onClick={() => {
                  if (!recoveryStepTitle.trim()) return;
                  props.onCreateRecoveryStep(selectedTask.id, recoveryStepTitle.trim(), recoveryStepDesc.trim());
                  setRecoveryStepTitle("");
                  setRecoveryStepDesc("");
                }}
              >
                Create Recovery Step
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <textarea
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                rows={2}
                placeholder="Evidence"
                value={evidenceInput}
                onChange={(event) => setEvidenceInput(event.target.value)}
              />
              <button
                type="button"
                className="w-full rounded-md border border-emerald-700 bg-emerald-900/30 px-3 py-2 text-sm hover:bg-emerald-900/50"
                onClick={() => {
                  if (!evidenceInput.trim()) return;
                  props.onAttachEvidence(selectedTask.id, evidenceInput.trim());
                  setEvidenceInput("");
                }}
              >
                Attach Evidence
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <textarea
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                rows={2}
                placeholder="Operator note"
                value={noteInput}
                onChange={(event) => setNoteInput(event.target.value)}
              />
              <button
                type="button"
                className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700"
                onClick={() => {
                  if (!noteInput.trim()) return;
                  props.onAddNote(selectedTask.id, noteInput.trim());
                  setNoteInput("");
                }}
              >
                Add Operator Note
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <input
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                value={selectedTask.nextAction ?? ""}
                onChange={(event) => props.onEditTask(selectedTask.id, { nextAction: event.target.value })}
              />
              <button
                type="button"
                className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700"
                onClick={() => props.onEditTask(selectedTask.id, { title: `${selectedTask.title}` })}
              >
                Save Task Edits
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-400">
            No task selected.
          </div>
        )}
      </aside>
    </div>
  );
}
