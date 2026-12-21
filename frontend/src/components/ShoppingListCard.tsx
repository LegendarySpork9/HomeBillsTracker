import { type ReactNode } from "react";
import { Link } from "react-router-dom";

import type { ShoppingListResponse } from "../types/api";

interface StatusConfigEntry {
  badge: string;
  border: string;
  icon: ReactNode;
}

const statusConfig: Record<string, StatusConfigEntry> = {
  draft: {
    badge: "bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300",
    border: "border-l-gray-400 dark:border-l-gray-500",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
      </svg>
    ),
  },
  active: {
    badge: "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300",
    border: "border-l-blue-500 dark:border-l-blue-400",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
      </svg>
    ),
  },
  purchased: {
    badge: "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300",
    border: "border-l-green-500 dark:border-l-green-400",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  archived: {
    badge: "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300",
    border: "border-l-yellow-500 dark:border-l-yellow-400",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
      </svg>
    ),
  },
};

interface ShoppingListCardProps {
  list: ShoppingListResponse;
}

export default function ShoppingListCard({ list }: ShoppingListCardProps) {
  const config = statusConfig[list.status] || statusConfig.draft;

  return (
    <Link
      to={`/shopping/${list.id}`}
      className={`block bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 border-l-4 ${config.border} rounded-lg hover:border-indigo-300 dark:hover:border-indigo-600 transition-colors duration-200 group`}
      data-testid="shopping-list-card"
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="text-gray-400 dark:text-gray-500 flex-shrink-0">
              {config.icon}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white truncate">
                {list.name}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {list.store_name}
              </p>
            </div>
          </div>
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium flex-shrink-0 ${config.badge}`}>
            {list.status}
          </span>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-700/50">
          <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
              </svg>
              {list.item_count} item{list.item_count !== 1 ? "s" : ""}
            </span>
            <span className="text-xs text-gray-400 dark:text-gray-500">
              {list.created_by_username}
            </span>
          </div>
          {list.estimated_total != null && (
            <span className="text-base font-semibold text-gray-900 dark:text-white">
              {Number(list.estimated_total).toFixed(2)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
