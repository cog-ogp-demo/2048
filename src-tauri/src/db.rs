use rusqlite::{params, Connection, types::Value as SqlValue};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::time::Instant;
use uuid::Uuid;

use crate::{ColumnInfo, QueryResult, SchemaInfo, TableInfo};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type")]
pub enum ConnectionConfig {
    #[serde(rename = "sqlite")]
    Sqlite { path: String, name: Option<String> },
}

#[derive(Debug, Clone, Serialize)]
pub struct ConnectionInfo {
    pub id: String,
    pub name: String,
    pub database_type: String,
    pub details: String,
}

struct ActiveConnection {
    info: ConnectionInfo,
    conn: Connection,
}

pub struct ConnectionManager {
    connections: HashMap<String, ActiveConnection>,
}

impl ConnectionManager {
    pub fn new() -> Self {
        Self {
            connections: HashMap::new(),
        }
    }

    pub fn connect(&mut self, config: ConnectionConfig) -> Result<String, String> {
        let id = Uuid::new_v4().to_string();

        match config {
            ConnectionConfig::Sqlite { path, name } => {
                let display_name = name.unwrap_or_else(|| {
                    std::path::Path::new(&path)
                        .file_name()
                        .map(|f| f.to_string_lossy().to_string())
                        .unwrap_or_else(|| "SQLite Database".to_string())
                });

                let conn = Connection::open(&path).map_err(|e| {
                    format!("Failed to connect to SQLite database at '{}': {}", path, e)
                })?;

                // Enable WAL mode for better concurrent access
                conn.execute_batch("PRAGMA journal_mode=WAL;")
                    .map_err(|e| format!("Failed to set WAL mode: {}", e))?;

                let info = ConnectionInfo {
                    id: id.clone(),
                    name: display_name,
                    database_type: "sqlite".to_string(),
                    details: path,
                };

                self.connections.insert(
                    id.clone(),
                    ActiveConnection { info, conn },
                );
            }
        }

        Ok(id)
    }

    pub fn disconnect(&mut self, connection_id: &str) -> Result<(), String> {
        self.connections
            .remove(connection_id)
            .ok_or_else(|| "Connection not found".to_string())?;
        Ok(())
    }

    pub fn list_connections(&self) -> Vec<ConnectionInfo> {
        self.connections.values().map(|c| c.info.clone()).collect()
    }

    pub fn execute_query(
        &self,
        connection_id: &str,
        sql: &str,
    ) -> Result<QueryResult, String> {
        let active = self
            .connections
            .get(connection_id)
            .ok_or_else(|| "Connection not found".to_string())?;

        let start = Instant::now();
        let trimmed = sql.trim();

        // Check if it's a SELECT-like query (returns rows)
        let is_query = {
            let upper = trimmed.to_uppercase();
            upper.starts_with("SELECT")
                || upper.starts_with("PRAGMA")
                || upper.starts_with("EXPLAIN")
                || upper.starts_with("WITH")
        };

        if is_query {
            let mut stmt = active
                .conn
                .prepare(trimmed)
                .map_err(|e| format!("SQL Error: {}", e))?;

            let columns: Vec<String> = stmt
                .column_names()
                .iter()
                .map(|c| c.to_string())
                .collect();

            let rows: Vec<Vec<serde_json::Value>> = stmt
                .query_map(params![], |row| {
                    let mut values = Vec::new();
                    for i in 0..columns.len() {
                        let val: SqlValue = row.get_unwrap(i);
                        let json_val = match val {
                            SqlValue::Null => serde_json::Value::Null,
                            SqlValue::Integer(n) => serde_json::json!(n),
                            SqlValue::Real(f) => serde_json::json!(f),
                            SqlValue::Text(s) => serde_json::json!(s),
                            SqlValue::Blob(b) => {
                                serde_json::json!(format!("[BLOB {} bytes]", b.len()))
                            }
                        };
                        values.push(json_val);
                    }
                    Ok(values)
                })
                .map_err(|e| format!("Query Error: {}", e))?
                .collect::<Result<Vec<_>, _>>()
                .map_err(|e| format!("Row Error: {}", e))?;

            let row_count = rows.len();
            let execution_time_ms = start.elapsed().as_millis() as u64;

            Ok(QueryResult {
                columns,
                rows,
                row_count,
                execution_time_ms,
            })
        } else {
            let affected = active
                .conn
                .execute(trimmed, params![])
                .map_err(|e| format!("SQL Error: {}", e))?;

            let execution_time_ms = start.elapsed().as_millis() as u64;

            Ok(QueryResult {
                columns: vec!["result".to_string()],
                rows: vec![vec![serde_json::json!(format!(
                    "{} row(s) affected",
                    affected
                ))]],
                row_count: affected,
                execution_time_ms,
            })
        }
    }

    pub fn get_schema(&self, connection_id: &str) -> Result<SchemaInfo, String> {
        let active = self
            .connections
            .get(connection_id)
            .ok_or_else(|| "Connection not found".to_string())?;

        let mut stmt = active
            .conn
            .prepare(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
            )
            .map_err(|e| format!("Schema Error: {}", e))?;

        let table_names: Vec<String> = stmt
            .query_map(params![], |row| row.get(0))
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        let mut tables = Vec::new();

        for table_name in table_names {
            let columns = self.get_table_columns(&active.conn, &table_name)?;
            let row_count = self.get_row_count(&active.conn, &table_name);

            tables.push(TableInfo {
                name: table_name,
                columns,
                row_count,
            });
        }

        Ok(SchemaInfo { tables })
    }

    fn get_table_columns(
        &self,
        conn: &Connection,
        table_name: &str,
    ) -> Result<Vec<ColumnInfo>, String> {
        let mut stmt = conn
            .prepare(&format!(
                "PRAGMA table_info(\"{}\")",
                table_name.replace('"', "\"\"")
            ))
            .map_err(|e| format!("Column info error: {}", e))?;

        let columns = stmt
            .query_map(params![], |row| {
                Ok(ColumnInfo {
                    name: row.get(1)?,
                    data_type: row.get::<_, String>(2).unwrap_or_else(|_| "TEXT".to_string()),
                    nullable: row.get::<_, bool>(3).map(|v| !v).unwrap_or(true),
                    primary_key: row.get::<_, bool>(5).unwrap_or(false),
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(columns)
    }

    fn get_row_count(&self, conn: &Connection, table_name: &str) -> Option<i64> {
        conn.query_row(
            &format!(
                "SELECT COUNT(*) FROM \"{}\"",
                table_name.replace('"', "\"\"")
            ),
            params![],
            |row| row.get(0),
        )
        .ok()
    }

    pub fn get_schema_context(&self, connection_id: &str) -> Result<String, String> {
        let schema = self.get_schema(connection_id)?;
        let mut context = String::from("Database Schema:\n\n");

        for table in &schema.tables {
            context.push_str(&format!("TABLE: {}", table.name));
            if let Some(count) = table.row_count {
                context.push_str(&format!(" ({} rows)", count));
            }
            context.push('\n');

            for col in &table.columns {
                context.push_str(&format!(
                    "  - {} {} {}{}",
                    col.name,
                    col.data_type,
                    if col.primary_key { "PRIMARY KEY " } else { "" },
                    if col.nullable { "NULLABLE" } else { "NOT NULL" },
                ));
                context.push('\n');
            }
            context.push('\n');
        }

        Ok(context)
    }
}
