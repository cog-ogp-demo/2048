import { useState, useMemo } from "react";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Copy,
  Download,
  Loader2,
  AlertCircle,
  Table2,
} from "lucide-react";
import type { QueryResult } from "@/lib/types";

interface ResultsTableProps {
  result?: QueryResult;
  error?: string;
  loading: boolean;
  tableName?: string;
}

type SortDirection = "asc" | "desc" | null;

export function ResultsTable({
  result,
  error,
  loading,
  tableName,
}: ResultsTableProps) {
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>(null);
  const [copiedCell, setCopiedCell] = useState<string | null>(null);

  const sortedRows = useMemo(() => {
    if (!result || sortCol === null || sortDir === null) {
      return result?.rows ?? [];
    }

    return [...result.rows].sort((a, b) => {
      const aVal = a[sortCol];
      const bVal = b[sortCol];

      if (aVal === null && bVal === null) return 0;
      if (aVal === null) return sortDir === "asc" ? -1 : 1;
      if (bVal === null) return sortDir === "asc" ? 1 : -1;

      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortDir === "asc" ? aVal - bVal : bVal - aVal;
      }

      const aStr = String(aVal);
      const bStr = String(bVal);
      return sortDir === "asc"
        ? aStr.localeCompare(bStr)
        : bStr.localeCompare(aStr);
    });
  }, [result, sortCol, sortDir]);

  const handleSort = (colIndex: number) => {
    if (sortCol === colIndex) {
      if (sortDir === "asc") setSortDir("desc");
      else if (sortDir === "desc") {
        setSortCol(null);
        setSortDir(null);
      }
    } else {
      setSortCol(colIndex);
      setSortDir("asc");
    }
  };

  const copyCell = (value: string, cellKey: string) => {
    navigator.clipboard.writeText(value);
    setCopiedCell(cellKey);
    setTimeout(() => setCopiedCell(null), 1000);
  };

  const exportCsv = () => {
    if (!result) return;
    const header = result.columns.join(",");
    const rows = result.rows
      .map((row) =>
        row
          .map((v) => {
            if (v === null) return "";
            const s = String(v);
            return s.includes(",") || s.includes('"')
              ? `"${s.replace(/"/g, '""')}"`
              : s;
          })
          .join(","),
      )
      .join("\n");
    const csv = header + "\n" + rows;
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tableName ?? "query_result"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={24} className="animate-spin text-accent" />
          <span className="text-sm text-gray-500">Executing query...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center p-8">
        <div className="max-w-lg glass-panel p-6">
          <div className="flex items-start gap-3">
            <AlertCircle size={20} className="text-red-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-red-400 mb-2">
                Query Error
              </h3>
              <pre className="text-xs text-gray-400 whitespace-pre-wrap font-mono leading-relaxed">
                {error}
              </pre>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-2 text-gray-600">
          <Table2 size={32} />
          <p className="text-sm">
            Run a query to see results
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Status Bar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-surface-1/30 text-xs">
        <div className="flex items-center gap-4 text-gray-500">
          <span>
            <span className="text-gray-300 font-medium">
              {result.row_count}
            </span>{" "}
            rows
          </span>
          <span>
            <span className="text-gray-300 font-medium">
              {result.columns.length}
            </span>{" "}
            columns
          </span>
          <span>
            <span className="text-green-400 font-medium">
              {result.execution_time_ms}ms
            </span>
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={exportCsv}
            className="btn-ghost flex items-center gap-1 text-[11px]"
          >
            <Download size={12} />
            CSV
          </button>
          <button
            onClick={() => {
              if (!result) return;
              const text = result.rows
                .map((row) => row.join("\t"))
                .join("\n");
              navigator.clipboard.writeText(text);
            }}
            className="btn-ghost flex items-center gap-1 text-[11px]"
          >
            <Copy size={12} />
            Copy
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 z-10 bg-surface-1">
            <tr>
              <th className="px-2 py-2 text-left text-[10px] text-gray-600 font-medium border-b border-r border-border w-10">
                #
              </th>
              {result.columns.map((col, i) => (
                <th
                  key={i}
                  className="px-3 py-2 text-left font-medium text-gray-400 border-b border-r border-border
                    cursor-pointer hover:bg-white/5 transition-colors select-none whitespace-nowrap"
                  onClick={() => handleSort(i)}
                >
                  <div className="flex items-center gap-1.5">
                    <span>{col}</span>
                    {sortCol === i && sortDir === "asc" && (
                      <ArrowUp size={11} className="text-accent" />
                    )}
                    {sortCol === i && sortDir === "desc" && (
                      <ArrowDown size={11} className="text-accent" />
                    )}
                    {sortCol !== i && (
                      <ArrowUpDown
                        size={11}
                        className="text-gray-700 opacity-0 group-hover:opacity-100"
                      />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row, rowIdx) => (
              <tr
                key={rowIdx}
                className="hover:bg-white/[0.03] transition-colors border-b border-border/30"
              >
                <td className="px-2 py-1.5 text-gray-700 font-mono text-[10px] border-r border-border/30">
                  {rowIdx + 1}
                </td>
                {row.map((cell, cellIdx) => {
                  const cellKey = `${rowIdx}-${cellIdx}`;
                  const isNull = cell === null;
                  const displayValue = isNull ? "NULL" : String(cell);

                  return (
                    <td
                      key={cellIdx}
                      className="px-3 py-1.5 font-mono border-r border-border/30 max-w-[300px] truncate
                        cursor-default group relative"
                      onClick={() => copyCell(displayValue, cellKey)}
                      title={displayValue}
                    >
                      <span
                        className={
                          isNull
                            ? "text-gray-700 italic"
                            : typeof cell === "number"
                              ? "text-blue-300"
                              : "text-gray-300"
                        }
                      >
                        {copiedCell === cellKey ? (
                          <span className="text-green-400">Copied!</span>
                        ) : (
                          displayValue
                        )}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
