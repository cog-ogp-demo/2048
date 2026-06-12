import { useState, useEffect } from "react";
import { X, Key, Globe, Bot, Loader2, Check } from "lucide-react";
import { backend } from "@/lib/backend";
import type { AiConfig } from "@/lib/types";

interface SettingsDialogProps {
  onClose: () => void;
}

export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const [apiKey, setApiKey] = useState("");
  const [apiUrl, setApiUrl] = useState("https://api.openai.com/v1");
  const [model, setModel] = useState("gpt-4o-mini");
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [currentConfig, setCurrentConfig] = useState<AiConfig | null>(null);

  useEffect(() => {
    backend.getAiConfig().then(setCurrentConfig);
  }, []);

  const handleSave = async () => {
    if (!apiKey.trim()) return;
    setLoading(true);
    try {
      await backend.configureAi(
        apiKey.trim(),
        apiUrl.trim() || undefined,
        model.trim() || undefined,
      );
      const config = await backend.getAiConfig();
      setCurrentConfig(config);
      setSaved(true);
      setApiKey("");
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass-panel w-[520px] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-sm font-semibold text-gray-200">Settings</h2>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-500 hover:text-gray-300 hover:bg-white/5 rounded-md transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-6">
          {/* AI Configuration */}
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              AI Configuration
            </h3>

            {currentConfig?.configured && (
              <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-green-500/10 border border-green-500/20 rounded-lg">
                <Check size={14} className="text-green-400" />
                <span className="text-xs text-green-400">
                  AI configured ({currentConfig.model})
                </span>
                {currentConfig.api_key && (
                  <span className="text-xs text-gray-600 ml-auto font-mono">
                    {currentConfig.api_key}
                  </span>
                )}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-1.5">
                  <Key size={12} />
                  API Key
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={
                    currentConfig?.configured
                      ? "Enter new key to update"
                      : "sk-..."
                  }
                  className="input-field"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-1.5">
                  <Globe size={12} />
                  API Base URL
                </label>
                <input
                  type="text"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="https://api.openai.com/v1"
                  className="input-field"
                />
                <p className="text-[10px] text-gray-700 mt-1">
                  Works with any OpenAI-compatible API (OpenAI, Anthropic via
                  proxy, Ollama, LM Studio, etc.)
                </p>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-1.5">
                  <Bot size={12} />
                  Model
                </label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="gpt-4o-mini"
                  className="input-field"
                />
              </div>
            </div>
          </div>

          {/* About */}
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              About
            </h3>
            <p className="text-xs text-gray-600">
              QueryPal v0.1.0 — AI-powered database client for the modern age.
              <br />
              Built with Tauri, React, and Rust.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-border">
          <button onClick={onClose} className="btn-ghost">
            Close
          </button>
          <button
            onClick={handleSave}
            disabled={!apiKey.trim() || loading}
            className="btn-primary flex items-center gap-2"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            {saved ? "Saved!" : "Save API Key"}
          </button>
        </div>
      </div>
    </div>
  );
}
