import { useRef, useCallback, useEffect, useState } from "react";
import Editor, { type OnMount } from "@monaco-editor/react";
import { Play, Loader2 } from "lucide-react";

interface QueryEditorProps {
  tabId: string;
  initialSql: string;
  onExecute: (sql: string) => void;
  executing: boolean;
  onSqlChange: (sql: string) => void;
}

export function QueryEditor({
  tabId,
  initialSql,
  onExecute,
  executing,
  onSqlChange,
}: QueryEditorProps) {
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const [currentSql, setCurrentSql] = useState(initialSql);

  // Reset editor content when tab changes
  useEffect(() => {
    setCurrentSql(initialSql);
    if (editorRef.current) {
      const model = editorRef.current.getModel();
      if (model && model.getValue() !== initialSql) {
        model.setValue(initialSql);
      }
    }
  }, [tabId, initialSql]);

  const handleMount: OnMount = useCallback(
    (editor, monaco) => {
      editorRef.current = editor;

      // CMD/CTRL + Enter to execute
      editor.addAction({
        id: "execute-query",
        label: "Execute Query",
        keybindings: [
          monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,
        ],
        run: () => {
          const selection = editor.getSelection();
          const model = editor.getModel();
          if (!model) return;

          let sql: string;
          if (selection && !selection.isEmpty()) {
            sql = model.getValueInRange(selection);
          } else {
            sql = model.getValue();
          }

          if (sql.trim()) {
            onExecute(sql.trim());
          }
        },
      });

      editor.focus();
    },
    [onExecute],
  );

  const handleRunClick = () => {
    if (!editorRef.current) return;
    const model = editorRef.current.getModel();
    if (!model) return;

    const selection = editorRef.current.getSelection();
    let sql: string;
    if (selection && !selection.isEmpty()) {
      sql = model.getValueInRange(selection);
    } else {
      sql = model.getValue();
    }

    if (sql.trim()) {
      onExecute(sql.trim());
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-border bg-surface-1/30">
        <button
          onClick={handleRunClick}
          disabled={executing}
          className="flex items-center gap-1.5 px-3 py-1 bg-green-600 hover:bg-green-500
            disabled:opacity-50 disabled:hover:bg-green-600 text-white text-xs font-medium
            rounded transition-colors"
        >
          {executing ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <Play size={12} />
          )}
          {executing ? "Running..." : "Run"}
        </button>
        <span className="text-[10px] text-gray-600 ml-2">
          {navigator.platform.includes("Mac") ? "⌘" : "Ctrl"}+Enter to execute
          {" · "}
          Select text to run partial query
        </span>
      </div>

      {/* Editor */}
      <div className="flex-1 min-h-0">
        <Editor
          language="sql"
          value={currentSql}
          onChange={(value) => {
            setCurrentSql(value ?? "");
            onSqlChange(value ?? "");
          }}
          onMount={handleMount}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: "'SF Mono', 'JetBrains Mono', 'Fira Code', monospace",
            lineNumbers: "on",
            renderLineHighlight: "line",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            padding: { top: 8, bottom: 8 },
            tabSize: 2,
            wordWrap: "on",
            suggestOnTriggerCharacters: true,
            quickSuggestions: true,
            overviewRulerBorder: false,
            hideCursorInOverviewRuler: true,
            overviewRulerLanes: 0,
            scrollbar: {
              verticalScrollbarSize: 6,
              horizontalScrollbarSize: 6,
            },
          }}
        />
      </div>
    </div>
  );
}
