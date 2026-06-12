import { invoke } from "@tauri-apps/api/core";
import type {
  ConnectionConfig,
  ConnectionInfo,
  QueryResult,
  SchemaInfo,
  AiConfig,
} from "./types";

export async function connectDatabase(
  config: ConnectionConfig,
): Promise<string> {
  return invoke<string>("connect_database", { config });
}

export async function disconnectDatabase(connectionId: string): Promise<void> {
  return invoke<void>("disconnect_database", { connectionId });
}

export async function listConnections(): Promise<ConnectionInfo[]> {
  return invoke<ConnectionInfo[]>("list_connections");
}

export async function executeQuery(
  connectionId: string,
  sql: string,
): Promise<QueryResult> {
  return invoke<QueryResult>("execute_query", { connectionId, sql });
}

export async function getSchema(connectionId: string): Promise<SchemaInfo> {
  return invoke<SchemaInfo>("get_schema", { connectionId });
}

export async function getTableData(
  connectionId: string,
  tableName: string,
  limit?: number,
  offset?: number,
): Promise<QueryResult> {
  return invoke<QueryResult>("get_table_data", {
    connectionId,
    tableName,
    limit,
    offset,
  });
}

export async function aiGenerateSql(
  prompt: string,
  connectionId: string,
): Promise<string> {
  return invoke<string>("ai_generate_sql", { prompt, connectionId });
}

export async function aiExplainQuery(sql: string): Promise<string> {
  return invoke<string>("ai_explain_query", { sql });
}

export async function configureAi(
  apiKey: string,
  apiUrl?: string,
  model?: string,
): Promise<void> {
  return invoke<void>("configure_ai", { apiKey, apiUrl, model });
}

export async function getAiConfig(): Promise<AiConfig> {
  return invoke<AiConfig>("get_ai_config");
}

// Check if running inside Tauri
export function isTauri(): boolean {
  return "__TAURI_INTERNALS__" in window;
}
