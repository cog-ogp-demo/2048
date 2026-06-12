import { useState } from "react";
import {
  Database,
  Table2,
  Plus,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Settings,
  History,
  PanelLeftClose,
  PanelLeft,
  Unplug,
  Key,
  Hash,
  Type,
  Calendar,
  ToggleLeft,
  Binary,
  Search,
} from "lucide-react";
import type { ConnectionInfo, SchemaInfo, HistoryEntry } from "@/lib/types";

interface SidebarProps {
  connections: ConnectionInfo[];
  activeConnectionId: string | null;
  schemas: Record<string, SchemaInfo>;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectConnection: (id: string) => void;
  onDisconnect: (id: string) => void;
  onOpenTable: (name: string) => void;
  onNewQuery: () => void;
  onNewConnection: () => void;
  onOpenAi: () => void;
  onOpenSettings: () => void;
  history: HistoryEntry[];
  onHistorySelect: (sql: string) => void;
}

function getColumnIcon(dataType: string) {
  const t = dataType.toUpperCase();
  if (t.includes("INT") || t.includes("REAL") || t.includes("FLOAT") || t.includes("NUMERIC"))
    return Hash;
  if (t.includes("TEXT") || t.includes("VARCHAR") || t.includes("CHAR"))
    return Type;
  if (t.includes("DATE") || t.includes("TIME")) return Calendar;
  if (t.includes("BOOL")) return ToggleLeft;
  if (t.includes("BLOB")) return Binary;
  return Type;
}

export function Sidebar({
  connections,
  activeConnectionId,
  schemas,
  collapsed,
  onToggleCollapse,
  onSelectConnection,
  onDisconnect,
  onOpenTable,
  onNewQuery,
  onNewConnection,
  onOpenAi,
  onOpenSettings,
  history,
  onHistorySelect,
}: SidebarProps) {
  const [expandedTables, setExpandedTables] = useState<Set<string>>(new Set());
  const [expandedConnections, setExpandedConnections] = useState<Set<string>>(
    new Set(),
  );
  const [activeSection, setActiveSection] = useState<
    "explorer" | "history"
  >("explorer");
  const [searchFilter, setSearchFilter] = useState("");

  const toggleTable = (name: string) => {
    setExpandedTables((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const toggleConnection = (id: string) => {
    setExpandedConnections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (collapsed) {
    return (
      <div className="w-12 border-r border-border bg-surface-1/50 flex flex-col items-center py-3 gap-3">
        <button
          onClick={onToggleCollapse}
          className="p-2 text-gray-500 hover:text-gray-300 transition-colors"
        >
          <PanelLeft size={16} />
        </button>
        <div className="w-6 h-px bg-border" />
        <button
          onClick={onNewConnection}
          className="p-2 text-gray-500 hover:text-accent transition-colors"
          title="New Connection"
        >
          <Plus size={16} />
        </button>
        <button
          onClick={onOpenAi}
          className="p-2 text-gray-500 hover:text-purple-400 transition-colors"
          title="AI Assistant"
        >
          <Sparkles size={16} />
        </button>
        <div className="flex-1" />
        <button
          onClick={onOpenSettings}
          className="p-2 text-gray-500 hover:text-gray-300 transition-colors"
          title="Settings"
        >
          <Settings size={16} />
        </button>
      </div>
    );
  }

  const activeSchema = activeConnectionId
    ? schemas[activeConnectionId]
    : null;

  const filteredTables = activeSchema?.tables.filter((t) =>
    t.name.toLowerCase().includes(searchFilter.toLowerCase()),
  );

  return (
    <div className="w-64 border-r border-border bg-surface-1/50 flex flex-col select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
        <span className="text-sm font-semibold text-gray-300 tracking-wide">
          QueryPal
        </span>
        <button
          onClick={onToggleCollapse}
          className="p-1 text-gray-500 hover:text-gray-300 transition-colors rounded"
        >
          <PanelLeftClose size={14} />
        </button>
      </div>

      {/* Section Tabs */}
      <div className="flex border-b border-border">
        <button
          className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${
            activeSection === "explorer"
              ? "text-gray-200 border-b-2 border-accent"
              : "text-gray-500 hover:text-gray-400"
          }`}
          onClick={() => setActiveSection("explorer")}
        >
          Explorer
        </button>
        <button
          className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${
            activeSection === "history"
              ? "text-gray-200 border-b-2 border-accent"
              : "text-gray-500 hover:text-gray-400"
          }`}
          onClick={() => setActiveSection("history")}
        >
          History
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeSection === "explorer" && (
          <div className="py-2">
            {/* Actions */}
            <div className="px-3 mb-2 flex gap-1">
              <button
                onClick={onNewConnection}
                className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs
                  bg-accent/10 text-accent hover:bg-accent/20 rounded-md transition-colors"
              >
                <Plus size={12} />
                Connect
              </button>
              <button
                onClick={() => onNewQuery()}
                className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs
                  bg-white/5 text-gray-400 hover:bg-white/10 hover:text-gray-300 rounded-md transition-colors"
              >
                <Plus size={12} />
                Query
              </button>
            </div>

            {connections.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <Database size={24} className="mx-auto mb-2 text-gray-600" />
                <p className="text-xs text-gray-600">No connections</p>
                <p className="text-xs text-gray-700 mt-1">
                  Click Connect to get started
                </p>
              </div>
            ) : (
              <>
                {/* Connection List */}
                {connections.map((conn) => (
                  <div key={conn.id}>
                    <div
                      className={`sidebar-item mx-2 ${
                        activeConnectionId === conn.id
                          ? "sidebar-item-active"
                          : ""
                      }`}
                      onClick={() => {
                        onSelectConnection(conn.id);
                        toggleConnection(conn.id);
                      }}
                    >
                      {expandedConnections.has(conn.id) ? (
                        <ChevronDown size={12} className="shrink-0" />
                      ) : (
                        <ChevronRight size={12} className="shrink-0" />
                      )}
                      <Database size={14} className="shrink-0 text-green-400" />
                      <span className="truncate text-xs">{conn.name}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDisconnect(conn.id);
                        }}
                        className="ml-auto p-0.5 text-gray-600 hover:text-red-400 opacity-0 group-hover:opacity-100"
                        title="Disconnect"
                      >
                        <Unplug size={12} />
                      </button>
                    </div>

                    {/* Tables under this connection */}
                    {expandedConnections.has(conn.id) &&
                      schemas[conn.id] && (
                        <div className="ml-4">
                          {/* Search */}
                          {schemas[conn.id].tables.length > 5 && (
                            <div className="mx-2 my-1 relative">
                              <Search
                                size={12}
                                className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-600"
                              />
                              <input
                                type="text"
                                placeholder="Filter tables..."
                                className="w-full pl-6 pr-2 py-1 text-xs bg-surface-0/50 border border-border
                                  rounded text-gray-300 placeholder-gray-600 focus:outline-none focus:border-accent/30"
                                value={searchFilter}
                                onChange={(e) =>
                                  setSearchFilter(e.target.value)
                                }
                              />
                            </div>
                          )}

                          {(activeConnectionId === conn.id
                            ? filteredTables
                            : schemas[conn.id]?.tables
                          )?.map((table) => (
                            <div key={table.name}>
                              <div
                                className="sidebar-item mx-2 group"
                                onClick={() => toggleTable(table.name)}
                                onDoubleClick={() =>
                                  onOpenTable(table.name)
                                }
                              >
                                {expandedTables.has(table.name) ? (
                                  <ChevronDown
                                    size={10}
                                    className="shrink-0"
                                  />
                                ) : (
                                  <ChevronRight
                                    size={10}
                                    className="shrink-0"
                                  />
                                )}
                                <Table2
                                  size={13}
                                  className="shrink-0 text-blue-400"
                                />
                                <span className="truncate text-xs">
                                  {table.name}
                                </span>
                                {table.row_count !== null && (
                                  <span className="ml-auto text-[10px] text-gray-600">
                                    {table.row_count}
                                  </span>
                                )}
                              </div>

                              {/* Columns */}
                              {expandedTables.has(table.name) && (
                                <div className="ml-6">
                                  {table.columns.map((col) => {
                                    const Icon = getColumnIcon(
                                      col.data_type,
                                    );
                                    return (
                                      <div
                                        key={col.name}
                                        className="flex items-center gap-2 px-3 py-0.5 text-xs text-gray-500"
                                      >
                                        {col.primary_key ? (
                                          <Key
                                            size={10}
                                            className="shrink-0 text-yellow-500"
                                          />
                                        ) : (
                                          <Icon
                                            size={10}
                                            className="shrink-0"
                                          />
                                        )}
                                        <span className="truncate">
                                          {col.name}
                                        </span>
                                        <span className="ml-auto text-[10px] text-gray-700 font-mono">
                                          {col.data_type}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {activeSection === "history" && (
          <div className="py-2">
            {history.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <History size={24} className="mx-auto mb-2 text-gray-600" />
                <p className="text-xs text-gray-600">No query history</p>
              </div>
            ) : (
              history.map((entry) => (
                <button
                  key={entry.id}
                  className="w-full text-left px-3 py-2 hover:bg-white/5 border-b border-border/50 transition-colors"
                  onClick={() => onHistorySelect(entry.sql)}
                >
                  <div className="flex items-center gap-2">
                    <code className="text-[11px] text-gray-400 font-mono truncate flex-1">
                      {entry.sql.length > 60
                        ? entry.sql.slice(0, 60) + "..."
                        : entry.sql}
                    </code>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-gray-600">
                      {entry.timestamp.toLocaleTimeString()}
                    </span>
                    <span className="text-[10px] text-gray-600">
                      {entry.executionTimeMs}ms
                    </span>
                    {entry.error ? (
                      <span className="text-[10px] text-red-400">error</span>
                    ) : (
                      <span className="text-[10px] text-green-500">
                        {entry.rowCount} rows
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-border px-2 py-2 flex gap-1">
        <button
          onClick={onOpenAi}
          className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs
            text-purple-400 hover:bg-purple-500/10 rounded-md transition-colors"
          title="AI Assistant"
        >
          <Sparkles size={13} />
          <span>AI</span>
        </button>
        <button
          onClick={onOpenSettings}
          className="flex items-center justify-center px-2 py-1.5 text-gray-500 hover:text-gray-400
            hover:bg-white/5 rounded-md transition-colors"
          title="Settings"
        >
          <Settings size={13} />
        </button>
      </div>
    </div>
  );
}
