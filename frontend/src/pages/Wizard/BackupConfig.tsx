import type { WizardData } from "./WizardLayout";

interface BackupConfigProps {
  data: WizardData;
  update: (fields: Partial<WizardData>) => void;
}

export default function BackupConfig({ data, update }: BackupConfigProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-gray-900 dark:text-white">Backup Configuration</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Backups run automatically on Wednesday and Sunday at midnight.
      </p>

      <div>
        <label htmlFor="backup_location" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Backup Location
        </label>
        <input
          id="backup_location"
          type="text"
          value={data.backup_location}
          onChange={(e) => update({ backup_location: e.target.value })}
          className="block w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
        />
        <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
          Directory path on the server where backups will be stored.
        </p>
      </div>
    </div>
  );
}
