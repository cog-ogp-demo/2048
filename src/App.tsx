import { useState, useCallback } from "react";
import { Sidebar } from "./components/Sidebar";
import { TabBar } from "./components/TabBar";
import { QueryEditor } from "./components/QueryEditor";
import { ResultsTable } from "./components/ResultsTable";
import { AiChat } from "./components/AiChat";
import { ConnectionDialog } from "./components/ConnectionDialog";
import { SettingsDialog } from "./components/SettingsDialog";
import { WelcomeScreen } from "./components/WelcomeScreen";
import type {
  ConnectionInfo,
  SchemaInfo,
  QueryResult,
  Tab,
  HistoryEntry,
} from "./lib/types";
import { backend } from "./lib/backend";

export default function App() {
  const [connections, setConnections] = useState<ConnectionInfo[]>([]);
  const [activeConnectionId, setActiveConnectionId] = useState<string | null>(
    null,
  );
  const [schemas, setSchemas] = useState<Record<string, SchemaInfo>>({});
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, QueryResult>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [executing, setExecuting] = useState<Record<string, boolean>>({});
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showConnectionDialog, setShowConnectionDialog] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [tabSql, setTabSql] = useState<Record<string, string>>({});
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const activeTab = tabs.find((t) => t.id === activeTabId);

  const refreshConnections = useCallback(async () => {
    const conns = await backend.listConnections();
    setConnections(conns);
  }, []);

  const handleConnect = useCallback(
    async (connectionId: string) => {
      await refreshConnections();
      setActiveConnectionId(connectionId);

      // Load schema
      try {
        const schema = await backend.getSchema(connectionId);
        setSchemas((prev) => ({ ...prev, [connectionId]: schema }));
      } catch {
        // schema load failure is non-fatal
      }

      // Open an AI tab by default
      const aiTab: Tab = {
        id: crypto.randomUUID(),
        title: "AI Assistant",
        type: "ai",
        connectionId,
      };
      setTabs((prev) => [...prev, aiTab]);
      setActiveTabId(aiTab.id);
    },
    [refreshConnections],
  );

  const handleDisconnect = useCallback(
    async (connectionId: string) => {
      await backend.disconnectDatabase(connectionId);
      setConnections((prev) => prev.filter((c) => c.id !== connectionId));
      setSchemas((prev) => {
        const next = { ...prev };
        delete next[connectionId];
        return next;
      });
      if (activeConnectionId === connectionId) {
        setActiveConnectionId(null);
      }
      // Close tabs for this connection
      setTabs((prev) => prev.filter((t) => t.connectionId !== connectionId));
    },
    [activeConnectionId],
  );

  const openQueryTab = useCallback(
    (initialSql?: string) => {
      if (!activeConnectionId) return;
      const tab: Tab = {
        id: crypto.randomUUID(),
        title: `Query ${tabs.filter((t) => t.type === "query").length + 1}`,
        type: "query",
        connectionId: activeConnectionId,
        sql: initialSql,
      };
      setTabs((prev) => [...prev, tab]);
      setActiveTabId(tab.id);
      if (initialSql) {
        setTabSql((prev) => ({ ...prev, [tab.id]: initialSql }));
      }
    },
    [activeConnectionId, tabs],
  );

  const openTableTab = useCallback(
    async (tableName: string) => {
      if (!activeConnectionId) return;

      // Check if table tab already open
      const existing = tabs.find(
        (t) =>
          t.type === "table" &&
          t.tableName === tableName &&
          t.connectionId === activeConnectionId,
      );
      if (existing) {
        setActiveTabId(existing.id);
        return;
      }

      const tab: Tab = {
        id: crypto.randomUUID(),
        title: tableName,
        type: "table",
        connectionId: activeConnectionId,
        tableName,
      };
      setTabs((prev) => [...prev, tab]);
      setActiveTabId(tab.id);

      // Auto-fetch data
      try {
        setExecuting((prev) => ({ ...prev, [tab.id]: true }));
        const result = await backend.getTableData(
          activeConnectionId,
          tableName,
        );
        setResults((prev) => ({ ...prev, [tab.id]: result }));
      } catch (err) {
        setErrors((prev) => ({
          ...prev,
          [tab.id]: err instanceof Error ? err.message : String(err),
        }));
      } finally {
        setExecuting((prev) => ({ ...prev, [tab.id]: false }));
      }
    },
    [activeConnectionId, tabs],
  );

  const openAiTab = useCallback(() => {
    if (!activeConnectionId) return;
    const existing = tabs.find(
      (t) => t.type === "ai" && t.connectionId === activeConnectionId,
    );
    if (existing) {
      setActiveTabId(existing.id);
      return;
    }
    const tab: Tab = {
      id: crypto.randomUUID(),
      title: "AI Assistant",
      type: "ai",
      connectionId: activeConnectionId,
    };
    setTabs((prev) => [...prev, tab]);
    setActiveTabId(tab.id);
  }, [activeConnectionId, tabs]);

  const closeTab = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        const filtered = prev.filter((t) => t.id !== tabId);
        if (activeTabId === tabId && filtered.length > 0) {
          setActiveTabId(filtered[filtered.length - 1].id);
        } else if (filtered.length === 0) {
          setActiveTabId(null);
        }
        return filtered;
      });
    },
    [activeTabId],
  );

  const executeQuery = useCallback(
    async (tabId: string, sql: string) => {
      const tab = tabs.find((t) => t.id === tabId);
      if (!tab?.connectionId) return;

      setExecuting((prev) => ({ ...prev, [tabId]: true }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next[tabId];
        return next;
      });

      const startTime = Date.now();

      try {
        const result = await backend.executeQuery(tab.connectionId, sql);
        setResults((prev) => ({ ...prev, [tabId]: result }));

        // Add to history
        const entry: HistoryEntry = {
          id: crypto.randomUUID(),
          sql,
          connectionId: tab.connectionId,
          timestamp: new Date(),
          executionTimeMs: Date.now() - startTime,
          rowCount: result.row_count,
        };
        setHistory((prev) => [entry, ...prev].slice(0, 100));
      } catch (err) {
        const errorMsg =
          err instanceof Error ? err.message : String(err);
        setErrors((prev) => ({ ...prev, [tabId]: errorMsg }));

        const entry: HistoryEntry = {
          id: crypto.randomUUID(),
          sql,
          connectionId: tab.connectionId,
          timestamp: new Date(),
          executionTimeMs: Date.now() - startTime,
          rowCount: 0,
          error: errorMsg,
        };
        setHistory((prev) => [entry, ...prev].slice(0, 100));
      } finally {
        setExecuting((prev) => ({ ...prev, [tabId]: false }));
      }
    },
    [tabs],
  );

  const handleAiSqlGenerated = useCallback(
    (sql: string) => {
      openQueryTab(sql);
    },
    [openQueryTab],
  );

  return (
    <div className="h-screen flex flex-col bg-surface-0 text-gray-200">
      {/* Main Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <Sidebar
          connections={connections}
          activeConnectionId={activeConnectionId}
          schemas={schemas}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          onSelectConnection={setActiveConnectionId}
          onDisconnect={handleDisconnect}
          onOpenTable={openTableTab}
          onNewQuery={openQueryTab}
          onNewConnection={() => setShowConnectionDialog(true)}
          onOpenAi={openAiTab}
          onOpenSettings={() => setShowSettings(true)}
          history={history}
          onHistorySelect={(sql) => openQueryTab(sql)}
        />

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {tabs.length > 0 ? (
            <>
              <TabBar
                tabs={tabs}
                activeTabId={activeTabId}
                onSelectTab={setActiveTabId}
                onCloseTab={closeTab}
                onNewQuery={() => openQueryTab()}
              />

              <div className="flex-1 overflow-hidden">
                {activeTab?.type === "query" && (
                  <div className="h-full flex flex-col">
                    <div className="h-2/5 min-h-[200px] border-b border-border">
                      <QueryEditor
                        tabId={activeTab.id}
                        initialSql={
                          tabSql[activeTab.id] ?? activeTab.sql ?? ""
                        }
                        onExecute={(sql) =>
                          executeQuery(activeTab.id, sql)
                        }
                        executing={executing[activeTab.id] ?? false}
                        onSqlChange={(sql) =>
                          setTabSql((prev) => ({
                            ...prev,
                            [activeTab.id]: sql,
                          }))
                        }
                      />
                    </div>
                    <div className="flex-1 min-h-0">
                      <ResultsTable
                        result={results[activeTab.id]}
                        error={errors[activeTab.id]}
                        loading={executing[activeTab.id] ?? false}
                      />
                    </div>
                  </div>
                )}

                {activeTab?.type === "table" && (
                  <div className="h-full">
                    <ResultsTable
                      result={results[activeTab.id]}
                      error={errors[activeTab.id]}
                      loading={executing[activeTab.id] ?? false}
                      tableName={activeTab.tableName}
                    />
                  </div>
                )}

                {activeTab?.type === "ai" && activeTab.connectionId && (
                  <AiChat
                    connectionId={activeTab.connectionId}
                    onSqlGenerated={handleAiSqlGenerated}
                    onExecuteSql={(sql) =>
                      executeQuery(activeTab.id, sql)
                    }
                  />
                )}
              </div>
            </>
          ) : (
            <WelcomeScreen
              hasConnection={connections.length > 0}
              onNewConnection={() => setShowConnectionDialog(true)}
              onNewQuery={() => openQueryTab()}
              onOpenAi={openAiTab}
            />
          )}
        </div>
      </div>

      {/* Dialogs */}
      {showConnectionDialog && (
        <ConnectionDialog
          onConnect={handleConnect}
          onClose={() => setShowConnectionDialog(false)}
        />
      )}

      {showSettings && (
        <SettingsDialog onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
}
