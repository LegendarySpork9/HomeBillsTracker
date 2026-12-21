import type { WizardData } from "./WizardLayout";

const PROPERTY_TYPES = ["house", "flat", "bungalow", "maisonette", "other"];

interface PropertySetupProps {
  data: WizardData;
  update: (fields: Partial<WizardData>) => void;
}

export default function PropertySetup({ data, update }: PropertySetupProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-gray-900 dark:text-white">Property Setup</h2>

      <div>
        <label htmlFor="property_name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Property Name
        </label>
        <input
          id="property_name"
          type="text"
          required
          value={data.property_name}
          onChange={(e) => update({ property_name: e.target.value })}
          placeholder="e.g. 42 Oak Street"
          className="block w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
        />
      </div>

      <div>
        <label htmlFor="property_type" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Property Type
        </label>
        <select
          id="property_type"
          value={data.property_type}
          onChange={(e) => update({ property_type: e.target.value })}
          className="block w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
        >
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
