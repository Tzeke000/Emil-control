import { invoke } from "@tauri-apps/api/core";

export async function launchEmilQuickAction(): Promise<string> {
  try {
    const result = await invoke<string>("launch_emil");
    return result;
  } catch {
    return "Launch Emil hook is only available in desktop runtime right now.";
  }
}

export async function ensureFirstRunShortcutOption() {
  try {
    console.info("[startup] first-run shortcut prompt check");
    const key = "emil_shortcut_prompt_seen_v1";
    if (localStorage.getItem(key)) {
      console.info("[startup] first-run shortcut prompt already handled");
      return;
    }

    localStorage.setItem(key, "true");
    const shouldCreate = window.confirm(
      "Create a desktop shortcut for Emil Mission Control?\n\nYou can skip this and create it later.",
    );
    if (!shouldCreate) {
      console.info("[startup] first-run shortcut prompt declined");
      return;
    }

    const message = await invoke<string>("create_desktop_shortcut");
    window.alert(message);
    console.info("[startup] first-run shortcut created");
  } catch (error) {
    const details = error instanceof Error ? error.message : String(error);
    console.error("[startup] first-run shortcut prompt failed", error);
    // Optional startup action: surface but never block app render.
    window.alert(`Desktop shortcut creation failed: ${details}`);
  }
}
