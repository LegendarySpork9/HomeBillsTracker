export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface AccessTokenResponse {
  access_token: string;
  token_type: string;
}

export interface DatabaseHealth {
  connected: boolean;
  mode: string;
}

export interface DiskHealth {
  total_gb: number;
  used_gb: number;
  free_gb: number;
}

export interface BackupHealth {
  last_run: string | null;
  success: boolean | null;
  location: string;
}

export interface VaultHealth {
  connected: boolean;
  authenticated: boolean;
}

export interface HealthResponse {
  status: string;
  database: DatabaseHealth;
  disk: DiskHealth;
  backup: BackupHealth;
  vault: VaultHealth;
}

export interface UserResponse {
  id: number;
  username: string;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SettingResponse {
  key: string;
  value: string;
}

export interface BillTypeResponse {
  id: number;
  name: string;
  slug: string;
  is_enabled: boolean;
}

export interface StoreResponse {
  id: number;
  name: string;
  is_preseeded: boolean;
  is_active: boolean;
  created_at: string;
}

export interface CategoryResponse {
  id: number;
  name: string;
  display_order: number;
  is_preseeded: boolean;
  created_at: string;
}

export interface ProductResponse {
  id: number;
  name: string;
  store_id: number;
  category_id: number | null;
  current_price: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PriceHistoryResponse {
  id: number;
  price: number;
  date_logged: string;
}

export interface ProductDetailResponse extends ProductResponse {
  store_name: string;
  category_name: string | null;
  price_history: PriceHistoryResponse[];
}

export interface ShoppingListItemResponse {
  id: number;
  product_id: number;
  product_name: string;
  category_name: string | null;
  category_id: number | null;
  quantity: number;
  estimated_price: number | null;
  checked_off: boolean;
  display_order: number;
  created_at: string;
}

export interface ShoppingListResponse {
  id: number;
  name: string;
  store_id: number;
  store_name: string;
  status: string;
  list_organisation: string;
  created_by: number;
  created_by_username: string;
  last_modified_by: number;
  item_count: number;
  estimated_total: number | null;
  created_at: string;
  updated_at: string;
}

export interface ShoppingListDetail {
  id: number;
  name: string;
  store_id: number;
  store_name: string;
  status: string;
  list_organisation: string;
  created_by: number;
  created_by_username: string;
  last_modified_by: number;
  items: ShoppingListItemResponse[];
  estimated_total: number | null;
  created_at: string;
  updated_at: string;
}

export interface FavouriteResponse {
  id: number;
  product_id: number;
  product_name: string;
  store_name: string;
  category_name: string | null;
  typical_quantity: number;
  created_at: string;
}

export interface LogEntry {
  timestamp: string;
  level: string;
  source: string;
  message: string;
  detail: string | null;
}

export interface LogsResponse {
  entries: LogEntry[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface WizardStatusResponse {
  complete: boolean;
}
