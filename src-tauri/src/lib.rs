use std::sync::Mutex;

use tauri::{AppHandle, Manager, RunEvent, State};
use tauri_plugin_shell::process::CommandChild;
use tauri_plugin_shell::ShellExt;

const KEYRING_SERVICE: &str = "stocklens";
const KEYRING_TOKEN_ACCOUNT: &str = "upstox-token";
const SIDECAR_NAME: &str = "nse-server";
const DEFAULT_PORT: &str = "8765";

struct SidecarState(Mutex<Option<CommandChild>>);

fn load_token() -> Option<String> {
    keyring::Entry::new(KEYRING_SERVICE, KEYRING_TOKEN_ACCOUNT)
        .ok()
        .and_then(|entry| entry.get_password().ok())
}

fn save_token(token: &str) -> Result<(), String> {
    keyring::Entry::new(KEYRING_SERVICE, KEYRING_TOKEN_ACCOUNT)
        .map_err(|e| e.to_string())?
        .set_password(token)
        .map_err(|e| e.to_string())
}

fn dist_dir(app: &AppHandle) -> String {
    if let Ok(dir) = std::env::var("STOCKLENS_DIST") {
        return dir;
    }
    if cfg!(debug_assertions) {
        return std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../frontend/dist")
            .canonicalize()
            .map(|p| p.to_string_lossy().into_owned())
            .unwrap_or_default();
    }
    app.path()
        .resolve("../frontend/dist", tauri::path::BaseDirectory::Resource)
        .map(|p| p.to_string_lossy().into_owned())
        .unwrap_or_default()
}

fn spawn_sidecar(app: &AppHandle) -> Result<CommandChild, String> {
    let port = std::env::var("STOCKLENS_PORT").unwrap_or_else(|_| DEFAULT_PORT.to_string());
    let dist = dist_dir(app);
    let token = load_token().unwrap_or_default();

    let sidecar = app.shell().sidecar(SIDECAR_NAME).map_err(|e| e.to_string())?;
    let (mut rx, child) = sidecar
        .env("PORT", &port)
        .env("STOCKLENS_DIST", dist)
        .env("UPSTOX_ANALYTICS_TOKEN", token)
        .spawn()
        .map_err(|e| e.to_string())?;

    tauri::async_runtime::spawn(async move {
        use tauri_plugin_shell::process::CommandEvent;
        while let Some(event) = rx.recv().await {
            match event {
                CommandEvent::Stdout(line) => {
                    println!("[sidecar] {}", String::from_utf8_lossy(&line));
                }
                CommandEvent::Stderr(line) => {
                    eprintln!("[sidecar] {}", String::from_utf8_lossy(&line));
                }
                _ => {}
            }
        }
    });

    Ok(child)
}

fn restart_sidecar(app: &AppHandle, state: &SidecarState) -> Result<(), String> {
    let mut guard = state.0.lock().map_err(|_| "sidecar state poisoned".to_string())?;
    if let Some(child) = guard.take() {
        let _ = child.kill();
    }
    let child = spawn_sidecar(app)?;
    *guard = Some(child);
    Ok(())
}

fn kill_sidecar(state: &SidecarState) {
    if let Ok(mut guard) = state.0.lock() {
        if let Some(child) = guard.take() {
            let _ = child.kill();
        }
    }
}

#[tauri::command]
fn get_token() -> Option<String> {
    load_token()
}

#[tauri::command]
fn set_token(token: String, app: AppHandle, state: State<'_, SidecarState>) -> Result<(), String> {
    save_token(&token)?;
    restart_sidecar(&app, &state)
}

const WATCHLIST_FILENAME: &str = "watchlist.json";

fn watchlist_path(app: &AppHandle) -> Result<std::path::PathBuf, String> {
    app.path()
        .app_data_dir()
        .map_err(|e| e.to_string())
        .map(|p| p.join(WATCHLIST_FILENAME))
}

#[tauri::command]
fn get_watchlist(app: AppHandle) -> Vec<String> {
    let path = watchlist_path(&app).unwrap_or_default();
    std::fs::read_to_string(&path)
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

#[tauri::command]
fn set_watchlist(symbols: Vec<String>, app: AppHandle) -> Result<(), String> {
    let path = watchlist_path(&app)?;
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let json = serde_json::to_string(&symbols).map_err(|e| e.to_string())?;
    std::fs::write(&path, json).map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .manage(SidecarState(Mutex::new(None)))
        .invoke_handler(tauri::generate_handler![get_token, set_token, get_watchlist, set_watchlist])
        .setup(|app| {
            let handle = app.handle().clone();
            let state = app.state::<SidecarState>();
            match spawn_sidecar(&handle) {
                Ok(child) => {
                    if let Ok(mut guard) = state.0.lock() {
                        *guard = Some(child);
                    }
                }
                Err(e) => eprintln!("failed to start sidecar: {e}"),
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app_handle, event| {
            if let RunEvent::Exit = event {
                if let Some(state) = app_handle.try_state::<SidecarState>() {
                    kill_sidecar(&state);
                }
            }
        });
}
