import { useEffect, useMemo, useState } from "react";
import { AppPage, AppShell } from "./components/layout/AppShell";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { LogsPage } from "./features/logs/LogsPage";
import { RecoveryPage } from "./features/recovery/RecoveryPage";
import { SyncPage } from "./features/sync/SyncPage";
import { TasksPage } from "./features/tasks/TasksPage";
import { ensureFirstRunShortcutOption, launchEmilQuickAction } from "./lib/desktopActions";
import { selectVisibleTasks, useMissionStore } from "./store/missionStore";

function App() {
  const [page, setPage] = useState<AppPage>("dashboard");
  const store = useMissionStore();
  const visibleTasks = useMemo(() => selectVisibleTasks(store), [store]);

  useEffect(() => {
    console.info("[startup] app mount");
    void store.boot();
    // Boot should run once; depending on entire store object causes repeated hydration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      store.stopSharedWatcher();
    },
    [store],
  );

  useEffect(() => {
    void ensureFirstRunShortcutOption();
  }, []);

  useEffect(() => {
    if (!store.loading && store.state) {
      console.info("[startup] first route render", { page });
    }
  }, [store.loading, store.state, page]);

  if (store.startupError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-slate-100">
        <div className="w-full max-w-2xl rounded-xl border border-red-900/60 bg-slate-900 p-6">
          <h1 className="text-xl font-semibold text-red-300">Startup Error</h1>
          <p className="mt-2 text-sm text-slate-300">
            Emil Mission Control could not hydrate mission state.
          </p>
          <pre className="mt-4 overflow-auto rounded-md border border-slate-800 bg-slate-950 p-3 text-xs text-red-200">
            {store.startupError}
          </pre>
        </div>
      </div>
    );
  }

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
      sharedStatePath={store.sharedStatePath}
      sharedWatchEnabled={store.sharedWatchEnabled}
      onGeneratePacket={() => store.generatePacket()}
      onLaunchEmil={async () => {
        const message = await launchEmilQuickAction();
        window.alert(message);
      }}
      onExport={store.exportState}
      onImport={store.importState}
      onToggleSharedWatch={store.setSharedWatchEnabled}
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
