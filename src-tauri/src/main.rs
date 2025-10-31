// Meddle - 日本語縦書きエディタ
// Tauri バックエンド エントリーポイント

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
