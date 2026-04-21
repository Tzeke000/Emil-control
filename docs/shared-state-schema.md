# Emil Shared-State Schema (`v1`)

Emil Mission Control writes machine-readable shared state files for Emil/OpenClaw integration.

## Shared Directory

- **Windows path:** `%USERPROFILE%\Documents\EmilMissionControl\shared-state\`
- This path is resolved by Tauri and shown in-app in the top bar (`Shared state path`).

## Files Written on Meaningful State Changes

Every meaningful mission state update triggers a write of:

- `active_mission.json`
- `agent_state.json`
- `worklog.jsonl`
- `sync_packet_latest.json`
- `sync_packet_latest.txt`

## File Contracts

### `active_mission.json`

```json
{
  "mainGoals": [],
  "tasks": [],
  "steps": [],
  "recoveryPlans": [],
  "recoveryOptions": []
}
```

### `agent_state.json`

```json
{
  "id": "agent_state_1",
  "currentMainGoalId": "goal_1",
  "currentTaskId": "task_1",
  "currentStepId": "step_2",
  "currentStatus": "recovering",
  "activeBlocker": "Primary SMTP credential revoked",
  "latestWorkNote": "string",
  "latestSyncPacket": "string",
  "latestRecoveryDecision": "string",
  "nextAction": "string",
  "updatedAt": "ISO-8601"
}
```

### `worklog.jsonl`

JSON Lines format: one `WorkLogEntry` object per line.

```json
{"id":"log_1","kind":"status_transition","message":"...","createdAt":"ISO-8601"}
{"id":"log_2","kind":"recovery_plan_created","message":"...","createdAt":"ISO-8601"}
```

### `sync_packet_latest.json`

Contains latest sync packet as structured JSON text.

```json
{
  "generatedAt": "ISO-8601",
  "mainGoal": {},
  "currentPhase": "recovering",
  "topPriorities": [],
  "activeTasks": [],
  "blockedTasks": [],
  "selectedRecoveryPlans": [],
  "todaysFocus": [],
  "rules": [],
  "nextActions": []
}
```

### `sync_packet_latest.txt`

Human-readable sync packet text (same packet as JSON file).

## Import/Export Schema

Import/export uses a shared bundle schema:

```json
{
  "schemaVersion": "emil-shared-state/v1",
  "exportedAt": "ISO-8601",
  "activeMission": {
    "mainGoals": [],
    "tasks": [],
    "steps": [],
    "recoveryPlans": [],
    "recoveryOptions": []
  },
  "agentState": {},
  "workLog": [],
  "syncPacketLatest": {
    "json": "{}",
    "text": ""
  }
}
```

Notes:

- `schemaVersion` is required and currently fixed to `emil-shared-state/v1`.
- Import accepts this shared bundle schema and legacy internal mission-state JSON for compatibility.
