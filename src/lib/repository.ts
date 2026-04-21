import { seedMissionState } from "../data/seedMissionState";
import { generateSyncPacket } from "./syncPacket";
import { MissionState } from "../types/models";
import { SharedStateBundle } from "../types/sharedState";
import { invoke } from "@tauri-apps/api/core";

export interface MissionRepository {
  load(): Promise<MissionState>;
  save(state: MissionState): Promise<void>;
  exportState(state: MissionState): Promise<void>;
  importState(): Promise<MissionState | null>;
  saveSyncPacket(content: string, extension: "txt" | "json"): Promise<void>;
  watchSharedState(onUpdate: (state: MissionState) => void): () => void;
  getSharedStatePath(): Promise<string | null>;
}

const STORAGE_KEY = "emil_mission_control_state";
const SHARED_SCHEMA_VERSION = "emil-shared-state/v1";

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isValidMissionState = (value: unknown): value is MissionState => {
  if (!isObject(value)) return false;
  const requiredArrays = [
    "mainGoals",
    "tasks",
    "steps",
    "recoveryPlans",
    "recoveryOptions",
    "workLogs",
    "syncPackets",
  ] as const;
  for (const key of requiredArrays) {
    if (!Array.isArray(value[key])) return false;
  }
  if (!isObject(value.agentState)) return false;
  return typeof value.agentState.id === "string";
};

const toSharedStateBundle = (state: MissionState): SharedStateBundle => {
  const latestPacket = state.syncPackets[0];
  const generated = latestPacket ?? (() => {
    const packet = generateSyncPacket(state);
    return {
      text: packet.text,
      json: packet.json,
    };
  })();

  return {
    schemaVersion: SHARED_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    activeMission: {
      mainGoals: state.mainGoals,
      tasks: state.tasks,
      steps: state.steps,
      recoveryPlans: state.recoveryPlans,
      recoveryOptions: state.recoveryOptions,
    },
    agentState: state.agentState,
    workLog: state.workLogs,
    syncPacketLatest: {
      json: generated.json,
      text: generated.text,
    },
  };
};

const missionStateFromSharedBundle = (value: unknown): MissionState | null => {
  if (!isObject(value)) return null;
  if (value.schemaVersion !== SHARED_SCHEMA_VERSION) return null;
  if (!isObject(value.activeMission) || !isObject(value.agentState) || !Array.isArray(value.workLog)) return null;

  const candidate: MissionState = {
    mainGoals: (value.activeMission.mainGoals as MissionState["mainGoals"]) ?? [],
    tasks: (value.activeMission.tasks as MissionState["tasks"]) ?? [],
    steps: (value.activeMission.steps as MissionState["steps"]) ?? [],
    recoveryPlans: (value.activeMission.recoveryPlans as MissionState["recoveryPlans"]) ?? [],
    recoveryOptions: (value.activeMission.recoveryOptions as MissionState["recoveryOptions"]) ?? [],
    workLogs: value.workLog as MissionState["workLogs"],
    agentState: value.agentState as unknown as MissionState["agentState"],
    syncPackets: [],
  };

  if (!isValidMissionState(candidate)) return null;
  return candidate;
};

const isTauriRuntime = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

const downloadText = (content: string, filename: string) => {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(href);
};

const readJsonFile = async (): Promise<unknown | null> =>
  new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const text = await file.text();
      resolve(JSON.parse(text) as unknown);
    };
    input.click();
  });

export class LocalJsonRepository implements MissionRepository {
  private lastExternalSignature = "";

  async load(): Promise<MissionState> {
    console.info("[startup] repository.load start");
    const savedRaw = localStorage.getItem(STORAGE_KEY);
    if (!savedRaw) {
      console.info("[startup] repository.load no persisted state; seeding defaults");
      await this.save(seedMissionState);
      return structuredClone(seedMissionState);
    }

    try {
      const parsed = JSON.parse(savedRaw) as unknown;
      if (!isValidMissionState(parsed)) {
        throw new Error("Persisted mission state has invalid shape");
      }
      console.info("[startup] repository.load success");
      this.lastExternalSignature = JSON.stringify(toSharedStateBundle(parsed));
      return parsed;
    } catch (error) {
      console.error("[startup] repository.load failed; resetting persisted state", error);
      localStorage.removeItem(STORAGE_KEY);
      await this.save(seedMissionState);
      return structuredClone(seedMissionState);
    }
  }

  async save(state: MissionState) {
    const serialized = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, serialized);
    this.lastExternalSignature = JSON.stringify(toSharedStateBundle(state));

    if (!isTauriRuntime()) return;
    try {
      const payload = JSON.stringify(toSharedStateBundle(state), null, 2);
      await invoke("write_shared_state_files", { payload });
    } catch (error) {
      console.error("[shared-state] disk write failed", error);
    }
  }

  async exportState(state: MissionState) {
    const bundle = toSharedStateBundle(state);
    downloadText(
      JSON.stringify(bundle, null, 2),
      `emil-shared-state-${new Date().toISOString().slice(0, 10)}.json`,
    );
  }

  async importState() {
    const imported = await readJsonFile();
    if (!imported) return null;
    const fromShared = missionStateFromSharedBundle(imported);
    if (fromShared) return fromShared;
    if (isValidMissionState(imported)) return imported;
    throw new Error("Imported file is not a valid Emil shared-state bundle.");
  }

  async saveSyncPacket(content: string, extension: "txt" | "json") {
    const filename = `emil-sync-packet-${new Date().toISOString().replace(/[:.]/g, "-")}.${extension}`;
    downloadText(content, filename);
  }

  watchSharedState(onUpdate: (state: MissionState) => void) {
    if (!isTauriRuntime()) return () => {};
    const interval = window.setInterval(async () => {
      try {
        const bundleRaw = await invoke<string | null>("read_shared_state_bundle");
        if (!bundleRaw) return;
        if (bundleRaw === this.lastExternalSignature) return;
        const parsed = JSON.parse(bundleRaw) as unknown;
        const next = missionStateFromSharedBundle(parsed);
        if (!next) return;
        this.lastExternalSignature = bundleRaw;
        console.info("[shared-state] external file update detected; refreshing app state");
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        onUpdate(next);
      } catch (error) {
        console.error("[shared-state] watcher read failed", error);
      }
    }, 3000);

    return () => window.clearInterval(interval);
  }

  async getSharedStatePath() {
    if (!isTauriRuntime()) return null;
    try {
      return await invoke<string>("get_shared_state_path");
    } catch (error) {
      console.error("[shared-state] unable to resolve shared path", error);
      return null;
    }
  }
}
