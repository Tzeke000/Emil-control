import { seedMissionState } from "../data/seedMissionState";
import { MissionState } from "../types/models";

export interface MissionRepository {
  load(): Promise<MissionState>;
  save(state: MissionState): Promise<void>;
  exportState(state: MissionState): Promise<void>;
  importState(): Promise<MissionState | null>;
  saveSyncPacket(content: string, extension: "txt" | "json"): Promise<void>;
}

const STORAGE_KEY = "emil_mission_control_state";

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

const readJsonFile = async (): Promise<MissionState | null> =>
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
      resolve(JSON.parse(text) as MissionState);
    };
    input.click();
  });

export class LocalJsonRepository implements MissionRepository {
  async load(): Promise<MissionState> {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      await this.save(seedMissionState);
      return seedMissionState;
    }
    return JSON.parse(saved) as MissionState;
  }

  async save(state: MissionState) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  async exportState(state: MissionState) {
    downloadText(
      JSON.stringify(state, null, 2),
      `emil-mission-state-${new Date().toISOString().slice(0, 10)}.json`,
    );
  }

  async importState() {
    return readJsonFile();
  }

  async saveSyncPacket(content: string, extension: "txt" | "json") {
    const filename = `emil-sync-packet-${new Date().toISOString().replace(/[:.]/g, "-")}.${extension}`;
    downloadText(content, filename);
  }
}
