import { NavLink } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const { user, logout } = useAuth();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center px-4 py-2.5 text-sm rounded-lg transition-colors ${
      isActive
        ? "bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-medium"
        : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white"
    }`;

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/30 lg:hidden"
          onClick={onClose}
          data-testid="sidebar-overlay"
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-30 h-full w-60 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        data-testid="sidebar"
      >
        <div className="flex items-center gap-2.5 h-16 px-4 border-b border-gray-200 dark:border-gray-700">
          <img src="/icon.png" alt="" className="w-7 h-7" />
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
            Home Bills Tracker
          </h1>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <NavLink to="/" className={linkClass} onClick={onClose} end>
            Dashboard
          </NavLink>

          <p className="px-4 pt-4 pb-1 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
            Shopping
          </p>
          <NavLink to="/shopping" className={linkClass} onClick={onClose} end>
            Shopping Lists
          </NavLink>
          <NavLink to="/shopping/new" className={linkClass} onClick={onClose}>
            New List
          </NavLink>

          <NavLink to="/products" className={linkClass} onClick={onClose}>
            Products
          </NavLink>

          {user?.role === "admin" && (
            <>
              <p className="px-4 pt-4 pb-1 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                Admin
              </p>
              <NavLink to="/admin/users" className={linkClass} onClick={onClose}>
                Users
              </NavLink>
              <NavLink to="/admin/stores" className={linkClass} onClick={onClose}>
                Stores
              </NavLink>
              <NavLink to="/admin/categories" className={linkClass} onClick={onClose}>
                Categories
              </NavLink>
              <NavLink to="/admin/settings" className={linkClass} onClick={onClose}>
                Settings
              </NavLink>
              <NavLink to="/admin/logs" className={linkClass} onClick={onClose}>
                Logs
              </NavLink>
            </>
          )}
        </nav>

        <div className="border-t border-gray-200 dark:border-gray-700 p-4">
          <p className="text-sm text-gray-600 dark:text-gray-400 truncate mb-2">
            {user?.role === "admin" ? "Admin" : "Resident"}
          </p>
          <button
            onClick={logout}
            className="w-full text-left text-sm text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 transition-colors"
          >
            Log out
          </button>
        </div>
      </aside>
    </>
  );
}
