use std::{
    fs,
    io::Write,
    path::PathBuf,
    process::Command,
};

use serde_json::{json, Value};

use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, WindowEvent,
};

#[tauri::command]
fn launch_emil() -> Result<String, String> {
    Ok("Launch Emil is wired. Connect your OpenClaw bridge command next.".to_string())
}

#[tauri::command]
fn create_desktop_shortcut() -> Result<String, String> {
    #[cfg(target_os = "windows")]
    {
        let exe_path = std::env::current_exe().map_err(|e| format!("Unable to locate app executable: {e}"))?;
        let user_profile =
            std::env::var("USERPROFILE").map_err(|e| format!("Unable to resolve USERPROFILE: {e}"))?;
        let desktop_path = format!("{user_profile}\\Desktop");
        let shortcut_path = format!("{desktop_path}\\Emil Mission Control.lnk");

        let exe = exe_path.display().to_string().replace('\'', "''");
        let shortcut = shortcut_path.replace('\'', "''");
        let working_dir = exe_path
            .parent()
            .map(|p| p.display().to_string())
            .unwrap_or_default()
            .replace('\'', "''");

        let script = format!(
            "$WshShell = New-Object -ComObject WScript.Shell; \
             $Shortcut = $WshShell.CreateShortcut('{shortcut}'); \
             $Shortcut.TargetPath = '{exe}'; \
             $Shortcut.WorkingDirectory = '{working_dir}'; \
             $Shortcut.IconLocation = '{exe},0'; \
             $Shortcut.Save();"
        );

        let status = Command::new("powershell")
            .args([
                "-NoProfile",
                "-ExecutionPolicy",
                "Bypass",
                "-Command",
                script.as_str(),
            ])
            .status()
            .map_err(|e| format!("Failed to run PowerShell shortcut creation: {e}"))?;

        if status.success() {
            Ok(format!("Desktop shortcut created at {shortcut_path}"))
        } else {
            Err("PowerShell shortcut creation exited with a non-zero status".to_string())
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        Err("Desktop shortcut creation is currently implemented for Windows only.".to_string())
    }
}

fn shared_state_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let documents_dir = app
        .path()
        .document_dir()
        .map_err(|e| format!("Unable to resolve Documents directory: {e}"))?;
    let dir = documents_dir
        .join("EmilMissionControl")
        .join("shared-state");
    fs::create_dir_all(&dir).map_err(|e| format!("Unable to create shared-state directory: {e}"))?;
    Ok(dir)
}

#[tauri::command]
fn get_shared_state_path(app: AppHandle) -> Result<String, String> {
    Ok(shared_state_dir(&app)?
        .to_string_lossy()
        .to_string())
}

#[tauri::command]
fn write_shared_state_files(app: AppHandle, payload: String) -> Result<(), String> {
    let dir = shared_state_dir(&app)?;
    let parsed: Value =
        serde_json::from_str(&payload).map_err(|e| format!("Invalid shared-state payload JSON: {e}"))?;

    let active_mission = parsed.get("activeMission").cloned().unwrap_or_else(|| json!({}));
    let agent_state = parsed.get("agentState").cloned().unwrap_or_else(|| json!({}));
    let worklog = parsed
        .get("workLog")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    let sync_latest = parsed
        .get("syncPacketLatest")
        .cloned()
        .unwrap_or_else(|| json!({ "json": "{}", "text": "" }));

    fs::write(
        dir.join("active_mission.json"),
        serde_json::to_string_pretty(&active_mission).map_err(|e| format!("Serialize active_mission failed: {e}"))?,
    )
    .map_err(|e| format!("Write active_mission.json failed: {e}"))?;

    fs::write(
        dir.join("agent_state.json"),
        serde_json::to_string_pretty(&agent_state).map_err(|e| format!("Serialize agent_state failed: {e}"))?,
    )
    .map_err(|e| format!("Write agent_state.json failed: {e}"))?;

    let mut log_file = fs::File::create(dir.join("worklog.jsonl"))
        .map_err(|e| format!("Create worklog.jsonl failed: {e}"))?;
    for entry in worklog {
        let line =
            serde_json::to_string(&entry).map_err(|e| format!("Serialize worklog entry failed: {e}"))?;
        writeln!(log_file, "{line}").map_err(|e| format!("Write worklog.jsonl failed: {e}"))?;
    }

    let sync_json = sync_latest
        .get("json")
        .and_then(Value::as_str)
        .unwrap_or("{}");
    let sync_text = sync_latest
        .get("text")
        .and_then(Value::as_str)
        .unwrap_or("");

    fs::write(dir.join("sync_packet_latest.json"), sync_json)
        .map_err(|e| format!("Write sync_packet_latest.json failed: {e}"))?;
    fs::write(dir.join("sync_packet_latest.txt"), sync_text)
        .map_err(|e| format!("Write sync_packet_latest.txt failed: {e}"))?;

    Ok(())
}

#[tauri::command]
fn read_shared_state_bundle(app: AppHandle) -> Result<Option<String>, String> {
    let dir = shared_state_dir(&app)?;
    let active_path = dir.join("active_mission.json");
    let agent_path = dir.join("agent_state.json");
    let worklog_path = dir.join("worklog.jsonl");
    let sync_json_path = dir.join("sync_packet_latest.json");
    let sync_text_path = dir.join("sync_packet_latest.txt");

    if !active_path.exists() || !agent_path.exists() || !worklog_path.exists() {
        return Ok(None);
    }

    let active_raw =
        fs::read_to_string(active_path).map_err(|e| format!("Read active_mission.json failed: {e}"))?;
    let agent_raw =
        fs::read_to_string(agent_path).map_err(|e| format!("Read agent_state.json failed: {e}"))?;
    let worklog_raw =
        fs::read_to_string(worklog_path).map_err(|e| format!("Read worklog.jsonl failed: {e}"))?;

    let active_mission: Value =
        serde_json::from_str(&active_raw).map_err(|e| format!("Parse active_mission.json failed: {e}"))?;
    let agent_state: Value =
        serde_json::from_str(&agent_raw).map_err(|e| format!("Parse agent_state.json failed: {e}"))?;

    let mut work_log = Vec::new();
    for line in worklog_raw.lines() {
        if line.trim().is_empty() {
            continue;
        }
        let parsed_line: Value =
            serde_json::from_str(line).map_err(|e| format!("Parse worklog.jsonl line failed: {e}"))?;
        work_log.push(parsed_line);
    }

    let sync_json = if sync_json_path.exists() {
        fs::read_to_string(sync_json_path).unwrap_or_else(|_| "{}".to_string())
    } else {
        "{}".to_string()
    };
    let sync_text = if sync_text_path.exists() {
        fs::read_to_string(sync_text_path).unwrap_or_default()
    } else {
        String::new()
    };

    let exported_at = fs::metadata(&active_path)
        .ok()
        .and_then(|meta| meta.modified().ok())
        .and_then(|ts| ts.duration_since(std::time::UNIX_EPOCH).ok())
        .map(|dur| dur.as_millis().to_string())
        .unwrap_or_else(|| "0".to_string());

    let bundle = json!({
        "schemaVersion": "emil-shared-state/v1",
        "exportedAt": exported_at,
        "activeMission": active_mission,
        "agentState": agent_state,
        "workLog": work_log,
        "syncPacketLatest": {
            "json": sync_json,
            "text": sync_text
        }
    });

    serde_json::to_string(&bundle)
        .map(Some)
        .map_err(|e| format!("Serialize shared-state bundle failed: {e}"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            launch_emil,
            create_desktop_shortcut,
            get_shared_state_path,
            write_shared_state_files,
            read_shared_state_bundle
        ])
        .setup(|app| {
            let show_item =
                MenuItem::with_id(app, "show", "Show Emil Mission Control", true, Option::<&str>::None)?;
            let quit_item =
                MenuItem::with_id(app, "quit", "Quit Emil Mission Control", true, Option::<&str>::None)?;
            let menu = Menu::with_items(app, &[&show_item, &quit_item])?;

            let default_icon = app
                .default_window_icon()
                .ok_or_else(|| "Missing default window icon for tray".to_string())?
                .clone();

            TrayIconBuilder::with_id("emil-mission-control-tray")
                .icon(default_icon)
                .tooltip("Emil Mission Control")
                .menu(&menu)
                .menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.unminimize();
                            let _ = window.set_focus();
                        }
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Some(window) = app.get_webview_window("main") {
                            let visible = window.is_visible().unwrap_or(false);
                            if visible {
                                let _ = window.hide();
                            } else {
                                let _ = window.show();
                                let _ = window.unminimize();
                                let _ = window.set_focus();
                            }
                        }
                    }
                })
                .build(app)?;

            install_close_to_tray_handler(app.handle());
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

fn install_close_to_tray_handler(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let app_handle = app.clone();
        window.on_window_event(move |event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                if let Some(main_window) = app_handle.get_webview_window("main") {
                    let _ = main_window.hide();
                }
            }
        });
    }
}
