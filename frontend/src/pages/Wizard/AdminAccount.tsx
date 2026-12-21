import type { WizardData } from "./WizardLayout";

interface AdminAccountProps {
  data: WizardData;
  update: (fields: Partial<WizardData>) => void;
}

export default function AdminAccount({ data, update }: AdminAccountProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-gray-900 dark:text-white">Create Admin Account</h2>

      <div>
        <label htmlFor="admin_username" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Username
        </label>
        <input
          id="admin_username"
          type="text"
          required
          value={data.admin_username}
          onChange={(e) => update({ admin_username: e.target.value })}
          className="block w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
        />
      </div>

      <div>
        <label htmlFor="admin_password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Password
        </label>
        <input
          id="admin_password"
          type="password"
          required
          value={data.admin_password}
          onChange={(e) => update({ admin_password: e.target.value })}
          className="block w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
        />
      </div>
    </div>
  );
}
