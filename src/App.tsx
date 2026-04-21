import { useEffect, useMemo, useState } from "react";
import { AppPage, AppShell } from "./components/layout/AppShell";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { LogsPage } from "./features/logs/LogsPage";
import { RecoveryPage } from "./features/recovery/RecoveryPage";
import { SyncPage } from "./features/sync/SyncPage";
import { TasksPage } from "./features/tasks/TasksPage";
import { selectVisibleTasks, useMissionStore } from "./store/missionStore";

function App() {
  const [page, setPage] = useState<AppPage>("dashboard");
  const store = useMissionStore();
  const visibleTasks = useMemo(() => selectVisibleTasks(store), [store]);

  useEffect(() => {
    store.boot();
  }, [store]);

  if (store.loading || !store.state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-300">
        Loading Emil Mission Control...
      </div>
    );
  }

  const latestPacket = store.state.syncPackets[0] ?? null;

  return (
    <AppShell
      page={page}
      onNavigate={setPage}
      state={store.state}
      onGeneratePacket={() => store.generatePacket()}
      onExport={store.exportState}
      onImport={store.importState}
    >
      {page === "dashboard" && <DashboardPage state={store.state} />}
      {page === "tasks" && (
        <TasksPage
          state={store.state}
          visibleTasks={visibleTasks}
          selectedTaskId={store.selectedTaskId}
          search={store.search}
          statusFilter={store.statusFilter}
          priorityFilter={store.priorityFilter}
          sortBy={store.sortBy}
          onSelectTask={store.selectTask}
          onSearch={store.setSearch}
          onStatusFilter={store.setStatusFilter}
          onPriorityFilter={store.setPriorityFilter}
          onSortBy={store.setSortBy}
          onCreateTask={store.createTask}
          onEditTask={store.editTask}
          onDeleteTask={store.deleteTask}
          onCreateSubtask={store.createSubtask}
          onCreateRecoveryStep={store.createRecoveryStep}
          onUpdateTaskStatus={store.updateTaskStatus}
          onReorderPriority={store.reorderTaskPriority}
          onApproveTask={store.approveTask}
          onPauseTask={store.pauseTask}
          onResumeTask={store.resumeTask}
          onMarkBlocked={store.markBlocked}
          onMarkRecovering={store.markRecovering}
          onAttachEvidence={store.attachEvidence}
          onAddNote={store.addOperatorNote}
        />
      )}
      {page === "recovery" && <RecoveryPage state={store.state} />}
      {page === "logs" && <LogsPage state={store.state} />}
      {page === "sync" && (
        <SyncPage
          state={store.state}
          onGenerate={() => store.generatePacket()}
          onCopy={(content) => navigator.clipboard.writeText(content)}
          onSave={store.savePacketToDisk}
          onMarkInjected={store.markInjected}
        />
      )}
      <div className="sr-only">{latestPacket?.generatedAt}</div>
    </AppShell>
  );
}

export default App;
