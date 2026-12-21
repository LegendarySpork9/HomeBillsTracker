import type { WizardData } from "./WizardLayout";

interface Currency {
  code: string;
  label: string;
}

const CURRENCIES: Currency[] = [
  { code: "GBP", label: "British Pound (GBP)" },
  { code: "USD", label: "US Dollar (USD)" },
  { code: "EUR", label: "Euro (EUR)" },
  { code: "CAD", label: "Canadian Dollar (CAD)" },
  { code: "AUD", label: "Australian Dollar (AUD)" },
];

interface CurrencySelectProps {
  data: WizardData;
  update: (fields: Partial<WizardData>) => void;
}

export default function CurrencySelect({ data, update }: CurrencySelectProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-gray-900 dark:text-white">Select Currency</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Choose the currency for all prices and bills.
      </p>

      <div className="space-y-2">
        {CURRENCIES.map((c) => (
          <label
            key={c.code}
            className={`flex items-center p-3 rounded-lg border cursor-pointer transition-colors ${
              data.currency === c.code
                ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30"
                : "border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700"
            }`}
          >
            <input
              type="radio"
              name="currency"
              value={c.code}
              checked={data.currency === c.code}
              onChange={(e) => update({ currency: e.target.value })}
              className="text-indigo-600 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600"
            />
            <span className="ml-3 text-sm text-gray-700 dark:text-gray-300">{c.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
