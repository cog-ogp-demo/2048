mod db;
mod ai;

use db::{ConnectionConfig, ConnectionManager};
use ai::AiEngine;
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::State;

struct AppState {
    connections: Mutex<ConnectionManager>,
    ai: Mutex<AiEngine>,
}

#[derive(Debug, Serialize, Deserialize)]
struct QueryResult {
    columns: Vec<String>,
    rows: Vec<Vec<serde_json::Value>>,
    row_count: usize,
    execution_time_ms: u64,
}

#[derive(Debug, Serialize, Deserialize)]
struct SchemaInfo {
    tables: Vec<TableInfo>,
}

#[derive(Debug, Serialize, Deserialize)]
struct TableInfo {
    name: String,
    columns: Vec<ColumnInfo>,
    row_count: Option<i64>,
}

#[derive(Debug, Serialize, Deserialize)]
struct ColumnInfo {
    name: String,
    data_type: String,
    nullable: bool,
    primary_key: bool,
}



#[tauri::command]
fn connect_database(
    config: ConnectionConfig,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let mut mgr = state.connections.lock().map_err(|e| e.to_string())?;
    mgr.connect(config)
}

#[tauri::command]
fn disconnect_database(
    connection_id: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let mut mgr = state.connections.lock().map_err(|e| e.to_string())?;
    mgr.disconnect(&connection_id)
}

#[tauri::command]
fn list_connections(state: State<'_, AppState>) -> Result<Vec<db::ConnectionInfo>, String> {
    let mgr = state.connections.lock().map_err(|e| e.to_string())?;
    Ok(mgr.list_connections())
}

#[tauri::command]
fn execute_query(
    connection_id: String,
    sql: String,
    state: State<'_, AppState>,
) -> Result<QueryResult, String> {
    let mgr = state.connections.lock().map_err(|e| e.to_string())?;
    mgr.execute_query(&connection_id, &sql)
}

#[tauri::command]
fn get_schema(
    connection_id: String,
    state: State<'_, AppState>,
) -> Result<SchemaInfo, String> {
    let mgr = state.connections.lock().map_err(|e| e.to_string())?;
    mgr.get_schema(&connection_id)
}

#[tauri::command]
fn get_table_data(
    connection_id: String,
    table_name: String,
    limit: Option<u32>,
    offset: Option<u32>,
    state: State<'_, AppState>,
) -> Result<QueryResult, String> {
    let mgr = state.connections.lock().map_err(|e| e.to_string())?;
    let limit = limit.unwrap_or(100);
    let offset = offset.unwrap_or(0);
    let sql = format!(
        "SELECT * FROM \"{}\" LIMIT {} OFFSET {}",
        table_name.replace('"', "\"\""),
        limit,
        offset
    );
    mgr.execute_query(&connection_id, &sql)
}

#[tauri::command]
async fn ai_generate_sql(
    prompt: String,
    connection_id: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let schema_context = {
        let mgr = state.connections.lock().map_err(|e| e.to_string())?;
        mgr.get_schema_context(&connection_id)?
    };

    let (api_key, api_url, model) = {
        let ai = state.ai.lock().map_err(|e| e.to_string())?;
        let config = ai.get_config();
        (
            ai.get_api_key().ok_or("AI not configured. Please set your API key in Settings.")?,
            config.api_url.clone(),
            config.model.clone(),
        )
    };

    AiEngine::generate_sql_static(&api_key, &api_url, &model, &prompt, &schema_context).await
}

#[tauri::command]
async fn ai_explain_query(
    sql: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let (api_key, api_url, model) = {
        let ai = state.ai.lock().map_err(|e| e.to_string())?;
        let config = ai.get_config();
        (
            ai.get_api_key().ok_or("AI not configured. Please set your API key in Settings.")?,
            config.api_url.clone(),
            config.model.clone(),
        )
    };

    AiEngine::explain_query_static(&api_key, &api_url, &model, &sql).await
}

#[tauri::command]
fn configure_ai(
    api_key: String,
    api_url: Option<String>,
    model: Option<String>,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let mut ai = state.ai.lock().map_err(|e| e.to_string())?;
    ai.configure(api_key, api_url, model);
    Ok(())
}

#[tauri::command]
fn get_ai_config(state: State<'_, AppState>) -> Result<ai::AiConfig, String> {
    let ai = state.ai.lock().map_err(|e| e.to_string())?;
    Ok(ai.get_config())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .manage(AppState {
            connections: Mutex::new(ConnectionManager::new()),
            ai: Mutex::new(AiEngine::new()),
        })
        .invoke_handler(tauri::generate_handler![
            connect_database,
            disconnect_database,
            list_connections,
            execute_query,
            get_schema,
            get_table_data,
            ai_generate_sql,
            ai_explain_query,
            configure_ai,
            get_ai_config,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
