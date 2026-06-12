import { X, Plus, Sparkles, Table2, Code2 } from "lucide-react";
import type { Tab } from "@/lib/types";

interface TabBarProps {
  tabs: Tab[];
  activeTabId: string | null;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewQuery: () => void;
}

function getTabIcon(type: Tab["type"]) {
  switch (type) {
    case "query":
      return Code2;
    case "table":
      return Table2;
    case "ai":
      return Sparkles;
  }
}

export function TabBar({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onNewQuery,
}: TabBarProps) {
  return (
    <div className="flex items-center border-b border-border bg-surface-1/30 overflow-x-auto">
      {tabs.map((tab) => {
        const Icon = getTabIcon(tab.type);
        const isActive = tab.id === activeTabId;

        return (
          <div
            key={tab.id}
            className={`group flex items-center gap-1.5 px-3 py-2 text-xs cursor-pointer
              border-r border-border/50 min-w-[120px] max-w-[200px] transition-colors
              ${
                isActive
                  ? "bg-surface-0 text-gray-200 border-b-2 border-b-accent"
                  : "text-gray-500 hover:text-gray-400 hover:bg-white/5"
              }`}
            onClick={() => onSelectTab(tab.id)}
          >
            <Icon
              size={13}
              className={`shrink-0 ${
                tab.type === "ai" ? "text-purple-400" : ""
              } ${tab.type === "table" ? "text-blue-400" : ""}`}
            />
            <span className="truncate">{tab.title}</span>
            <button
              className="ml-auto p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-white/10
                transition-all"
              onClick={(e) => {
                e.stopPropagation();
                onCloseTab(tab.id);
              }}
            >
              <X size={12} />
            </button>
          </div>
        );
      })}

      <button
        onClick={onNewQuery}
        className="flex items-center gap-1 px-3 py-2 text-gray-600 hover:text-gray-400 transition-colors"
        title="New Query"
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
