import { useState } from "react";
import { Database, X, FolderOpen, Loader2 } from "lucide-react";
import { backend } from "@/lib/backend";
import type { ConnectionConfig } from "@/lib/types";

interface ConnectionDialogProps {
  onConnect: (connectionId: string) => void;
  onClose: () => void;
}

export function ConnectionDialog({ onConnect, onClose }: ConnectionDialogProps) {
  const [dbType] = useState<"sqlite">("sqlite");
  const [path, setPath] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConnect = async () => {
    if (!path.trim()) {
      setError("Please provide a database path");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const config: ConnectionConfig = {
        type: dbType,
        path: path.trim(),
        name: name.trim() || undefined,
      };

      const connectionId = await backend.connectDatabase(config);
      onConnect(connectionId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleDemoConnect = async () => {
    setLoading(true);
    setError(null);
    try {
      const connectionId = await backend.connectDatabase({
        type: "sqlite",
        path: ":memory:",
        name: "Demo Database",
      });
      onConnect(connectionId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass-panel w-[480px] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-accent/20 flex items-center justify-center">
              <Database size={16} className="text-accent" />
            </div>
            <h2 className="text-sm font-semibold text-gray-200">
              New Connection
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-500 hover:text-gray-300 hover:bg-white/5 rounded-md transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {/* Quick Demo */}
          <button
            onClick={handleDemoConnect}
            disabled={loading}
            className="w-full flex items-center gap-3 px-4 py-3 border border-dashed border-accent/30
              rounded-lg hover:bg-accent/5 hover:border-accent/50 transition-all group"
          >
            <Sparkle />
            <div className="text-left">
              <p className="text-sm font-medium text-gray-300 group-hover:text-gray-200">
                Try with Demo Database
              </p>
              <p className="text-xs text-gray-600">
                In-memory SQLite with sample data — no file needed
              </p>
            </div>
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-gray-600">or connect your own</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Connection Name */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">
              Connection Name (optional)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Database"
              className="input-field"
            />
          </div>

          {/* Database Path */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">
              Database File Path
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={path}
                onChange={(e) => setPath(e.target.value)}
                placeholder="/path/to/database.db"
                className="input-field flex-1"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleConnect();
                }}
              />
              <button
                className="px-3 py-2 bg-white/5 border border-border rounded-lg text-gray-400
                  hover:bg-white/10 hover:text-gray-300 transition-colors"
                title="Browse for file"
              >
                <FolderOpen size={16} />
              </button>
            </div>
            <p className="text-[10px] text-gray-700 mt-1">
              Use &quot;:memory:&quot; for an in-memory database, or provide a path to a .db/.sqlite file
            </p>
          </div>

          {error && (
            <div className="px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-lg">
              <p className="text-xs text-red-400">{error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-border">
          <button onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button
            onClick={handleConnect}
            disabled={loading}
            className="btn-primary flex items-center gap-2"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            Connect
          </button>
        </div>
      </div>
    </div>
  );
}

function Sparkle() {
  return (
    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500/20 to-indigo-600/20 flex items-center justify-center shrink-0">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path
          d="M8 0L9.5 6.5L16 8L9.5 9.5L8 16L6.5 9.5L0 8L6.5 6.5L8 0Z"
          fill="url(#sparkleGrad)"
        />
        <defs>
          <linearGradient id="sparkleGrad" x1="0" y1="0" x2="16" y2="16">
            <stop stopColor="#a855f7" />
            <stop offset="1" stopColor="#6366f1" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
