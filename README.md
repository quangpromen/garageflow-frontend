# GarageFlow ERP — Frontend (`garageflow-frontend`)

> **Vertical ERP Web Application for Automotive Repair & Maintenance Workshops**  
> Built with **React 19 + TypeScript + Vite + Tailwind CSS v4 + TanStack Query v5**, decoupled cleanly from the `.NET 8` Backend (`garageflow-backend`) under a strict **Polyrepo** architecture.

---

## 1. Architectural Highlights

### Route-Level Code Splitting (`React.lazy` + Rollup `manualChunks`)
The entry router ([`src/App.tsx`](src/App.tsx)) splits the application into **two completely independent bundles** from the root:

| Route Branch | Chunk | Purpose & Isolation Guarantee |
| :--- | :--- | :--- |
| `/quote/:token` | `dvi-portal` (`4.87 kB` / `1.82 kB` gzip) | Mobile-first **DVI Customer Approval Portal** (Phase 2/3). Imports zero ERP modules, TanStack Query, Axios, Sonner, or Lucide icons so 4G customers never download internal workshop admin code. |
| `/login`, `/app/*` | `erp` + `erp-vendor` | Full **Internal Workshop ERP** owning `QueryClientProvider`, `AuthProvider`, Sonner `<Toaster />`, RBAC guards, and all operational modules. |

### Physical DTO Masking (`AI-RULE-06`) & Synchronous Cache Isolation
- **No CSS-hiding of sensitive financials:** TypeScript DTOs separate `AdminPartDto` (includes `weightedAvgCost`) from `StandardPartDto` (`ServiceAdvisor`, `WarehouseKeeper`) and `TechnicianPartDto` (zero pricing fields) in [`src/shared/types/api.ts`](src/shared/types/api.ts).
- **Zero stale-cache leakage:** Role-scoped TanStack Query keys (`['erp', user.role, ...]`) and synchronous `queryClient.clear()` inside [`AuthContext.tsx`](src/apps/erp/auth/AuthContext.tsx) ensure switching roles never flashes privileged `Admin` cost data.

### RBAC Matrix & 1-Click Demo Role Switcher
Enforced at Sidebar navigation, Route Guard (`403 Forbidden`), and field-level UI controls per [`SRS.md`](SRS.md) Section 2.2:

| Role | Default Landing Route | Key Permissions & Data Boundaries |
| :--- | :--- | :--- |
| **`Admin`** *(Chủ Gara)* | `/app/lookup` | Full access; views `weightedAvgCost` (WAC), edits `CreditLimit` / `PaymentTermDays`, creates Service Bays. |
| **`ServiceAdvisor`** *(Cố vấn Dịch vụ)* | `/app/lookup` | Quick Plate Lookup, CRM Customers & Vehicles, Service Bay configuration; **WAC & credit limit fields stripped/locked**. |
| **`WarehouseKeeper`** *(Thủ kho)* | `/app/inventory/parts` | Manages Parts Catalog & Suppliers, read-only Service Bays; **no CRM access (`403`) & no WAC column**. |
| **`Technician`** *(Kỹ thuật viên)* | `/app/workshop/my-tasks` | Views assigned tasks & `partsToInstall` with shelf locations; **100% of prices/costs hidden & CRM blocked (`403`)**. |

### RFC 7807 `ProblemDetails` Error Handling
[`src/shared/api/httpClient.ts`](src/shared/api/httpClient.ts) attaches Bearer JWTs automatically, handles `401` session expiration, and [`src/shared/api/problemDetails.ts`](src/shared/api/problemDetails.ts) maps `application/problem+json` (`detail`, `errors`, `errorCode`) into user-friendly Vietnamese messages.

---

## 2. Phase 1 Modules Implemented

- **Auth & 1-Click Demo Switcher (`/login` + Header):** Live `GET /api/v1/auth/demo-personas`, `POST /api/v1/auth/demo-login/{username}`, standard username/password login, and instant role switching across all 4 personas.
- **Quick Plate Lookup (`/app/lookup`):** Accepts formatted (`30K-568.99`) or unformatted (`30k56899`) license plates with 1-click sample chips; displays vehicle telemetry, owner summary, ODO history timeline, replaced parts history, and active warranty alerts.
- **Customer Management (`/app/customers`):** Filter tabs (`All` / `Individual` / `Corporate` / `Insurance`), search & pagination, customer detail modal with owned vehicles & AR balance, mandatory `TaxCode` for `Corporate`, and `Admin`-only AR credit terms.
- **Vehicle Registry (`/app/vehicles`):** Paginated fleet list, owner filter, create/edit vehicle with automatic plate normalization & warranty lookup links.
- **Parts Catalog (`/app/inventory/parts`):** Real-time `OnHand / Reserved / Available` stock visibility, shelf locations, `lowStockOnly` (`< MinStock`) filter badge, and role-enforced WAC & CRUD controls.
- **Suppliers (`/app/suppliers`):** Searchable supplier directory with AP balance & payment terms (CRUD restricted to `Admin` & `WarehouseKeeper`).
- **Service Bays Floor Map (`/app/workshop/bays`):** Visual workshop bay status (`Available` / `Occupied` / `OutOfService`) enriched with active RO number & license plate from `/api/v1/workshop/kanban`.
- **Technician My Tasks (`/app/workshop/my-tasks`):** Dedicated zero-price job cards with DVI risk badges and part shelf locations.

---

## 3. Tech Stack

- **Core:** React 19, TypeScript 5 (`strict: true`), Vite 6
- **Styling & Icons:** Tailwind CSS v4, Lucide React
- **Data & Routing:** TanStack Query v5, Axios, React Router v7
- **Notifications:** Sonner

---

## 4. Getting Started

### Prerequisites
- **Node.js** `>= 20` and **npm**
- **GarageFlow Backend API** (`.NET 8`) running on `http://localhost:5000` (check `http://localhost:5000/health`)

### Setup & Run
```bash
# 1. Configure environment variables
cp .env.example .env

# 2. Install dependencies
npm install

# 3. Start development server (http://localhost:5173)
npm run dev

# 4. Type-check and build production bundle
npm run build
```

Default `.env.example`:
```env
VITE_API_BASE_URL=http://localhost:5000
VITE_SIGNALR_HUB_URL=http://localhost:5000/hubs/workshop
```

---

## 5. Project Structure

```text
garageflow-frontend/
|-- .env.example
|-- .gitattributes
|-- .gitignore
|-- SRS.md
|-- index.html
|-- package.json
|-- tsconfig.json / tsconfig.app.json / tsconfig.node.json
|-- vite.config.ts
'-- src/
    |-- App.tsx                         # Root React.lazy() bundle split
    |-- main.tsx
    |-- index.css                       # Tailwind v4 + Pit-Wall Industrial tokens
    |-- shared/
    |   |-- api/                        # Axios client & RFC 7807 ProblemDetails parser
    |   |-- types/                      # Swagger-verified TypeScript DTO contracts
    |   |-- ui/                         # Button, Badge, LicensePlateBadge, Modal, Pagination
    |   '-- utils/                      # Formatters (VND, ODO, dates), storage, cn
    '-- apps/
        |-- dvi-portal/                 # Isolated customer Mobile DVI chunk (/quote/:token)
        '-- erp/                        # Internal Workshop ERP chunk (/login, /app/*)
            |-- auth/                   # AuthContext, LoginPage, RoleGuard, ForbiddenPage
            |-- config/                 # RBAC matrix & route permissions
            |-- crm/                    # QuickPlateLookup, Customers, Vehicles
            |-- inventory/              # PartsCatalog (AI-RULE-06), Suppliers
            |-- layout/                 # ErpLayout, DemoRoleSwitcher
            '-- workshop/               # ServiceBays, TechnicianTasks
```
