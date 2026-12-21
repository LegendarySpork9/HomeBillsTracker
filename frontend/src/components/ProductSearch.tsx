import { useEffect, useRef, useState } from "react";

import api from "../api/client";
import type { ProductResponse } from "../types/api";

interface ProductSearchProps {
  storeId: number | null;
  onSelect: (product: ProductResponse) => void;
  placeholder?: string;
}

export default function ProductSearch({ storeId, onSelect, placeholder = "Search products..." }: ProductSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductResponse[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!query.trim() || !storeId) {
      setResults([]);
      return;
    }

    const timer = setTimeout(() => {
      api.get<ProductResponse[]>(`/products?store_id=${storeId}&search=${encodeURIComponent(query)}`)
        .then((res) => {
          setResults(res.data);
          setIsOpen(true);
        })
        .catch(() => setResults([]));
    }, 300);

    return () => clearTimeout(timer);
  }, [query, storeId]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (product: ProductResponse) => {
    onSelect(product);
    setQuery("");
    setResults([]);
    setIsOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => results.length > 0 && setIsOpen(true)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        data-testid="product-search-input"
      />

      {isOpen && results.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-60 overflow-y-auto" data-testid="product-search-results">
          {results.map((product) => (
            <li key={product.id}>
              <button
                type="button"
                onClick={() => handleSelect(product)}
                className="w-full text-left px-3 py-2 text-sm text-gray-900 dark:text-gray-100 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors"
              >
                <span className="font-medium">{product.name}</span>
                {product.current_price && (
                  <span className="ml-2 text-gray-500 dark:text-gray-400">
                    {Number(product.current_price).toFixed(2)}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {isOpen && query.trim() && results.length === 0 && (
        <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg px-3 py-2 text-sm text-gray-500 dark:text-gray-400">
          No products found
        </div>
      )}
    </div>
  );
}
