interface PulseProps {
  className?: string;
}

function Pulse({ className = "" }: PulseProps) {
  return (
    <div
      className={`rounded bg-gray-200 dark:bg-gray-700 animate-pulse ${className}`}
    />
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex gap-6">
        <Pulse className="h-3 w-16" />
        <Pulse className="h-3 w-12" />
        <Pulse className="h-3 w-12" />
        <Pulse className="h-3 w-20" />
        <Pulse className="h-3 w-48 flex-1" />
      </div>

      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 last:border-b-0 flex gap-6"
        >
          <Pulse className="h-4 w-24" />
          <Pulse className="h-4 w-12 rounded-full" />
          <Pulse className="h-4 w-16" />
          <Pulse className="h-4 w-14" />
          <Pulse className="h-4 flex-1" />
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="rounded-xl bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700 p-6 space-y-4">
      <Pulse className="h-5 w-40" />

      <div className="space-y-2">
        <Pulse className="h-4 w-full" />
        <Pulse className="h-4 w-3/4" />
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center justify-between">
          <Pulse className="h-4 w-48" />
          <Pulse className="h-4 w-12" />
        </div>
      ))}
    </div>
  );
}
