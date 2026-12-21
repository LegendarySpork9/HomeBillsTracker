# HomeBillsTracker - Infrastructure Document

## Overview

HomeBillsTracker is a self-hosted household management web application for tracking bills, shopping lists, and household expenses. It consists of a React single-page application frontend served by Nginx and a Python FastAPI backend with a SQLite database, deployed as Docker containers on a Raspberry Pi 5.

- **Author:** Hunter Industries / Toby Hunter
- **Version:** 1.0.0
- **Repository:** https://github.com/LegendarySpork9/HomeBillsTracker

## Technology Stack

| Component | Technology | Version |
|---|---|---|
| Backend Framework | FastAPI | >=0.115.0 |
| Backend Language | Python | 3.12 |
| ASGI Server | Uvicorn | >=0.30.0 |
| ORM | SQLAlchemy | >=2.0.0 |
| Database Migrations | Alembic | >=1.13.0 |
| Database | SQLite | WAL mode |
| Validation | Pydantic | >=2.0.0 |
| Authentication | python-jose (JWT) | >=3.3.0 |
| Password Hashing | passlib (bcrypt) | >=1.7.4 |
| Scheduling | APScheduler | >=3.10.0 |
| Vault Integration | hunter-vault | Private git submodule |
| Frontend Framework | React | >=18.3.0 |
| Frontend Language | TypeScript | >=5.0.0 |
| Build Tool | Vite | >=5.4.0 |
| CSS Framework | Tailwind CSS | >=3.4.0 |
| HTTP Client | Axios | >=1.7.0 |
| Routing | React Router | >=6.26.0 |
| Frontend Testing | Vitest + React Testing Library | >=2.0.0 |
| Backend Testing | pytest | >=8.0.0 |
| Containerisation | Docker Compose | - |
| Reverse Proxy | Nginx | Alpine |

## Project Structure

```
HomeBillsTracker/
+-- backend/                            # FastAPI application
|   +-- config.py                       # Configuration loader (Vault, env, file fallback)
|   +-- database.py                     # SQLAlchemy engine and session factory
|   +-- logging_config.py               # Rotating file and console log configuration
|   +-- main.py                         # Application factory with CORS and backup scheduler
|   +-- middleware/
|   |   +-- rbac.py                     # JWT extraction, role-based access control
|   +-- models/                         # SQLAlchemy ORM models
|   |   +-- property.py                 # Household property
|   |   +-- user.py                     # User accounts with roles
|   |   +-- setting.py                  # Key-value application settings
|   |   +-- store.py                    # Supermarket stores (preseeded and custom)
|   |   +-- bill_type.py                # Bill type definitions
|   |   +-- refresh_token.py            # JWT refresh token tracking
|   |   +-- category.py                 # Product categories (preseeded and custom)
|   |   +-- product.py                  # Store products with pricing
|   |   +-- price_history.py            # Historical product prices
|   |   +-- shopping_list.py            # Shopping lists with lifecycle status
|   |   +-- shopping_list_item.py       # Individual items within a shopping list
|   |   +-- favourite_item.py           # User favourite products
|   +-- routers/                        # API route handlers
|   |   +-- auth.py                     # Login, refresh, logout
|   |   +-- users.py                    # User CRUD (admin)
|   |   +-- settings.py                 # Application settings (admin)
|   |   +-- wizard.py                   # First-run setup wizard
|   |   +-- health.py                   # Health check endpoint
|   |   +-- logs.py                     # Log viewer (admin)
|   |   +-- stores.py                   # Store management (admin)
|   |   +-- categories.py               # Category management (admin)
|   |   +-- products.py                 # Product catalogue
|   |   +-- shopping_lists.py           # Shopping list lifecycle and items
|   |   +-- favourites.py               # User favourite products
|   +-- schemas/                        # Pydantic request/response models
|   +-- services/                       # Business logic
|   |   +-- auth_service.py             # Password hashing, JWT creation and validation
|   |   +-- backup_service.py           # SQLite backup with retention
|   |   +-- health_service.py           # System health aggregation
|   |   +-- shopping_list_service.py    # List lifecycle, clone, build from favourites
|   |   +-- vault_service.py            # HashiCorp Vault and hunter-vault integration
+-- frontend/                           # React SPA (TypeScript)
|   +-- tsconfig.json                   # TypeScript configuration
|   +-- public/
|   |   +-- sw.js                       # Service Worker for offline support
|   +-- src/
|   |   +-- api/
|   |   |   +-- client.ts               # Axios instance with token refresh interceptor
|   |   +-- types/                      # Shared TypeScript type definitions
|   |   |   +-- api.ts                  # API response types (mirrors backend Pydantic schemas)
|   |   |   +-- contexts.ts             # Context, hook, and JWT payload types
|   |   +-- components/                 # Reusable UI components
|   |   |   +-- HealthCard.tsx          # Dashboard health metric card
|   |   |   +-- Layout.tsx              # Main application shell
|   |   |   +-- LoadingSkeleton.tsx     # Loading placeholder
|   |   |   +-- ProtectedRoute.tsx      # Auth and role guard
|   |   |   +-- ThemeToggle.tsx         # Dark mode toggle
|   |   |   +-- Sidebar.tsx             # Navigation sidebar
|   |   |   +-- ProductSearch.tsx       # Autocomplete product search (300ms debounce)
|   |   |   +-- ShoppingListCard.tsx    # Shopping list summary card
|   |   +-- contexts/                   # React context providers
|   |   |   +-- AuthContext.tsx         # Authentication state and token management
|   |   |   +-- ThemeContext.tsx        # Light/dark theme persistence
|   |   |   +-- ToastContext.tsx        # Toast notification system
|   |   +-- pages/                      # Page components
|   |   |   +-- Dashboard.tsx           # System health overview
|   |   |   +-- Login.tsx               # Login form
|   |   |   +-- Wizard/                 # First-run setup wizard (7 steps)
|   |   |   +-- Admin/                  # Admin pages (Users, Stores, Categories, Settings, Logs)
|   |   |   +-- Shopping/               # Shopping pages (ShoppingLists, NewList, ListDetail, ShoppingMode)
|   |   |   +-- Products/               # Product catalogue browser
|   |   +-- utils/
|   |   |   +-- offlineStorage.ts       # IndexedDB helpers for offline shopping mode
|   |   |   +-- toastManager.ts         # Global toast access for non-component code
|   +-- nginx.conf                      # Nginx reverse proxy configuration
+-- alembic/                            # Database migration scripts
|   +-- alembic.ini                     # Alembic configuration
|   +-- versions/
|   |   +-- 001_initial_schema.py       # Foundation tables and seed data
|   |   +-- 002_shopping_core.py        # Shopping tables and category seed data
+-- tests/                              # Backend test suite
|   +-- conftest.py                     # Shared fixtures (client, tokens, seed data, db session)
|   +-- integration/                    # API endpoint tests via TestClient
|   +-- persistence/                    # Model and migration tests
|   +-- unit/                           # Service and middleware tests
+-- Deployments/                        # CI requirements files
|   +-- requirements.txt                # Production dependencies
|   +-- requirements-dev.txt            # Test dependencies
+-- .github/workflows/                  # CI/CD pipeline definitions
+-- Dockerfile.backend                  # Backend container (Python 3.12 slim)
+-- Dockerfile.frontend                 # Frontend container (Node 22 build + Nginx)
+-- docker-compose.yml                  # Multi-container orchestration
+-- entrypoint.sh                       # Backend startup (migrations + Uvicorn)
+-- config.json                         # Application configuration (Vault, JWT, backup)
```

## Application Architecture

### Backend

The backend is a FastAPI application structured around routers, services, and SQLAlchemy models. The application factory pattern is used in `main.py`, which registers all routers and configures CORS middleware. A `BackgroundScheduler` from APScheduler runs database backups on a cron schedule (Wednesday and Sunday at midnight).

### Frontend

The frontend is a React SPA written in TypeScript, built with Vite, and styled with Tailwind CSS. It uses React Router for client-side routing, Axios for API communication, and React Context for state management (authentication, theming, toast notifications). Shared type definitions in `src/types/` mirror the backend Pydantic schemas. The built assets are served by Nginx, which also reverse-proxies `/api/` requests to the backend container.

### Docker Deployment

The application runs as two Docker containers orchestrated by Docker Compose:

| Container | Base Image | Port | Purpose |
|---|---|---|---|
| `homebillstracker-backend` | `python:3.12-slim` | 7071 | FastAPI API server |
| `homebillstracker-frontend` | `nginx:alpine` | 7070 | Static file server and reverse proxy |

The backend container runs `entrypoint.sh` on startup, which creates the data directories, runs Alembic migrations to head, and starts Uvicorn.

### Data Flow

```
Browser ──► Nginx (port 7070) ──► Static assets (React SPA)
                                └──► /api/* ──► Uvicorn (port 7071) ──► SQLite (/data/*.db)
```

## Database

### Technology

- **Engine:** SQLite in WAL (Write-Ahead Logging) mode
- **ORM:** SQLAlchemy 2.0+ with declarative models
- **Migrations:** Alembic with sequential versioned scripts
- **Connection:** `check_same_thread=False` for FastAPI's async compatibility
- **Pragmas:** `journal_mode=WAL` and `foreign_keys=ON` set on every connection via SQLAlchemy event listener

### Tables

| Table | Purpose | Phase |
|---|---|---|
| `properties` | Household property record | 1 |
| `users` | User accounts with roles (admin/resident) | 1 |
| `settings` | Key-value application settings | 1 |
| `stores` | Supermarket stores (preseeded UK chains + custom) | 1 |
| `bill_types` | Bill type definitions with enabled/disabled state | 1 |
| `refresh_tokens` | JWT refresh token hashes with revocation tracking | 1 |
| `categories` | Product categories with display ordering (15 preseeded) | 2 |
| `products` | Store products with current price and active state | 2 |
| `price_history` | Historical price records per product | 2 |
| `shopping_lists` | Shopping lists with lifecycle status and organisation mode | 2 |
| `shopping_list_items` | Individual items within a list (cascade delete) | 2 |
| `favourite_items` | Per-user favourite products with typical quantities | 2 |

### Seed Data

**Stores (Phase 1):** Tesco, Sainsbury's, ASDA

**Categories (Phase 2):** Dairy, Meat & Poultry, Bakery, Frozen, Fruit & Veg, Drinks, Household, Snacks & Confectionery, Tinned & Dried, Condiments & Sauces, Chilled, Health & Beauty, Baby, Pet, Alcohol

### Backup Strategy

- **Schedule:** Wednesday and Sunday at midnight UTC (via APScheduler `CronTrigger`)
- **Method:** SQLite `backup()` API (online, consistent copy)
- **Retention:** Configurable maximum (default 10), oldest removed automatically
- **Status Tracking:** Last backup time and success/failure recorded in the `settings` table
- **Storage:** Configurable location (default `/data/backups`), files named `home_bills_tracker_{timestamp}.db`

## Authentication and Authorisation

### JWT Token Flow

1. Client sends credentials to `POST /api/auth/login`
2. Backend verifies the username and bcrypt password hash
3. On success, returns a short-lived access token and a long-lived refresh token
4. The refresh token hash (SHA-256) is stored in the `refresh_tokens` table
5. Subsequent requests include the access token in the `Authorization: Bearer` header
6. The `HTTPBearer` dependency (`auto_error=False`) extracts the token; `get_current_user` validates it
7. When the access token expires, the frontend interceptor automatically calls `POST /api/auth/refresh` to obtain a new access token
8. `POST /api/auth/logout` revokes the refresh token by marking it in the database

### Token Configuration

| Setting | Default | Purpose |
|---|---|---|
| `access_token_expire_minutes` | 1440 (24 hours) | Access token lifetime |
| `refresh_token_expire_days` | 1 | Refresh token lifetime |
| Algorithm | HS256 | JWT signing algorithm |

### Password Hashing

- **Algorithm:** bcrypt via passlib
- **Rounds:** 12
- **Storage:** `password_hash` column on the `users` table

### Role-Based Access Control

The RBAC middleware in `backend/middleware/rbac.py` provides two dependency functions:

| Dependency | HTTP Status on Failure | Purpose |
|---|---|---|
| `get_current_user` | 401 Unauthorized | Validates JWT and returns the authenticated user |
| `require_admin` | 403 Forbidden | Ensures the authenticated user has the `admin` role |

**Roles:**

| Role | Permissions |
|---|---|
| `admin` | Full access — user management, store/category CRUD, settings, logs |
| `resident` | Shopping lists, products, favourites, dashboard, own profile |

### JWT Signing Key Resolution

The signing key is resolved in priority order:

1. **HashiCorp Vault** — via `hunter-vault` library or Docker secret AppRole authentication
2. **Environment variable** — `JWT_SIGNING_KEY`
3. **Config file** — `config.json` → `jwt.signing_key`

### Frontend Token Management

- Access and refresh tokens stored in `localStorage`
- Axios request interceptor attaches the `Authorization` header to every API call
- Axios response interceptor catches `401` responses, attempts a silent token refresh, and retries the original request
- On refresh failure, clears tokens and redirects to `/login`

## API Structure

### Route Prefix

All API routes are prefixed with `/api/`.

### Routers

| Router | Prefix | Auth | Endpoints |
|---|---|---|---|
| auth | `/api/auth` | Public | `POST /login`, `POST /refresh`, `POST /logout` |
| wizard | `/api/wizard` | Public | `GET /status`, `POST /complete` |
| health | `/api/health` | Authenticated | `GET /` |
| users | `/api/users` | Admin | `GET /`, `POST /`, `PATCH /{id}` |
| settings | `/api/settings` | Admin | `GET /`, `PATCH /{id}` |
| logs | `/api/logs` | Admin | `GET /` |
| stores | `/api/stores` | Authenticated (write: Admin) | `GET /`, `POST /`, `PATCH /{id}`, `DELETE /{id}` |
| categories | `/api/categories` | Authenticated (write: Admin) | `GET /`, `POST /`, `PATCH /{id}`, `DELETE /{id}` |
| products | `/api/products` | Authenticated | `GET /`, `POST /`, `PATCH /{id}`, `GET /{id}` |
| shopping_lists | `/api/shopping-lists` | Authenticated | `GET /`, `POST /`, `GET /{id}`, `PATCH /{id}`, `DELETE /{id}`, item CRUD, lifecycle transitions, clone, batch check, build from favourites |
| favourites | `/api/favourites` | Authenticated | `GET /`, `POST /`, `PATCH /{id}`, `DELETE /{id}` |

### Shopping List Lifecycle

Shopping lists follow a linear state machine:

```
draft ──► active ──► purchased ──► archived
```

| Transition | Endpoint | Restriction |
|---|---|---|
| draft → active | `POST /{id}/activate` | - |
| active → purchased | `POST /{id}/complete` | - |
| purchased → archived | `POST /{id}/archive` | - |
| Delete | `DELETE /{id}` | Only draft lists |
| Add/remove items | `POST/DELETE /{id}/items/*` | Only draft and active lists |

### Route Ordering

Static routes (`/from-favourites`, `/{id}/items/check`) are registered before parameterised routes (`/{list_id}`, `/{item_id}`) to prevent FastAPI from matching path segments as parameters.

### List Organisation Modes

| Mode | Behaviour |
|---|---|
| `grouped_by_category` | Items grouped by product category (default) |
| `manual` | User-defined display order |
| `ungrouped` | Flat list, no grouping |

## Frontend Pages

### Public Pages

| Page | Route | Purpose |
|---|---|---|
| Login | `/login` | Username and password authentication |
| Setup Wizard | `/setup` | First-run configuration (7 steps: property, admin account, currency, bill types, stores, backup, summary) |

### Authenticated Pages

| Page | Route | Purpose |
|---|---|---|
| Dashboard | `/` | System health overview (database, disk, backup, Vault status) |
| Shopping Lists | `/shopping` | Grid of shopping list cards with status tab filtering |
| New List | `/shopping/new` | Create a list (empty, from favourites, or clone previous) |
| List Detail | `/shopping/:id` | View/edit list items, manage quantities, transition status |
| Shopping Mode | `/shopping/:id/shop` | Mobile-optimised full-screen shopping view |
| Products | `/products` | Browse/search product catalogue with store and category filters |

### Admin Pages (nested under `/admin`)

| Page | Route | Purpose |
|---|---|---|
| Users | `/admin/users` | User CRUD with role and active status management |
| Stores | `/admin/stores` | Store CRUD (edit/delete restricted for preseeded) |
| Categories | `/admin/categories` | Category CRUD with auto display ordering (edit/delete restricted for preseeded) |
| Settings | `/admin/settings` | Application settings management |
| Logs | `/admin/logs` | Log file viewer with level filtering and search |

### Setup Guard

The `SetupGuard` component checks `/api/wizard/status` on mount. If setup is not complete, all routes redirect to `/setup`. After the wizard completes, normal routing resumes.

## Shopping Mode

`ShoppingMode.tsx` is the mobile-first shopping experience:

- **Full-screen layout:** sidebar hidden, minimal chrome, back button at top
- **Item sections:** "To Get" (unchecked) and "Done" (checked) with running counts
- **Tap to check:** tapping an item checks it off (strikethrough + moves to Done)
- **Large tap targets:** minimum 48px height per item row
- **Running total:** estimated cost remaining (unchecked items) and total spent (checked items)
- **Screen Wake Lock:** uses the Wake Lock API (`navigator.wakeLock.request('screen')`) to prevent screen dimming; released on exit
- **Grouped display:** respects the list's `list_organisation` setting

## Offline Support

### Service Worker (`frontend/public/sw.js`)

| Strategy | Scope | Behaviour |
|---|---|---|
| Cache-first | App shell (`/`, `/index.html`) | Serves cached assets, falls back to network |
| Network-first | API requests (`/api/*`) | Fetches from network, returns `503` JSON on failure |
| Cache-first | Static assets | Serves cached, falls back to network |
| Navigation fallback | Page navigations | Falls back to cached `/index.html` for SPA routing |

### IndexedDB (`frontend/src/utils/offlineStorage.ts`)

- **Database:** `hbt-offline` (version 1)
- **Object Stores:** `shopping-lists` (keyed by list ID), `check-queue` (auto-increment)
- **Cache flow:** when Shopping Mode opens, the list data is cached to IndexedDB
- **Offline check-off:** while offline, check-off changes are queued in `check-queue` and applied to the cached list
- **Sync on reconnect:** `flushQueue()` deduplicates queued changes (latest per item) and sends them to the batch check endpoint (`PATCH /api/shopping-lists/{id}/items/check`)

## Secret Management

### HashiCorp Vault Integration

The application supports three tiers of secret resolution:

| Priority | Method | Use Case |
|---|---|---|
| 1 | Vault via Docker secret (AppRole) | Production — `vault_secret_id` Docker secret provides the Secret ID for AppRole authentication |
| 2 | Vault via `hunter-vault` library | Development — private `hunter-vault` Python library from VaultLibraries git repository |
| 3 | Environment variable / config file | Local development fallback |

### Docker Secrets

| Secret | Source | Purpose |
|---|---|---|
| `vault_secret_id` | File (`vault_secret_id.txt`) | Vault AppRole Secret ID |

### Environment Variables

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `sqlite:///data/home_bills_tracker.db` | SQLAlchemy database URL |
| `LOG_DIR` | `./logs` | Log file directory |
| `JWT_SIGNING_KEY` | `dev-signing-key-change-in-production` | JWT signing key fallback |
| `VAULT_ADDR` | (empty) | Vault server address |
| `VAULT_ROLE_ID` | (empty) | Vault AppRole Role ID |
| `VAULT_LIB_PAT` | (empty) | GitHub PAT for private vault library |
| `CONFIG_PATH` | `config.json` | Path to configuration file |
| `BACKUP_LOCATION` | `./data/backups` | Backup storage directory |
| `MAX_BACKUPS` | `10` | Maximum backup retention count |

### Configuration File (`config.json`)

```json
{
  "vault": {
    "address": "<Vault server URL>",
    "role_id": "<AppRole Role ID>",
    "ca_cert": "/etc/ssl/certs/vault-ca.crt"
  },
  "jwt": {
    "signing_key": "<fallback signing key>",
    "access_token_expire_minutes": 1440,
    "refresh_token_expire_days": 1
  },
  "database": {
    "url": "sqlite:///data/home_bills_tracker.db"
  },
  "backup": {
    "location": "/data/backups",
    "max_backups": 10
  },
  "logging": {
    "file": "/data/logs/home_bills_tracker.log",
    "max_bytes": 10485760,
    "backup_count": 5
  }
}
```

## Logging

### Framework

Python `logging` module with `dictConfig` configuration, using `RotatingFileHandler` and `StreamHandler`.

### Log Configuration

| Setting | Value |
|---|---|
| File | `{LOG_DIR}/home_bills_tracker.log` |
| Max File Size | 10 MB |
| Backup Count | 5 rolling files |
| Format | `{ISO8601 Timestamp} {LEVEL} {Logger Name} {Message}` |
| Encoding | UTF-8 |
| Outputs | Console (stdout) + rotating file |

### Log Coverage

All routers log significant operations at `INFO` level and error conditions at `WARNING` level:

| Router | Logged Operations |
|---|---|
| auth | Login success/failure, token refresh, logout |
| users | User created (role, ID), user updated (role change, active status, password) |
| settings | Setting updated, bill type enabled/disabled |
| wizard | Setup wizard completed with summary |
| stores | Store created, updated, deleted |
| categories | Category created, updated, deleted (with reorder count) |
| products | Product created, updated |
| shopping_lists | List created, updated, deleted, from favourites, batch check, item add/update/remove, activate, complete, archive, clone |
| favourites | Favourite added, updated, removed |

### Admin Log Viewer

The `GET /api/logs` endpoint parses the rotating log file and returns structured entries with filtering (by level, search text), sorting (ascending/descending), and pagination. Multiline entries (e.g., tracebacks) are captured as a `detail` field.

## CI/CD

### GitHub Actions Workflows

All workflows run on `ubuntu-latest` using Python 3.12 and Node.js 22.

| Workflow | Trigger | Steps |
|---|---|---|
| **CI on Commit** (`Commit.yml`) | Push to any branch | Checkout, Setup Python 3.12, Configure private repo access, Install backend dependencies, Setup Node.js 22, Install frontend dependencies, Build frontend |
| **CI on Pull Request** (`Pull Request.yml`) | PR to any branch | All commit steps, plus: Type check frontend (`tsc --noEmit`), Run frontend tests with coverage, Run backend tests with coverage (`pytest --cov`), Post coverage status to PR, Upload coverage reports as artifact |
| **Check for Linked Issue** (`PR Linked Issue.yml`) | PR opened/edited/reopened/synchronised | Verifies PR has linked GitHub issues via description, comments, or Development section |

### Private Repository Access

The `hunter-vault` library is hosted in a private GitHub repository. CI workflows configure git to use a Personal Access Token (`VAULT_LIB_PAT` secret) for HTTPS access. The Docker build uses the same PAT as a build argument, which is cleared from git config after `pip install`.

### Code Coverage

| Suite | Tool | Report Format | Output |
|---|---|---|---|
| Backend | pytest-cov | Cobertura XML | `./TestResults/backend-coverage.xml` |
| Frontend | @vitest/coverage-v8 | Cobertura XML | `./frontend/coverage/cobertura-coverage.xml` |

Coverage percentages for both suites are posted as commit statuses on PRs and included in the GitHub Actions step summary.

## Testing

### Backend Tests

| Directory | Type | Purpose |
|---|---|---|
| `tests/integration/` | Integration | API endpoint tests via FastAPI `TestClient` |
| `tests/persistence/` | Persistence | Model relationships, constraints, and migration verification |
| `tests/unit/` | Unit | Service functions, middleware, and utility tests |

**Test Files:**

| File | Tests | Coverage Area |
|---|---|---|
| `test_auth_api.py` | 9 | Login, refresh, logout, protected endpoint |
| `test_stores_api.py` | 12 | Store CRUD, delete restrictions, auth requirements |
| `test_categories_api.py` | 11 | Category CRUD, auto-ordering, delete reordering |
| `test_products_api.py` | 15 | Product CRUD, search, filters, price/category updates |
| `test_shopping_lists_api.py` | 18 | List lifecycle, items, clone, favourites, batch check |
| `test_favourites_api.py` | 8 | Favourite CRUD, duplicates, invalid products |
| `test_health_api.py` | 3 | Health endpoint shape and auth |
| `test_logs_api.py` | 10 | Log parsing, filtering, sorting, pagination |
| `test_settings_api.py` | 4 | Settings read and update |
| `test_user_api.py` | 5 | User CRUD with role checks |
| `test_wizard_api.py` | 4 | Wizard status, completion, validation |
| `test_models.py` | 16 | Foundation model CRUD and constraints |
| `test_shopping_models.py` | 7 | Shopping model relationships and constraints |
| `test_migrations.py` | 3 | Migration up/down and seed data verification |
| `test_auth_service.py` | 7 | Password hashing and JWT creation/validation |
| `test_backup_service.py` | 5 | Backup creation, status recording, cleanup |
| `test_health_service.py` | 4 | Health check aggregation |
| `test_shopping_list_service.py` | 7 | State machine transitions, estimated total calculation |
| `test_log_parser.py` | 5 | Log file parsing with multiline entries |
| `test_rbac.py` | 5 | Token validation and role enforcement |
| `test_vault_service.py` | 7 | Vault integration with Docker secret and fallback paths |
| **Total** | **198** | |

### Frontend Tests

| File | Tests | Coverage Area |
|---|---|---|
| `HealthCard.test.tsx` | 3 | Health metric rendering |
| `Layout.test.tsx` | 2 | Application shell |
| `LoadingSkeleton.test.tsx` | 2 | Loading placeholder |
| `ProtectedRoute.test.tsx` | 3 | Auth and role guard |
| `Sidebar.test.tsx` | 4 | Navigation links and role visibility |
| `ThemeToggle.test.tsx` | 3 | Dark mode toggle with localStorage |
| `ProductSearch.test.tsx` | 5 | Autocomplete search with debounce |
| `ShoppingListCard.test.tsx` | 9 | Card rendering, status badges, all statuses |
| `AuthContext.test.tsx` | 5 | Token management and login/logout |
| `ThemeContext.test.tsx` | 4 | Theme persistence |
| `ToastContext.test.tsx` | 3 | Toast notifications |
| `Dashboard.test.tsx` | 3 | Health data display |
| `Login.test.tsx` | 4 | Login form submission and errors |
| `WizardLayout.test.tsx` | 3 | Wizard navigation |
| `WizardSteps.test.tsx` | 7 | Individual wizard step forms |
| `Logs.test.tsx` | 5 | Log viewer with filters |
| `Users.test.tsx` | 5 | User management table |
| `Settings.test.tsx` | 4 | Settings editing |
| `Stores.test.tsx` | 8 | Store CRUD with icon buttons |
| `Categories.test.tsx` | 7 | Category CRUD with auto-ordering |
| `ShoppingLists.test.tsx` | 4 | List grid with status tabs |
| `NewList.test.tsx` | 5 | List creation with favourites and clone |
| `ListDetail.test.tsx` | 5 | List editing and status transitions |
| `ShoppingMode.test.tsx` | 3 | Offline fallback, counts, header |
| `Products.test.tsx` | 4 | Store/category filters, search, favourites |
| **Total** | **~109** | |

### Test Configuration

**Backend (`pytest.ini`):**
- Test paths: `tests/`
- Async mode: `auto` (via pytest-asyncio)
- Coverage: `pytest-cov` with Cobertura XML output

**Frontend (`vite.config.ts`):**
- Environment: jsdom
- Globals: enabled
- Setup file: `src/test/setup.ts`
- Coverage: v8 provider with Cobertura output

## Hosting Requirements

### Target Platform

- Raspberry Pi 5 (ARM64)
- Docker and Docker Compose

### Container Requirements

| Container | Base Image | Resources |
|---|---|---|
| Backend | `python:3.12-slim` | Low CPU, ~100 MB RAM |
| Frontend | `nginx:alpine` | Minimal CPU/RAM |

### Volumes

| Volume | Mount Point | Purpose |
|---|---|---|
| `app_data` | `/data` | SQLite database, backups, and logs |
| CA certificate | `/etc/ssl/certs/vault-ca.crt` (read-only) | Vault TLS certificate |

### Network

| Port | Service | Purpose |
|---|---|---|
| 7070 | Nginx | Frontend and API reverse proxy |
| 7071 | Uvicorn | Backend API (internal, proxied by Nginx) |

### Nginx Configuration

- Listens on port 7070
- Proxies `/api/` to `http://homebillstracker-backend:7071`
- Serves static files from `/usr/share/nginx/html`
- SPA fallback: `try_files $uri $uri/ /index.html`
- Forwards `X-Real-IP`, `X-Forwarded-For`, and `X-Forwarded-Proto` headers

## Project Conventions

- **Comment style:** `# Load libraries` before imports, `# Description` above each function
- **CI requirements:** stored in `Deployments/` folder, not `backend/`
- **Preseeded data:** stores and categories marked with `is_preseeded` flag; edit and delete restricted in the UI and API
- **Icon buttons:** all table action buttons use SVG icons (pencil for edit, tick for save/activate, X for cancel/deactivate, trash for delete) with `title` attributes for accessibility
- **Delete confirmation:** all delete operations show a confirmation modal before proceeding
- **Display ordering:** categories use auto-incrementing `display_order`; deleting a category reorders remaining categories
- **Frontend routing:** FastAPI static routes registered before parameterised routes to prevent path conflicts
