# Emil Mission Control

Emil Mission Control is a desktop execution-state system for Emil.
It is designed to enforce persistent mission execution, recovery behavior, and proof-based completion rather than narrative-only progress.

## Why This App Exists

This project directly addresses the failure mode where an agent reports issues but does not keep working toward resolution.
The UX and status model make these doctrines explicit:

- reporting is not completion
- attempted is not verified
- blocked should lead to recovery
- overdue should lead to replanning
- completed requires evidence

## Stack

- Tauri (desktop wrapper)
- React + TypeScript (frontend)
- Vite
- Zustand (state management)
- Tailwind CSS (dark operational UI)
- Repository abstraction with JSON persistence (localStorage-backed first pass, SQLite-ready boundary)

## Core Features

- Mission dashboard with active goal/task/step/status and operational counters
- Goal -> Task -> Step hierarchy with status transitions and recovery handling
- Operator view with latest note, blocker, recovery decision, and next action
- Blockers and recovery page with hypotheses, options, selected strategy, and retry context
- Audit / evidence timeline for state transitions and execution proof
- Sync packet generator with:
  - readable text output
  - JSON output
  - generate, copy, save, and mark injected actions
- Manual controls:
  - create/edit/delete task
  - create subtask
  - create recovery step
  - status changes
  - priority reorder
  - approve/pause/resume
  - mark blocked/recovering
  - attach evidence
  - add operator note
- Import/export mission state JSON

## Getting Started

### 1) Install dependencies

```bash
npm install
```

### 2) Run frontend in browser mode

```bash
npm run dev
```

### 3) Run desktop app (Tauri)

Rust is required. Install from [https://www.rust-lang.org/tools/install](https://www.rust-lang.org/tools/install).

```bash
npm run tauri dev
```

## Build Commands

Frontend build:

```bash
npm run build
```

Desktop build:

```bash
npm run tauri build
```

## Project Structure

```text
src/
  components/
    layout/
    ui/
  data/
  features/
    dashboard/
    tasks/
    recovery/
    logs/
    sync/
  lib/
  store/
  types/
src-tauri/
```

## Architecture Notes

- `src/types/models.ts`: domain contracts for goals, tasks, steps, recovery entities, logs, and agent state
- `src/lib/statusRules.ts`: centralized transition logic and labels
- `src/store/missionStore.ts`: mission store and operator actions
- `src/lib/repository.ts`: persistence and import/export boundary for future SQLite swap
- `src/lib/syncPacket.ts`: deterministic sync packet generation (text + JSON)
- `src/data/seedMissionState.ts`: realistic seeded data for immediate operational visibility

## Future OpenClaw / Emil Integration Points

- Replace local JSON repository with SQLite-backed repository + migrations
- Add inbound event stream from Emil (task events, step attempts, blocker events)
- Add outbound sync packet injection transport (CLI bridge or local IPC)
- Add identity/auth if multi-operator controls are introduced
- Add evidence attachment storage (local files + hash references)
