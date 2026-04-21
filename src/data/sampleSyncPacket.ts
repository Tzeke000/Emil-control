export const sampleSyncPacketText = `# Emil Sync Packet
Generated: 2026-04-21T13:20:00.000Z

## Main Goal
Reach first revenue from dentist outreach (120/1000)

## Current Phase
recovering

## Top Priorities
1. Restore outbound email capability [recovering]
2. Handle inbound replies and qualify [in_progress]
3. Send personalized outreach batch [queued]

## Current Task
Restore outbound email capability -> Run 5-account verification send and capture evidence.

## Active Blockers
- Restore outbound email capability: Primary SMTP credential revoked.

## Selected Recovery Plans
- task_1: Use secondary mailbox route with strict warm-up.

## Rules
- reporting is not completion
- blocked tasks require recovery planning
- completed tasks require evidence

## Next Actions
- Run 5-account verification send and capture evidence.
- Finalize next two follow-up replies with custom CTA.
- Queue outreach once outbound path verifies.`;

export const sampleSyncPacketJson = `{
  "generatedAt": "2026-04-21T13:20:00.000Z",
  "mainGoal": {
    "id": "goal_1",
    "title": "Reach first revenue from dentist outreach",
    "status": "in_progress",
    "currentValue": 120,
    "targetValue": 1000
  },
  "currentPhase": "recovering",
  "topPriorities": [
    {
      "id": "task_1",
      "title": "Restore outbound email capability",
      "status": "recovering",
      "nextAction": "Run 5-account verification send and capture evidence."
    },
    {
      "id": "task_3",
      "title": "Handle inbound replies and qualify",
      "status": "in_progress",
      "nextAction": "Finalize next two follow-up replies with custom CTA."
    },
    {
      "id": "task_2",
      "title": "Send personalized outreach batch",
      "status": "queued",
      "nextAction": "Queue once outbound path verifies."
    }
  ],
  "blockedTasks": [
    {
      "id": "task_1",
      "title": "Restore outbound email capability",
      "blockerType": "credential_issue",
      "blockerReason": "Primary SMTP credential revoked."
    }
  ],
  "selectedRecoveryPlans": [
    {
      "id": "recovery_1",
      "taskId": "task_1",
      "selectedStrategy": "Use secondary mailbox route with strict warm-up.",
      "status": "recovering"
    }
  ],
  "rules": [
    "reporting is not completion",
    "blocked tasks require recovery planning",
    "completed tasks require evidence"
  ],
  "nextActions": [
    "Run 5-account verification send and capture evidence.",
    "Finalize next two follow-up replies with custom CTA.",
    "Queue once outbound path verifies."
  ]
}`;
