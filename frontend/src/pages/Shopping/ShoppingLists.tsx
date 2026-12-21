import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import api from "../../api/client";
import ShoppingListCard from "../../components/ShoppingListCard";
import { useToast } from "../../hooks/useToast";
import type { ShoppingListResponse } from "../../types/api";

const STATUSES = ["all", "draft", "active", "purchased", "archived"];

export default function ShoppingLists() {
  const [lists, setLists] = useState<ShoppingListResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const { addToast } = useToast();

  const fetchLists = (status: string) => {
    setLoading(true);
    const params = status && status !== "all" ? `?list_status=${status}` : "";

    api.get<ShoppingListResponse[]>(`/shopping-lists${params}`)
      .then((res) => setLists(res.data))
      .catch(() => addToast("Failed to load shopping lists", "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchLists(activeTab); }, [activeTab]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Shopping Lists</h1>
        <Link
          to="/shopping/new"
          className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          New List
        </Link>
      </div>

      <div className="flex gap-1 mb-6 border-b border-gray-200 dark:border-gray-700">
        {STATUSES.map((status) => (
          <button
            key={status}
            onClick={() => setActiveTab(status)}
            className={`px-4 py-2 text-sm font-medium capitalize transition-colors ${
              activeTab === status
                ? "text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-gray-500 dark:text-gray-400">Loading...</p>
      ) : lists.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400 mb-4">No shopping lists found</p>
          <Link
            to="/shopping/new"
            className="text-indigo-600 dark:text-indigo-400 hover:underline text-sm"
          >
            Create your first list
          </Link>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lists.map((list) => (
            <ShoppingListCard key={list.id} list={list} />
          ))}
        </div>
      )}
    </div>
  );
}
