export interface ConnectionConfig {
  type: "sqlite";
  path: string;
  name?: string;
}

export interface ConnectionInfo {
  id: string;
  name: string;
  database_type: string;
  details: string;
}

export interface QueryResult {
  columns: string[];
  rows: (string | number | boolean | null)[][];
  row_count: number;
  execution_time_ms: number;
}

export interface SchemaInfo {
  tables: TableInfo[];
}

export interface TableInfo {
  name: string;
  columns: ColumnInfo[];
  row_count: number | null;
}

export interface ColumnInfo {
  name: string;
  data_type: string;
  nullable: boolean;
  primary_key: boolean;
}

export interface HistoryEntry {
  id: string;
  sql: string;
  connectionId: string;
  timestamp: Date;
  executionTimeMs: number;
  rowCount: number;
  error?: string;
}

export interface AiConfig {
  api_key: string | null;
  api_url: string;
  model: string;
  configured: boolean;
}

export interface Tab {
  id: string;
  title: string;
  type: "query" | "table" | "ai";
  connectionId?: string;
  tableName?: string;
  sql?: string;
}
