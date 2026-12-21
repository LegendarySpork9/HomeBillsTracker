import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import api from "../../api/client";
import { useToast } from "../../hooks/useToast";
import type { FavouriteResponse, ShoppingListResponse, StoreResponse } from "../../types/api";

export default function NewList() {
  const [stores, setStores] = useState<StoreResponse[]>([]);
  const [name, setName] = useState("");
  const [storeId, setStoreId] = useState("");
  const [organisation, setOrganisation] = useState("grouped_by_category");
  const [previousLists, setPreviousLists] = useState<ShoppingListResponse[]>([]);
  const [favourites, setFavourites] = useState<FavouriteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { addToast } = useToast();

  useEffect(() => {
    Promise.all([
      api.get<StoreResponse[]>("/stores"),
      api.get<ShoppingListResponse[]>("/shopping-lists"),
      api.get<FavouriteResponse[]>("/favourites"),
    ])
      .then(([storesRes, listsRes, favsRes]) => {
        setStores(storesRes.data);
        setPreviousLists(listsRes.data);
        setFavourites(favsRes.data);
      })
      .catch(() => addToast("Failed to load data", "error"))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !storeId) return;

    api.post("/shopping-lists", {
      name: name.trim(),
      store_id: parseInt(storeId, 10),
      list_organisation: organisation,
    })
      .then((res) => {
        addToast("List created", "success");
        navigate(`/shopping/${res.data.id}`);
      })
      .catch((err) => addToast(err.response?.data?.detail || "Failed to create list", "error"));
  };

  const handleFromFavourites = () => {
    if (!name.trim() || !storeId) {
      addToast("Please enter a name and select a store first", "error");
      return;
    }

    api.post("/shopping-lists/from-favourites", {
      name: name.trim(),
      store_id: parseInt(storeId, 10),
      list_organisation: organisation,
    })
      .then((res) => {
        addToast("List created from favourites", "success");
        navigate(`/shopping/${res.data.id}`);
      })
      .catch((err) => addToast(err.response?.data?.detail || "No favourites found for this store", "error"));
  };

  const handleRepeatLast = (listId: number) => {
    api.post(`/shopping-lists/${listId}/clone`)
      .then((res) => {
        addToast("List cloned", "success");
        navigate(`/shopping/${res.data.id}`);
      })
      .catch((err) => addToast(err.response?.data?.detail || "Failed to clone list", "error"));
  };

  if (loading) {
    return <p className="text-gray-500 dark:text-gray-400">Loading...</p>;
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">New Shopping List</h1>

      <form onSubmit={handleCreate} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            List Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Weekly shop"
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Store
          </label>
          <select
            value={storeId}
            onChange={(e) => setStoreId(e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          >
            <option value="">Select a store</option>
            {stores.map((store) => (
              <option key={store.id} value={store.id}>{store.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Organisation
          </label>
          <select
            value={organisation}
            onChange={(e) => setOrganisation(e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="grouped_by_category">Grouped by category</option>
            <option value="manual">Manual order</option>
            <option value="ungrouped">Ungrouped</option>
          </select>
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="submit"
            className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Create Empty List
          </button>
          <button
            type="button"
            onClick={handleFromFavourites}
            disabled={!storeId || !favourites.some((f) => f.store_name === stores.find((s) => s.id === parseInt(storeId, 10))?.name)}
            className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title={!storeId ? "Select a store first" : "No favourites for this store"}
          >
            Build from My Regulars
          </button>
        </div>
      </form>

      {previousLists.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Repeat a Previous Shop</h2>
          <div className="space-y-2">
            {previousLists.slice(0, 5).map((list) => (
              <div
                key={list.id}
                className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{list.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {list.store_name} &middot; {list.item_count} items
                  </p>
                </div>
                <button
                  onClick={() => handleRepeatLast(list.id)}
                  className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Clone
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
