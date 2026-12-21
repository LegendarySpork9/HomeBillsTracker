import { Outlet } from "react-router-dom";

import HealthCard from "../../components/HealthCard";

export default function AdminLayout() {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Admin</h2>
      <HealthCard />
      <Outlet />
    </div>
  );
}
