import { Database, Sparkles, Code2, Zap } from "lucide-react";

interface WelcomeScreenProps {
  hasConnection: boolean;
  onNewConnection: () => void;
  onNewQuery: () => void;
  onOpenAi: () => void;
}

export function WelcomeScreen({
  hasConnection,
  onNewConnection,
  onNewQuery,
  onOpenAi,
}: WelcomeScreenProps) {
  return (
    <div className="h-full flex items-center justify-center">
      <div className="max-w-lg text-center">
        {/* Logo */}
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 mb-6 shadow-lg shadow-purple-500/20">
          <Zap size={32} className="text-white" />
        </div>

        <h1 className="text-2xl font-bold text-gray-100 mb-2">QueryPal</h1>
        <p className="text-sm text-gray-500 mb-8">
          The AI-powered database client for the modern age
        </p>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 gap-3 max-w-sm mx-auto">
          {!hasConnection && (
            <button
              onClick={onNewConnection}
              className="flex items-center gap-3 px-5 py-4 glass-panel hover:border-accent/30
                transition-all group text-left"
            >
              <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center shrink-0 group-hover:bg-green-500/20 transition-colors">
                <Database size={20} className="text-green-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-200">
                  Connect Database
                </p>
                <p className="text-xs text-gray-600">
                  SQLite, PostgreSQL, or try the demo
                </p>
              </div>
            </button>
          )}

          {hasConnection && (
            <>
              <button
                onClick={() => onNewQuery()}
                className="flex items-center gap-3 px-5 py-4 glass-panel hover:border-accent/30
                  transition-all group text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0 group-hover:bg-blue-500/20 transition-colors">
                  <Code2 size={20} className="text-blue-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-200">
                    New SQL Query
                  </p>
                  <p className="text-xs text-gray-600">
                    Write and execute SQL with syntax highlighting
                  </p>
                </div>
              </button>

              <button
                onClick={onOpenAi}
                className="flex items-center gap-3 px-5 py-4 glass-panel hover:border-purple-500/30
                  transition-all group text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center shrink-0 group-hover:bg-purple-500/20 transition-colors">
                  <Sparkles size={20} className="text-purple-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-200">
                    Ask AI
                  </p>
                  <p className="text-xs text-gray-600">
                    Describe what you want in English
                  </p>
                </div>
              </button>
            </>
          )}
        </div>

        {/* Keyboard Shortcuts */}
        {hasConnection && (
          <div className="mt-8 text-xs text-gray-700">
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-surface-1 border border-border rounded text-[10px]">
                {navigator.platform.includes("Mac") ? "⌘" : "Ctrl"}
              </kbd>
              <kbd className="px-1.5 py-0.5 bg-surface-1 border border-border rounded text-[10px]">
                Enter
              </kbd>
              <span className="ml-1">Execute query</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
