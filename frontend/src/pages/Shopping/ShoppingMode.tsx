import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import api from "../../api/client";
import { useToast } from "../../hooks/useToast";
import { cacheListData, getCachedList, queueCheckChange, flushQueue } from "../../utils/offlineStorage";
import type { ShoppingListDetail, ShoppingListItemResponse } from "../../types/api";

export default function ShoppingMode() {
  const { id } = useParams<{ id: string }>();
  const [list, setList] = useState<ShoppingListDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const fetchList = useCallback(async () => {
    try {
      const res = await api.get<ShoppingListDetail>(`/shopping-lists/${id}`);
      setList(res.data);
      await cacheListData(id!, res.data);
    } catch {
      const cached = await getCachedList(id!);

      if (cached) {
        setList(cached as unknown as ShoppingListDetail);
        addToast("Using cached data (offline)", "info");
      } else {
        addToast("Failed to load list", "error");
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchList(); }, [fetchList]);

  useEffect(() => {
    const requestWakeLock = async () => {
      try {
        if ("wakeLock" in navigator) {
          wakeLockRef.current = await navigator.wakeLock.request("screen");
        }
      } catch { /* Wake lock not available */ }
    };

    requestWakeLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        requestWakeLock();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);

      if (wakeLockRef.current) {
        wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const goOnline = async () => {
      setIsOnline(true);

      try {
        await flushQueue(id!);
        await fetchList();
        addToast("Back online, synced", "success");
      } catch {
        addToast("Sync failed", "error");
      }
    };

    const goOffline = () => {
      setIsOnline(false);
      addToast("You are offline", "info");
    };

    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);

    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, [id, fetchList]);

  const handleCheck = async (itemId: number, currentState: boolean) => {
    setList((prev) => {
      if (!prev) return prev;

      return {
        ...prev,
        items: prev.items.map((item) =>
          item.id === itemId ? { ...item, checked_off: !currentState } : item
        ),
      };
    });

    if (isOnline) {
      try {
        await api.patch(`/shopping-lists/${id}/items/${itemId}`, { checked_off: !currentState });
      } catch {
        addToast("Failed to sync", "error");
      }
    } else {
      await queueCheckChange(id!, itemId, !currentState);
    }
  };

  const handleExit = () => {
    navigate(`/shopping/${id}`);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-white dark:bg-gray-900 flex items-center justify-center z-50">
        <p className="text-gray-500 dark:text-gray-400">Loading...</p>
      </div>
    );
  }

  if (!list) {
    return (
      <div className="fixed inset-0 bg-white dark:bg-gray-900 flex items-center justify-center z-50">
        <p className="text-gray-500 dark:text-gray-400">List not found</p>
      </div>
    );
  }

  const uncheckedItems = list.items.filter((i) => !i.checked_off);
  const checkedItems = list.items.filter((i) => i.checked_off);

  const uncheckedTotal = uncheckedItems.reduce(
    (sum, i) => sum + (i.estimated_price ? Number(i.estimated_price) : 0), 0
  );
  const checkedTotal = checkedItems.reduce(
    (sum, i) => sum + (i.estimated_price ? Number(i.estimated_price) : 0), 0
  );

  const groupByCategory = (items: ShoppingListItemResponse[]) => {
    const groups: Record<string, ShoppingListItemResponse[]> = {};

    items.forEach((item) => {
      const key = item.category_name || "Uncategorised";

      if (!groups[key]) groups[key] = [];

      groups[key].push(item);
    });

    return groups;
  };

  const renderItem = (item: ShoppingListItemResponse) => (
    <button
      key={item.id}
      onClick={() => handleCheck(item.id, item.checked_off)}
      className={`w-full flex items-center gap-3 px-4 py-3 min-h-[48px] text-left transition-colors ${
        item.checked_off
          ? "bg-gray-50 dark:bg-gray-800/50"
          : "bg-white dark:bg-gray-800 active:bg-indigo-50 dark:active:bg-indigo-900/20"
      }`}
    >
      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
        item.checked_off
          ? "bg-green-500 border-green-500 text-white"
          : "border-gray-300 dark:border-gray-600"
      }`}>
        {item.checked_off && (
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>

      <span className={`flex-1 text-base ${
        item.checked_off
          ? "line-through text-gray-400 dark:text-gray-500"
          : "text-gray-900 dark:text-white"
      }`}>
        {item.product_name}
      </span>

      <span className="text-sm text-gray-500 dark:text-gray-400">
        x{item.quantity}
      </span>

      {item.estimated_price != null && (
        <span className="text-sm text-gray-500 dark:text-gray-400 w-16 text-right">
          {Number(item.estimated_price).toFixed(2)}
        </span>
      )}
    </button>
  );

  const renderGroupedItems = (items: ShoppingListItemResponse[]) => {
    if (list.list_organisation === "grouped_by_category") {
      const groups = groupByCategory(items);

      return Object.entries(groups).map(([category, groupItems]) => (
        <div key={category}>
          <div className="px-4 py-2 bg-gray-100 dark:bg-gray-800">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              {category}
            </span>
          </div>
          <div className="divide-y divide-gray-100 dark:divide-gray-700/50">
            {groupItems.map(renderItem)}
          </div>
        </div>
      ));
    }

    return (
      <div className="divide-y divide-gray-100 dark:divide-gray-700/50">
        {items.map(renderItem)}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-gray-50 dark:bg-gray-900 z-50 flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
        <button
          onClick={handleExit}
          className="text-sm text-indigo-600 dark:text-indigo-400 font-medium"
        >
          &larr; Exit
        </button>
        <h1 className="text-sm font-semibold text-gray-900 dark:text-white truncate mx-4">
          {list.name}
        </h1>
        <div className="flex items-center gap-2">
          {!isOnline && (
            <span className="text-xs text-orange-500 font-medium">Offline</span>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {uncheckedItems.length > 0 && renderGroupedItems(uncheckedItems)}

        {checkedItems.length > 0 && (
          <div className="mt-2">
            <div className="px-4 py-2 bg-gray-100 dark:bg-gray-800">
              <span className="text-xs font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider">
                Done ({checkedItems.length})
              </span>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-700/50">
              {checkedItems.map(renderItem)}
            </div>
          </div>
        )}
      </div>

      <div className="flex-shrink-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-4 py-3">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600 dark:text-gray-400">
            Remaining ({uncheckedItems.length})
          </span>
          <span className="font-medium text-gray-900 dark:text-white">
            {uncheckedTotal.toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between text-sm mt-1">
          <span className="text-green-600 dark:text-green-400">
            Done ({checkedItems.length})
          </span>
          <span className="font-medium text-green-600 dark:text-green-400">
            {checkedTotal.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}
