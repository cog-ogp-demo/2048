import { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  Send,
  Code2,
  Play,
  Copy,
  Loader2,
  Lightbulb,
} from "lucide-react";
import { backend } from "@/lib/backend";

interface AiChatProps {
  connectionId: string;
  onSqlGenerated: (sql: string) => void;
  onExecuteSql: (sql: string) => void;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sql?: string;
  type: "text" | "sql" | "explanation";
}

const SUGGESTIONS = [
  "Show me all users and their total order amounts",
  "What are the top 5 most popular products?",
  "Show monthly revenue for completed orders",
  "List all admin users",
];

export function AiChat({
  connectionId,
  onSqlGenerated,
  onExecuteSql,
}: AiChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (prompt?: string) => {
    const text = prompt ?? input.trim();
    if (!text || loading) return;

    setInput("");

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      type: "text",
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const sql = await backend.aiGenerateSql(text, connectionId);

      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: `Here's the SQL query for your request:`,
        sql,
        type: "sql",
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content:
          err instanceof Error
            ? err.message
            : "Failed to generate SQL. Make sure your AI API key is configured in Settings.",
        type: "text",
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleExplain = async (sql: string) => {
    setLoading(true);
    try {
      const explanation = await backend.aiExplainQuery(sql);
      const msg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: explanation,
        type: "explanation",
      };
      setMessages((prev) => [...prev, msg]);
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: err instanceof Error ? err.message : "Failed to explain query",
        type: "text",
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full max-w-md mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center mb-4">
              <Sparkles size={24} className="text-white" />
            </div>
            <h2 className="text-lg font-semibold text-gray-200 mb-1">
              AI SQL Assistant
            </h2>
            <p className="text-sm text-gray-500 text-center mb-6">
              Ask questions about your data in plain English. I&apos;ll generate
              the SQL for you.
            </p>

            <div className="w-full space-y-2">
              <p className="text-xs text-gray-600 font-medium uppercase tracking-wider">
                Try asking
              </p>
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  className="w-full text-left px-4 py-3 glass-panel text-sm text-gray-400
                    hover:text-gray-200 hover:border-accent/30 transition-all group"
                  onClick={() => handleSubmit(suggestion)}
                >
                  <div className="flex items-center gap-2">
                    <Lightbulb
                      size={14}
                      className="text-yellow-500/50 group-hover:text-yellow-500 shrink-0"
                    />
                    {suggestion}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] ${
                msg.role === "user"
                  ? "bg-accent/20 text-gray-200 rounded-2xl rounded-br-md px-4 py-2.5"
                  : "space-y-2"
              }`}
            >
              {msg.role === "user" ? (
                <p className="text-sm">{msg.content}</p>
              ) : (
                <>
                  {msg.type === "explanation" && (
                    <div className="glass-panel p-4 rounded-2xl rounded-bl-md">
                      <div className="flex items-center gap-2 mb-2">
                        <Lightbulb size={14} className="text-yellow-500" />
                        <span className="text-xs font-medium text-gray-400">
                          Explanation
                        </span>
                      </div>
                      <p className="text-sm text-gray-300 leading-relaxed">
                        {msg.content}
                      </p>
                    </div>
                  )}

                  {msg.type !== "explanation" && (
                    <p className="text-sm text-gray-400 px-1">{msg.content}</p>
                  )}

                  {msg.sql && (
                    <div className="glass-panel rounded-xl overflow-hidden">
                      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border">
                        <div className="flex items-center gap-1.5">
                          <Code2 size={12} className="text-blue-400" />
                          <span className="text-[10px] text-gray-500 font-medium uppercase">
                            SQL
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleExplain(msg.sql!)}
                            className="btn-ghost text-[11px] flex items-center gap-1"
                            title="Explain this query"
                          >
                            <Lightbulb size={11} />
                            Explain
                          </button>
                          <button
                            onClick={() =>
                              navigator.clipboard.writeText(msg.sql!)
                            }
                            className="btn-ghost text-[11px] flex items-center gap-1"
                          >
                            <Copy size={11} />
                          </button>
                        </div>
                      </div>
                      <pre className="p-3 text-sm font-mono text-gray-300 overflow-x-auto leading-relaxed">
                        {msg.sql}
                      </pre>
                      <div className="flex gap-2 px-3 pb-3">
                        <button
                          onClick={() => onExecuteSql(msg.sql!)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600/20 text-green-400
                            hover:bg-green-600/30 text-xs font-medium rounded-lg transition-colors"
                        >
                          <Play size={12} />
                          Run Query
                        </button>
                        <button
                          onClick={() => onSqlGenerated(msg.sql!)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600/20 text-blue-400
                            hover:bg-blue-600/30 text-xs font-medium rounded-lg transition-colors"
                        >
                          <Code2 size={12} />
                          Open in Editor
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 px-4 py-3 glass-panel rounded-2xl rounded-bl-md">
              <Loader2 size={14} className="animate-spin text-accent" />
              <span className="text-sm text-gray-500">Thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-border p-4">
        <div className="flex items-end gap-2 glass-panel rounded-xl p-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your data in plain English..."
            className="flex-1 bg-transparent text-sm text-gray-200 placeholder-gray-600 resize-none
              focus:outline-none min-h-[36px] max-h-[120px] py-1.5 px-2"
            rows={1}
          />
          <button
            onClick={() => handleSubmit()}
            disabled={!input.trim() || loading}
            className="p-2 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-30
              disabled:hover:bg-accent transition-colors shrink-0"
          >
            <Send size={16} className="text-white" />
          </button>
        </div>
        <p className="text-[10px] text-gray-700 mt-1.5 px-2">
          Press Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
