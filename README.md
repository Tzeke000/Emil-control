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
- Desktop polish:
  - custom moon-themed app icon across window/exe/installer assets
  - system tray support (close button hides to tray, tray icon restores app)
  - first-run desktop shortcut prompt on Windows
  - top-bar `Launch Emil` quick action hook
- Shared-state integration:
  - writes mission files to disk for Emil/OpenClaw interoperability
  - optional external file watcher that auto-refreshes app state
  - import/export uses shared bundle schema (`emil-shared-state/v1`)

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

## Shared-State Files (Disk Persistence)

Emil Mission Control persists shared state files to:

- `%USERPROFILE%\Documents\EmilMissionControl\shared-state\`

Files written automatically on each meaningful state update:

- `active_mission.json`
- `agent_state.json`
- `worklog.jsonl`
- `sync_packet_latest.json`
- `sync_packet_latest.txt`

In-app you can:

- see this path in the top bar (`Shared state path`)
- enable/disable automatic external refresh using `Watch Shared Files`

Full schema contract is documented in:

- `docs/shared-state-schema.md`

## Windows Build Output Paths

After `npm run tauri build`, Windows artifacts are output under:

- NSIS installer (`.exe`): `src-tauri/target/release/bundle/nsis/`
- MSI installer (`.msi`): `src-tauri/target/release/bundle/msi/`
- Installed app binary (after user installs):
  - usually under `%LOCALAPPDATA%\\Programs\\Emil Mission Control\\`
  - the main executable is `Emil Mission Control.exe`

## Installer + Shortcut Notes

- The NSIS installer is configured with `installMode: both` so users can choose current-user vs machine-wide install.
- Start menu grouping is set to `Emil Mission Control`.
- On first app launch, Emil Mission Control asks whether to create a Desktop shortcut (Windows).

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
- Replace the placeholder `Launch Emil` quick action command with your direct OpenClaw bridge launch command
- Add outbound sync packet injection transport (CLI bridge or local IPC)
- Add identity/auth if multi-operator controls are introduced
- Add evidence attachment storage (local files + hash references)
