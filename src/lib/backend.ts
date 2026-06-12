import type {
  ConnectionConfig,
  ConnectionInfo,
  QueryResult,
  SchemaInfo,
  AiConfig,
} from "./types";
import { mockBackend } from "./mock-backend";

function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

// Lazy-load Tauri APIs only when running in Tauri
async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

export const backend = {
  async connectDatabase(config: ConnectionConfig): Promise<string> {
    if (!isTauri()) return mockBackend.connectDatabase();
    return tauriInvoke<string>("connect_database", { config });
  },

  async disconnectDatabase(connectionId: string): Promise<void> {
    if (!isTauri()) return mockBackend.disconnectDatabase(connectionId);
    return tauriInvoke<void>("disconnect_database", { connectionId });
  },

  async listConnections(): Promise<ConnectionInfo[]> {
    if (!isTauri()) return mockBackend.listConnections();
    return tauriInvoke<ConnectionInfo[]>("list_connections");
  },

  async executeQuery(connectionId: string, sql: string): Promise<QueryResult> {
    if (!isTauri()) return mockBackend.executeQuery(connectionId, sql);
    return tauriInvoke<QueryResult>("execute_query", { connectionId, sql });
  },

  async getSchema(connectionId: string): Promise<SchemaInfo> {
    if (!isTauri()) return mockBackend.getSchema();
    return tauriInvoke<SchemaInfo>("get_schema", { connectionId });
  },

  async getTableData(
    connectionId: string,
    tableName: string,
    limit?: number,
    offset?: number,
  ): Promise<QueryResult> {
    if (!isTauri())
      return mockBackend.getTableData(connectionId, tableName);
    return tauriInvoke<QueryResult>("get_table_data", {
      connectionId,
      tableName,
      limit,
      offset,
    });
  },

  async aiGenerateSql(prompt: string, connectionId: string): Promise<string> {
    if (!isTauri()) return mockBackend.aiGenerateSql(prompt);
    return tauriInvoke<string>("ai_generate_sql", { prompt, connectionId });
  },

  async aiExplainQuery(sql: string): Promise<string> {
    if (!isTauri()) return mockBackend.aiExplainQuery(sql);
    return tauriInvoke<string>("ai_explain_query", { sql });
  },

  async configureAi(
    apiKey: string,
    apiUrl?: string,
    model?: string,
  ): Promise<void> {
    if (!isTauri()) return mockBackend.configureAi(apiKey, apiUrl, model);
    return tauriInvoke<void>("configure_ai", { apiKey, apiUrl, model });
  },

  async getAiConfig(): Promise<AiConfig> {
    if (!isTauri()) return mockBackend.getAiConfig();
    return tauriInvoke<AiConfig>("get_ai_config");
  },
};
