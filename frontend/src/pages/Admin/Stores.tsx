import { useEffect, useState } from "react";
import type { AxiosError } from "axios";

import api from "../../api/client";
import { useToast } from "../../hooks/useToast";
import type { StoreResponse } from "../../types/api";

export default function Stores() {
  const [stores, setStores] = useState<StoreResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<StoreResponse | null>(null);
  const { addToast } = useToast();

  const fetchStores = () => {
    api.get<StoreResponse[]>("/stores?include_inactive=true")
      .then((res) => setStores(res.data))
      .catch(() => addToast("Failed to load stores", "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchStores(); }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();

    if (!newName.trim()) return;

    api.post("/stores", { name: newName.trim() })
      .then(() => {
        setNewName("");
        addToast("Store created", "success");
        fetchStores();
      })
      .catch((err: AxiosError<{ detail?: string }>) => addToast(err.response?.data?.detail || "Failed to create store", "error"));
  };

  const handleUpdate = (id: number) => {
    if (!editName.trim()) return;

    api.patch(`/stores/${id}`, { name: editName.trim() })
      .then(() => {
        setEditingId(null);
        addToast("Store updated", "success");
        fetchStores();
      })
      .catch((err: AxiosError<{ detail?: string }>) => addToast(err.response?.data?.detail || "Failed to update store", "error"));
  };

  const handleToggleActive = (store: StoreResponse) => {
    api.patch(`/stores/${store.id}`, { is_active: !store.is_active })
      .then(() => {
        addToast(`Store ${store.is_active ? "deactivated" : "activated"}`, "success");
        fetchStores();
      })
      .catch((err: AxiosError<{ detail?: string }>) => addToast(err.response?.data?.detail || "Failed to update store", "error"));
  };

  const handleDelete = () => {
    if (!deleteTarget) return;

    api.delete(`/stores/${deleteTarget.id}`)
      .then(() => {
        setDeleteTarget(null);
        addToast("Store deleted", "success");
        fetchStores();
      })
      .catch((err: AxiosError<{ detail?: string }>) => {
        setDeleteTarget(null);
        addToast(err.response?.data?.detail || "Failed to delete store", "error");
      });
  };

  if (loading) {
    return <p className="text-gray-500 dark:text-gray-400">Loading stores...</p>;
  }

  return (
    <div>
      <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Stores</h2>

      <form onSubmit={handleCreate} className="flex gap-2 mb-6">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New store name"
          className="flex-1 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          Add Store
        </button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left table-fixed">
          <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase border-b border-gray-200 dark:border-gray-700">
            <tr>
              <th className="px-4 py-3 w-2/5">Name</th>
              <th className="px-4 py-3 w-1/6">Pre-seeded</th>
              <th className="px-4 py-3 w-1/6">Status</th>
              <th className="px-4 py-3 w-1/4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {stores.map((store) => (
              <tr key={store.id} className="text-gray-900 dark:text-gray-100">
                <td className="px-4 py-3">
                  {editingId === store.id ? (
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-2 py-1 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleUpdate(store.id);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      autoFocus
                    />
                  ) : (
                    <span className="truncate">{store.name}</span>
                  )}
                </td>
                <td className="px-4 py-3">{store.is_preseeded ? "Yes" : "No"}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                    store.is_active
                      ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300"
                      : "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300"
                  }`}>
                    {store.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    {editingId === store.id ? (
                      <>
                        <button
                          onClick={() => handleUpdate(store.id)}
                          className="p-1.5 rounded hover:bg-green-50 dark:hover:bg-green-900/20 text-gray-500 dark:text-gray-400 hover:text-green-600 dark:hover:text-green-400 transition-colors"
                          title="Save"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                          title="Cancel"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </>
                    ) : (
                      <>
                        {!store.is_preseeded && (
                          <button
                            onClick={() => { setEditingId(store.id); setEditName(store.name); }}
                            className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                            title="Edit"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </button>
                        )}
                        {store.is_active ? (
                          <button
                            onClick={() => handleToggleActive(store)}
                            className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                            title="Deactivate"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleToggleActive(store)}
                            className="p-1.5 rounded hover:bg-green-50 dark:hover:bg-green-900/20 text-gray-500 dark:text-gray-400 hover:text-green-600 dark:hover:text-green-400 transition-colors"
                            title="Activate"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          </button>
                        )}
                        {!store.is_preseeded && (
                          <button
                            onClick={() => setDeleteTarget(store)}
                            className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                            title="Delete"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" data-testid="delete-modal">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-sm mx-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Delete Store
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
              Are you sure you want to delete <span className="font-medium text-gray-900 dark:text-white">{deleteTarget.name}</span>? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
