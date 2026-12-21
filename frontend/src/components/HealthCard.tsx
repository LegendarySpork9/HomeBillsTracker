import { useEffect, useState } from "react";

import api from "../api/client";
import type { HealthResponse } from "../types/api";

interface StatusBadgeProps {
  ok: boolean | null;
  label: string;
}

function StatusBadge({ ok, label }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        ok ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
      }`}
    >
      {label}
    </span>
  );
}

export default function HealthCard() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<HealthResponse>("/health")
      .then((res) => setHealth(res.data))
      .catch(() => setError("Failed to load health data"));
  }, []);

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-4">
        <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
      </div>
    );
  }

  if (!health) {
    return (
      <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 animate-pulse">
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-3" />
        <div className="space-y-2">
          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6" data-testid="health-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">System Health</h3>
        <StatusBadge
          ok={health.status === "healthy"}
          label={health.status}
        />
      </div>

      <dl className="space-y-3">
        <div className="flex justify-between text-sm">
          <dt className="text-gray-500 dark:text-gray-400">Database</dt>
          <dd>
            <StatusBadge
              ok={health.database.connected}
              label={health.database.connected ? `Connected (${health.database.mode})` : "Disconnected"}
            />
          </dd>
        </div>

        <div className="flex justify-between text-sm">
          <dt className="text-gray-500 dark:text-gray-400">Disk Space</dt>
          <dd className="text-gray-900 dark:text-gray-100">
            {health.disk.free_gb} GB free of {health.disk.total_gb} GB
          </dd>
        </div>

        <div className="flex justify-between text-sm">
          <dt className="text-gray-500 dark:text-gray-400">Last Backup</dt>
          <dd>
            {health.backup.last_run ? (
              <StatusBadge
                ok={health.backup.success}
                label={new Date(health.backup.last_run).toLocaleDateString()}
              />
            ) : (
              <span className="text-gray-400 dark:text-gray-500 text-xs">No backups yet</span>
            )}
          </dd>
        </div>

        <div className="flex justify-between text-sm">
          <dt className="text-gray-500 dark:text-gray-400">Vault</dt>
          <dd>
            <StatusBadge
              ok={health.vault.connected && health.vault.authenticated}
              label={
                health.vault.connected
                  ? health.vault.authenticated
                    ? "Connected"
                    : "Auth failed"
                  : "Disconnected"
              }
            />
          </dd>
        </div>
      </dl>
    </div>
  );
}
