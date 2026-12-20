import { useEffect, useState } from "react";

import api from "../../api/client";
import { useToast } from "../../hooks/useToast";
import { ListSkeleton } from "../../components/LoadingSkeleton";

export default function Settings() {
  const [settings, setSettings] = useState([]);
  const [billTypes, setBillTypes] = useState([]);
  const [editing, setEditing] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    Promise.all([
      api.get("/settings"),
      api.get("/settings/bill-types/all"),
    ])
      .then(([settingsRes, billTypesRes]) => {
        setSettings(settingsRes.data);
        setBillTypes(billTypesRes.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleBillType = async (bt) => {
    const updated = !bt.is_enabled;

    try {
      await api.patch(`/settings/bill-types/${bt.id}`, { is_enabled: updated });
      setBillTypes((prev) =>
        prev.map((b) => (b.id === bt.id ? { ...b, is_enabled: updated } : b)),
      );
      addToast(`${bt.name} ${updated ? "enabled" : "disabled"}`, "success");
    }

    catch (err) {
      addToast(err.response?.data?.detail || "Failed to update bill type", "error");
    }
  };

  const startEdit = (setting) => {
    setEditing(setting.key);
    setEditValue(setting.value);
  };

  const save = async (key) => {
    setSaving(true);

    try {
      await api.put(`/settings/${key}`, { value: editValue });
      setSettings((prev) =>
        prev.map((s) => (s.key === key ? { ...s, value: editValue } : s)),
      );
      setEditing(null);
      addToast("Setting saved", "success");
    }

    catch (err) {
      addToast(err.response?.data?.detail || "Failed to save setting", "error");
    }

    finally {
      setSaving(false);
    }
  };

  const displayName = (key) =>
    key
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div>
      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Site Settings</h3>

      {loading ? (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
          <ListSkeleton rows={3} />
        </div>
      ) : (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg divide-y divide-gray-200 dark:divide-gray-700">
        {settings.map((s) => (
          <div key={s.key} className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-white">{displayName(s.key)}</p>
              {editing === s.key ? (
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                    autoFocus
                  />
                  <button
                    onClick={() => save(s.key)}
                    disabled={saving}
                    className="px-3 py-1 bg-green-600 text-white text-xs font-medium rounded-lg hover:bg-green-700 disabled:opacity-50"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditing(null)}
                    className="px-3 py-1 text-gray-600 dark:text-gray-400 text-xs hover:text-gray-900 dark:hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">{s.value || "(empty)"}</p>
              )}
            </div>
            {editing !== s.key && (
              <button
                onClick={() => startEdit(s)}
                className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
              >
                Edit
              </button>
            )}
          </div>
        ))}

        {settings.length === 0 && (
          <div className="p-4 text-sm text-gray-500 dark:text-gray-400">No settings configured.</div>
        )}
      </div>
      )}

      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4 mt-8">Bill Types</h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
        Enable or disable bill types. Enabled types will appear in the Bills section.
      </p>

      {loading ? (
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="h-9 w-24 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse" />
          ))}
        </div>
      ) : (
      <div className="flex flex-wrap gap-2">
        {billTypes.map((bt) => (
          <button
            key={bt.id}
            type="button"
            onClick={() => toggleBillType(bt)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
              bt.is_enabled
                ? "bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700"
                : "bg-transparent text-gray-600 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
            }`}
          >
            {bt.is_enabled && (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
            {bt.name}
          </button>
        ))}
      </div>
      )}
    </div>
  );
}
