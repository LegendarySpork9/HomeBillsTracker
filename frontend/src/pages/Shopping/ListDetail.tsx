import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import api from "../../api/client";
import ProductSearch from "../../components/ProductSearch";
import { useToast } from "../../hooks/useToast";
import type { ProductResponse, ShoppingListDetail as ShoppingListDetailType, ShoppingListItemResponse } from "../../types/api";

export default function ListDetail() {
  const { id } = useParams<{ id: string }>();
  const [list, setList] = useState<ShoppingListDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const fetchList = () => {
    api.get<ShoppingListDetailType>(`/shopping-lists/${id}`)
      .then((res) => setList(res.data))
      .catch(() => addToast("Failed to load list", "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchList(); }, [id]);

  const handleAddProduct = (product: ProductResponse) => {
    api.post(`/shopping-lists/${id}/items`, { product_id: product.id, quantity: 1 })
      .then(() => {
        addToast("Item added", "success");
        fetchList();
      })
      .catch((err) => addToast(err.response?.data?.detail || "Failed to add item", "error"));
  };

  const handleUpdateQuantity = (itemId: number, quantity: number) => {
    if (quantity < 1) return;

    api.patch(`/shopping-lists/${id}/items/${itemId}`, { quantity })
      .then(() => fetchList())
      .catch((err) => addToast(err.response?.data?.detail || "Failed to update item", "error"));
  };

  const handleToggleCheck = (itemId: number, currentState: boolean) => {
    api.patch(`/shopping-lists/${id}/items/${itemId}`, { checked_off: !currentState })
      .then(() => fetchList())
      .catch((err) => addToast(err.response?.data?.detail || "Failed to update item", "error"));
  };

  const handleRemoveItem = (itemId: number) => {
    api.delete(`/shopping-lists/${id}/items/${itemId}`)
      .then(() => {
        addToast("Item removed", "success");
        fetchList();
      })
      .catch((err) => addToast(err.response?.data?.detail || "Failed to remove item", "error"));
  };

  const handleTransition = (action: string) => {
    api.post(`/shopping-lists/${id}/${action}`)
      .then((res) => {
        addToast(`List ${res.data.status}`, "success");
        fetchList();
      })
      .catch((err) => addToast(err.response?.data?.detail || "Failed to update list", "error"));
  };

  const handleDelete = () => {
    api.delete(`/shopping-lists/${id}`)
      .then(() => {
        addToast("List deleted", "success");
        navigate("/shopping");
      })
      .catch((err) => addToast(err.response?.data?.detail || "Failed to delete list", "error"));
  };

  const handleOrganisationChange = (org: string) => {
    api.patch(`/shopping-lists/${id}`, { list_organisation: org })
      .then(() => fetchList())
      .catch((err) => addToast(err.response?.data?.detail || "Failed to update", "error"));
  };

  if (loading) {
    return <p className="text-gray-500 dark:text-gray-400">Loading...</p>;
  }

  if (!list) {
    return <p className="text-gray-500 dark:text-gray-400">List not found</p>;
  }

  const uncheckedItems = list.items.filter((i) => !i.checked_off);
  const checkedItems = list.items.filter((i) => i.checked_off);
  const canEdit = list.status === "draft" || list.status === "active";

  const groupByCategory = (items: ShoppingListItemResponse[]) => {
    const groups: Record<string, ShoppingListItemResponse[]> = {};

    items.forEach((item) => {
      const key = item.category_name || "Uncategorised";

      if (!groups[key]) groups[key] = [];

      groups[key].push(item);
    });

    return groups;
  };

  const renderItems = (items: ShoppingListItemResponse[]) => {
    if (list.list_organisation === "grouped_by_category") {
      const groups = groupByCategory(items);

      return Object.entries(groups).map(([category, groupItems]) => (
        <div key={category} className="mb-4">
          <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 px-1">
            {category}
          </h3>
          {groupItems.map((item) => renderItemRow(item))}
        </div>
      ));
    }

    return items.map((item) => renderItemRow(item));
  };

  const renderItemRow = (item: ShoppingListItemResponse) => (
    <div
      key={item.id}
      className={`flex items-center gap-3 px-3 py-2 rounded-lg mb-1 ${
        item.checked_off
          ? "bg-gray-50 dark:bg-gray-800/50"
          : "bg-white dark:bg-gray-800"
      }`}
    >
      <button
        onClick={() => handleToggleCheck(item.id, item.checked_off)}
        className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
          item.checked_off
            ? "bg-indigo-600 border-indigo-600 text-white"
            : "border-gray-300 dark:border-gray-600"
        }`}
      >
        {item.checked_off && (
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>

      <div className="flex-1 min-w-0">
        <span className={`text-sm ${item.checked_off ? "line-through text-gray-400 dark:text-gray-500" : "text-gray-900 dark:text-white"}`}>
          {item.product_name}
        </span>
      </div>

      <div className="flex items-center gap-2">
        {canEdit && (
          <>
            <button
              onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
              className="w-6 h-6 rounded bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs flex items-center justify-center"
              disabled={item.quantity <= 1}
            >
              -
            </button>
            <span className="text-sm text-gray-700 dark:text-gray-300 w-6 text-center">{item.quantity}</span>
            <button
              onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
              className="w-6 h-6 rounded bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs flex items-center justify-center"
            >
              +
            </button>
          </>
        )}

        {item.estimated_price != null && (
          <span className="text-xs text-gray-500 dark:text-gray-400 w-14 text-right">
            {Number(item.estimated_price).toFixed(2)}
          </span>
        )}

        {canEdit && (
          <button
            onClick={() => handleRemoveItem(item.id)}
            className="text-red-500 hover:text-red-700 text-xs ml-1"
          >
            &times;
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{list.name}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {list.store_name} &middot; {list.status} &middot; {list.items.length} items
          </p>
        </div>

        {list.status === "active" && (
          <Link
            to={`/shopping/${id}/shop`}
            className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
          >
            Start Shopping
          </Link>
        )}
      </div>

      <div className="flex items-center gap-2 mb-4">
        <label className="text-xs text-gray-500 dark:text-gray-400">Organisation:</label>
        <select
          value={list.list_organisation}
          onChange={(e) => handleOrganisationChange(e.target.value)}
          className="rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-2 py-1 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          disabled={!canEdit}
        >
          <option value="grouped_by_category">Grouped by category</option>
          <option value="manual">Manual order</option>
          <option value="ungrouped">Ungrouped</option>
        </select>
      </div>

      {canEdit && (
        <div className="mb-4">
          <ProductSearch storeId={list.store_id} onSelect={handleAddProduct} placeholder="Add a product..." />
        </div>
      )}

      <div className="mb-4">
        {uncheckedItems.length > 0 && renderItems(uncheckedItems)}

        {checkedItems.length > 0 && (
          <div className="mt-4">
            <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 px-1">
              Done ({checkedItems.length})
            </h3>
            {checkedItems.map((item) => renderItemRow(item))}
          </div>
        )}

        {list.items.length === 0 && (
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">
            No items yet. Search for products above to add them.
          </p>
        )}
      </div>

      {list.estimated_total != null && (
        <div className="border-t border-gray-200 dark:border-gray-700 pt-3 mb-4">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Estimated total</span>
            <span className="font-semibold text-gray-900 dark:text-white">
              {Number(list.estimated_total).toFixed(2)}
            </span>
          </div>
        </div>
      )}

      <div className="flex gap-2 flex-wrap">
        {list.status === "draft" && (
          <>
            <button onClick={() => handleTransition("activate")} className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors">
              Activate
            </button>
            <button onClick={handleDelete} className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors">
              Delete
            </button>
          </>
        )}
        {list.status === "active" && (
          <button onClick={() => handleTransition("complete")} className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors">
            Mark as Purchased
          </button>
        )}
        {list.status === "purchased" && (
          <button onClick={() => handleTransition("archive")} className="px-3 py-1.5 bg-yellow-600 text-white text-sm rounded-lg hover:bg-yellow-700 transition-colors">
            Archive
          </button>
        )}
      </div>
    </div>
  );
}
