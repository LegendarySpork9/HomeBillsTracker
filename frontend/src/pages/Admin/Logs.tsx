import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import api from "../../api/client";
import { useToast } from "../../hooks/useToast";
import { TableSkeleton } from "../../components/LoadingSkeleton";
import type { LogEntry, LogsResponse } from "../../types/api";

const LEVELS = ["ALL", "INFO", "WARNING", "ERROR"];

const levelColour: Record<string, string> = {
  INFO: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  WARNING: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  ERROR: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  DEBUG: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-400",
};

function formatJson(value: unknown, indent: number = 0): ReactNode {
  const pad = "  ".repeat(indent);
  const pad1 = "  ".repeat(indent + 1);

  if (value === null || value === undefined) {
    return <span className="text-gray-500 dark:text-gray-500">null</span>;
  }

  if (typeof value === "boolean") {
    return <span className="text-purple-600 dark:text-purple-400">{value ? "true" : "false"}</span>;
  }

  if (typeof value === "number") {
    return <span className="text-amber-600 dark:text-amber-400">{value}</span>;
  }

  if (typeof value === "string") {

    if (value.includes("\n")) {
      return (
        <span className="text-green-600 dark:text-green-400">
          {"\""}
          {value.split("\n").map((line, i, arr) => (
            <span key={i}>
              {line}
              {i < arr.length - 1 && <>{"\n"}</>}
            </span>
          ))}
          {"\""}
        </span>
      );
    }

    return <span className="text-green-600 dark:text-green-400">"{value}"</span>;
  }

  if (Array.isArray(value)) {

    if (value.length === 0) {
      return <span className="text-gray-400">[]</span>;
    }

    return (
      <>
        {"[\n"}
        {value.map((item, i) => (
          <span key={i}>
            {pad1}{formatJson(item, indent + 1)}
            {i < value.length - 1 ? "," : ""}
            {"\n"}
          </span>
        ))}
        {pad}{"]"}
      </>
    );
  }

  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);

    if (entries.length === 0) {
      return <span className="text-gray-400">{"{}"}</span>;
    }

    return (
      <>
        {"{\n"}
        {entries.map(([k, v], i) => (
          <span key={k}>
            {pad1}<span className="text-cyan-600 dark:text-cyan-400">"{k}"</span>
            <span className="text-gray-500">: </span>
            {formatJson(v, indent + 1)}
            {i < entries.length - 1 ? "," : ""}
            {"\n"}
          </span>
        ))}
        {pad}{"}"}
      </>
    );
  }

  return <span className="text-gray-400">{String(value)}</span>;
}

function buildDetailObject(entry: LogEntry): Record<string, string | null> {
  const obj: Record<string, string | null> = {
    timestamp: entry.timestamp,
    level: entry.level,
    source: entry.source,
    message: entry.message,
  };

  if (entry.detail) {
    obj.traceback = entry.detail;
  }

  return obj;
}

export default function Logs() {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [level, setLevel] = useState("ALL");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState("desc");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [initialLoad, setInitialLoad] = useState(true);
  const { addToast } = useToast();
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSearchChange = (value: string) => {
    setSearch(value);

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(value);
    }, 300);
  };

  const fetchLogs = useCallback(async () => {

    try {
      const params: Record<string, string | number> = { page, page_size: 50, sort };

      if (level !== "ALL") {
        params.level = level;
      }

      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }

      const res = await api.get<LogsResponse>("/logs", { params });
      setEntries(res.data.entries);
      setTotal(res.data.total);
      setTotalPages(res.data.total_pages);
    }

    catch {
      addToast("Failed to load logs", "error");
    }

    finally {
      setInitialLoad(false);
    }
  }, [page, level, debouncedSearch, sort, addToast]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    setPage(1);
  }, [level, debouncedSearch, sort]);

  const toggleExpand = (index: number) => {
    setExpanded(expanded === index ? null : index);
  };

  const toggleSort = () => {
    setSort((prev) => (prev === "desc" ? "asc" : "desc"));
  };

  const formatTimestamp = (ts: string) => {
    const parts = ts.split(",");

    return parts[0];
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">System Logs</h3>
        <span className="text-sm text-gray-500 dark:text-gray-400">
          {total} {total === 1 ? "entry" : "entries"}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
        >
          {LEVELS.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Search logs..."
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="flex-1 rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
        />

        <button
          onClick={fetchLogs}
          className="px-3 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          Refresh
        </button>
      </div>

      {initialLoad ? (
        <TableSkeleton rows={8} />
      ) : (
      <div className="overflow-hidden border border-gray-200 dark:border-gray-700 rounded-lg">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th
                className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase cursor-pointer select-none hover:text-gray-700 dark:hover:text-gray-200"
                onClick={toggleSort}
              >
                Timestamp {sort === "desc" ? "\u25BC" : "\u25B2"}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Level</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase hidden sm:table-cell">Source</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Message</th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {entries.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                  No log entries found.
                </td>
              </tr>
            ) : (
              entries.map((entry, i) => (
                <Fragment key={i}>
                  <tr
                    className={`transition-colors ${
                      entry.detail
                        ? `cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 ${expanded === i ? "bg-gray-50 dark:bg-gray-700/30" : ""}`
                        : ""
                    }`}
                    onClick={() => entry.detail && toggleExpand(i)}
                  >
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300 font-mono whitespace-nowrap">
                      {formatTimestamp(entry.timestamp)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${levelColour[entry.level] || levelColour.DEBUG}`}>
                        {entry.level}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 font-mono hidden sm:table-cell">
                      {entry.source}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      <div className="flex items-center gap-1.5">
                        {entry.detail && (
                          <svg
                            className={`w-3 h-3 shrink-0 text-gray-400 transition-transform ${expanded === i ? "rotate-180" : ""}`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                          </svg>
                        )}
                        <span className="truncate max-w-xs lg:max-w-md">{entry.message}</span>
                      </div>
                    </td>
                  </tr>

                  {expanded === i && entry.detail && (
                    <tr>
                      <td colSpan={4} className="px-4 py-3 bg-gray-50 dark:bg-gray-900">
                        <pre className="text-xs whitespace-pre-wrap font-mono max-h-64 overflow-auto">
                          {formatJson(buildDetailObject(entry))}
                        </pre>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Previous
          </button>

          <span className="text-sm text-gray-500 dark:text-gray-400">
            Page {page} of {totalPages}
          </span>

          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
