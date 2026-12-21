import type { BillTypeResponse, StoreResponse } from "../../types/api";
import type { WizardData } from "./WizardLayout";

interface SummaryProps {
  data: WizardData;
  stores: StoreResponse[];
  billTypes: BillTypeResponse[];
}

export default function Summary({ data, stores, billTypes }: SummaryProps) {
  const selectedStores = stores.filter((s) =>
    data.selected_store_ids.includes(s.id),
  );
  const selectedBillTypes = billTypes.filter((bt) =>
    data.selected_bill_type_ids.includes(bt.id),
  );

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-gray-900 dark:text-white">Summary</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Review your choices before completing setup.
      </p>

      <dl className="divide-y divide-gray-100 dark:divide-gray-700">
        <div className="py-2 flex justify-between text-sm">
          <dt className="text-gray-500 dark:text-gray-400">Admin Username</dt>
          <dd className="text-gray-900 dark:text-white font-medium">{data.admin_username}</dd>
        </div>
        <div className="py-2 flex justify-between text-sm">
          <dt className="text-gray-500 dark:text-gray-400">Property</dt>
          <dd className="text-gray-900 dark:text-gray-200">
            {data.property_name} ({data.property_type})
          </dd>
        </div>
        <div className="py-2 flex justify-between text-sm">
          <dt className="text-gray-500 dark:text-gray-400">Currency</dt>
          <dd className="text-gray-900 dark:text-gray-200">{data.currency}</dd>
        </div>
        <div className="py-2 text-sm">
          <dt className="text-gray-500 dark:text-gray-400 mb-1">Stores ({selectedStores.length})</dt>
          <dd className="flex flex-wrap gap-1">
            {selectedStores.map((s) => (
              <span
                key={s.id}
                className="inline-flex px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs rounded-full"
              >
                {s.name}
              </span>
            ))}
          </dd>
        </div>
        <div className="py-2 text-sm">
          <dt className="text-gray-500 dark:text-gray-400 mb-1">Bill Types ({selectedBillTypes.length})</dt>
          <dd className="flex flex-wrap gap-1">
            {selectedBillTypes.map((bt) => (
              <span
                key={bt.id}
                className="inline-flex px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs rounded-full"
              >
                {bt.name}
              </span>
            ))}
          </dd>
        </div>
        <div className="py-2 flex justify-between text-sm">
          <dt className="text-gray-500 dark:text-gray-400">Backup Location</dt>
          <dd className="text-gray-900 dark:text-gray-200 font-mono text-xs">{data.backup_location}</dd>
        </div>
      </dl>
    </div>
  );
}
