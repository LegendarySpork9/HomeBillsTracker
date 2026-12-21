import type { BillTypeResponse } from "../../types/api";
import type { WizardData } from "./WizardLayout";

interface BillTypeSelectProps {
  data: WizardData;
  update: (fields: Partial<WizardData>) => void;
  billTypes: BillTypeResponse[];
}

export default function BillTypeSelect({ data, update, billTypes }: BillTypeSelectProps) {
  const toggle = (id: number) => {
    const ids = data.selected_bill_type_ids.includes(id)
      ? data.selected_bill_type_ids.filter((i) => i !== id)
      : [...data.selected_bill_type_ids, id];
    update({ selected_bill_type_ids: ids });
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-gray-900 dark:text-white">Select Bill Types</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Choose which types of bills apply to your property.
      </p>

      <div className="grid grid-cols-2 gap-2">
        {billTypes.map((bt, i) => {
          const selected = data.selected_bill_type_ids.includes(bt.id);
          const isLast = i === billTypes.length - 1 && billTypes.length % 2 !== 0;
          return (
            <button
              key={bt.id}
              type="button"
              onClick={() => toggle(bt.id)}
              className={`flex items-center justify-center gap-1.5 w-full px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                isLast ? "col-span-2" : ""
              } ${
                selected
                  ? "bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700"
                  : "bg-transparent text-gray-600 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
              }`}
            >
              {selected && (
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
              {bt.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
