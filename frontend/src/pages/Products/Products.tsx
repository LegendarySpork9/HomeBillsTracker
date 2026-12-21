import { useEffect, useState } from "react";

import api from "../../api/client";
import { useToast } from "../../hooks/useToast";
import type { CategoryResponse, ProductResponse, StoreResponse } from "../../types/api";

export default function Products() {
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [stores, setStores] = useState<StoreResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [storeFilter, setStoreFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [search, setSearch] = useState("");
  const { addToast } = useToast();

  useEffect(() => {
    Promise.all([api.get<StoreResponse[]>("/stores"), api.get<CategoryResponse[]>("/categories")])
      .then(([storesRes, catsRes]) => {
        setStores(storesRes.data);
        setCategories(catsRes.data);
      })
      .catch(() => addToast("Failed to load filters", "error"));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();

    if (storeFilter) params.set("store_id", storeFilter);
    if (categoryFilter) params.set("category_id", categoryFilter);
    if (search.trim()) params.set("search", search.trim());

    const queryStr = params.toString();

    api.get<ProductResponse[]>(`/products${queryStr ? `?${queryStr}` : ""}`)
      .then((res) => setProducts(res.data))
      .catch(() => addToast("Failed to load products", "error"))
      .finally(() => setLoading(false));
  }, [storeFilter, categoryFilter, search]);

  const handleToggleFavourite = (productId: number) => {
    api.post("/favourites", { product_id: productId })
      .then(() => addToast("Added to favourites", "success"))
      .catch((err) => {
        if (err.response?.status === 409) {
          addToast("Already a favourite", "info");
        } else {
          addToast("Failed to add favourite", "error");
        }
      });
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Products</h1>

      <div className="flex flex-col sm:flex-row gap-2 mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products..."
          className="flex-1 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <select
          value={storeFilter}
          onChange={(e) => setStoreFilter(e.target.value)}
          className="min-w-[10rem] rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All stores</option>
          {stores.map((store) => (
            <option key={store.id} value={store.id}>{store.name}</option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="min-w-[10rem] rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>{cat.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-gray-500 dark:text-gray-400">Loading...</p>
      ) : products.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400 text-center py-12">
          No products found
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3 hidden sm:table-cell">Store</th>
                <th className="px-4 py-3 hidden sm:table-cell">Category</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {products.map((product) => (
                <tr key={product.id} className="text-gray-900 dark:text-gray-100">
                  <td className="px-4 py-3 font-medium">{product.name}</td>
                  <td className="px-4 py-3">
                    {product.current_price != null
                      ? Number(product.current_price).toFixed(2)
                      : "-"}
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell text-gray-500 dark:text-gray-400">
                    {stores.find((s) => s.id === product.store_id)?.name || "-"}
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell text-gray-500 dark:text-gray-400">
                    {categories.find((c) => c.id === product.category_id)?.name || "-"}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleToggleFavourite(product.id)}
                      className="text-indigo-600 dark:text-indigo-400 text-sm hover:underline"
                    >
                      Favourite
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
