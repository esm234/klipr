use crate::commands::capture::{capture_fullscreen_instant_inner, open_capture_overlay_inner};
use crate::commands::recorder::{stop_recording_if_active, toggle_recording_inner};
use crate::commands::settings::SettingsState;
use crate::commands::windows::sync_quick_dock;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager};

pub const MENU_NEW_CAPTURE: &str = "tray_new_capture";
pub const MENU_FULLSCREEN: &str = "tray_fullscreen";
pub const MENU_TOGGLE_RECORD: &str = "tray_toggle_record";
pub const MENU_TOGGLE_DOCK: &str = "tray_toggle_dock";
pub const MENU_OPEN_MAIN: &str = "tray_open_main";
pub const MENU_QUIT: &str = "tray_quit";

pub fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

pub fn setup_tray(app: &AppHandle) -> Result<(), tauri::Error> {
    let new_capture = MenuItem::with_id(app, MENU_NEW_CAPTURE, "New Capture", true, None::<&str>)?;
    let fullscreen = MenuItem::with_id(
        app,
        MENU_FULLSCREEN,
        "Fullscreen Screenshot",
        true,
        None::<&str>,
    )?;
    let toggle_record = MenuItem::with_id(
        app,
        MENU_TOGGLE_RECORD,
        "Start / Stop Recording",
        true,
        None::<&str>,
    )?;
    let toggle_dock = MenuItem::with_id(
        app,
        MENU_TOGGLE_DOCK,
        "Show / Hide Quick Dock",
        true,
        None::<&str>,
    )?;
    let sep = PredefinedMenuItem::separator(app)?;
    let open_main = MenuItem::with_id(app, MENU_OPEN_MAIN, "Open Klipr", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, MENU_QUIT, "Quit Klipr", true, None::<&str>)?;

    let menu = Menu::with_items(
        app,
        &[
            &new_capture,
            &fullscreen,
            &toggle_record,
            &toggle_dock,
            &sep,
            &open_main,
            &quit,
        ],
    )?;

    let mut builder = TrayIconBuilder::with_id("klipr-tray")
        .menu(&menu)
        .tooltip("Klipr")
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            MENU_NEW_CAPTURE => {
                let handle = app.clone();
                std::thread::spawn(move || {
                    let _ = open_capture_overlay_inner(&handle, false, "screenshot");
                });
            }
            MENU_FULLSCREEN => {
                let handle = app.clone();
                std::thread::spawn(move || {
                    let _ = capture_fullscreen_instant_inner(&handle);
                });
            }
            MENU_TOGGLE_RECORD => {
                let handle = app.clone();
                std::thread::spawn(move || {
                    toggle_recording_inner(&handle);
                });
            }
            MENU_TOGGLE_DOCK => {
                if let Some(state) = app.try_state::<SettingsState>() {
                    if let Ok(mut guard) = state.config.lock() {
                        guard.app.show_quick_dock = !guard.app.show_quick_dock;
                        let enabled = guard.app.show_quick_dock;
                        let _ = guard.save_to(&state.config_path);
                        drop(guard);
                        sync_quick_dock(app, enabled);
                    }
                }
            }
            MENU_OPEN_MAIN => {
                show_main_window(app);
            }
            MENU_QUIT => {
                let handle = app.clone();
                std::thread::spawn(move || {
                    stop_recording_if_active(&handle);
                    handle.exit(0);
                });
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main_window(tray.app_handle());
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    builder.build(app)?;
    Ok(())
}
