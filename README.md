# GarageFlow ERP — Frontend (`garageflow-frontend`)

> **Vertical ERP & Mobile DVI Web Application for Automotive Repair & Maintenance Workshops**  
> Built with **React 19 + TypeScript 5 + Vite 6 + Tailwind CSS v4 + TanStack Query v5 + SignalR**, cleanly decoupled from the `.NET 8` Backend (`garageflow-backend`) under a strict **Polyrepo** architecture.

---

## 1. Architecture & Polyrepo Overview

`garageflow-frontend` operates as an independent SPA repository communicating cross-origin via REST (`JWT Bearer`), ASP.NET Core SignalR WebSockets (`?access_token=...`), and direct MinIO S3 Presigned URLs:

```mermaid
flowchart LR
    Browser["Browser / Mobile 4G Client\n(:5173 Dev | :3000 Docker Nginx)"]
    ERP["/app/* & /login\nInternal ERP Chunk"]
    DVI["/quote/:token\nIsolated 4G DVI Chunk"]
    API["garageflow-backend (.NET 8)\nREST /api/v1/* + SignalR /hubs/workshop"]
    MinIO["MinIO Object Storage (:9000)\nDirect Presigned PUT / GET Media"]

    Browser --> ERP
    Browser --> DVI
    ERP -- "Axios + JWT Bearer + SignalR" --> API
    DVI -- "Pure fetch + Idempotency-Key" --> API
    ERP -- "Presigned Upload / View" --> MinIO
    DVI -- "Read-only Evidence Photos" --> MinIO
```

### Key Engineering Highlights

1. **Strict Route-Level Code Splitting (`React.lazy` + Rollup `manualChunks`)**  
   Defined in [`src/App.tsx`](src/App.tsx) and [`vite.config.ts`](vite.config.ts):
   - **`dvi-portal` (`32.83 kB` / `9.37 kB` gzip)** + **`shared-utils` (`32.78 kB` / `10.28 kB` gzip)**: Mobile-first customer approval portal (`/quote/:token`). Uses pure `fetch` + inline SVGs + VNĐ math helpers; contains **zero** imports from `erp`, `erp-vendor`, `@microsoft/signalr`, `axios`, `@tanstack/react-query`, `sonner`, or `lucide-react`.
   - **`erp` (`356.10 kB` / `74.80 kB` gzip)** + **`erp-vendor` (`232.48 kB` / `67.07 kB` gzip)**: Full multi-role internal workshop ERP owning `QueryClientProvider`, `AuthProvider`, `WorkshopSignalRProvider`, and `<Toaster />`.

2. **Physical DTO Data Masking (`AI-RULE-06`) & Zero Cache Leakage**  
   - **API-enforced TypeScript union contracts** ([`src/shared/types/api.ts`](src/shared/types/api.ts)) distinguish `Admin`, `ServiceAdvisor`, `WarehouseKeeper`, and `Technician` payloads across Parts (`AdminPartDto` vs `StandardPartDto` vs `TechnicianPartDto`), Repair Orders (4 detail shapes), Kanban Cards (3 shapes), and Invoices (`AdminInvoiceDto` vs `AdvisorInvoiceDto`).
   - Role-scoped TanStack Query keys (`['erp', user.role, ...]`) and synchronous `queryClient.clear()` in [`AuthContext.tsx`](src/apps/erp/auth/AuthContext.tsx) prevent stale privileged data (such as `weightedAvgCost` or `netProfitSnapshot`) from ever flashing during role switches.

3. **Real-Time Workshop Telemetry via Cross-Origin SignalR (`/hubs/workshop`)**  
   - [`WorkshopSignalRContext.tsx`](src/apps/erp/realtime/WorkshopSignalRContext.tsx) authenticates via `accessTokenFactory`, automatically reconnects when switching demo roles, shows a live Topbar pill (`SignalR Live`), displays contextual Sonner alerts, and invalidates TanStack Query caches across all 5 SRS events: `QuoteApprovedByCustomer`, `PartShortageDetected`, `KanbanUpdated`, `PartsReadyForBay`, and `TechnicianTaskChanged`.

4. **Financial Precision, Concurrency & Bot-Safe Magic Links**  
   - **VNĐ `MidpointRounding.AwayFromZero` & Moving WAC** live previews ([`src/shared/utils/pricing.ts`](src/shared/utils/pricing.ts)) mirror backend `.NET 8` formulas 1:1 (including `0% / 8% / 10%` VAT and the `ServiceAdvisor` 5.00% effective discount ceiling).
   - **Bot-Safe & Idempotent DVI Portal** (`AI-RULE-11`): `GET /api/v1/dvi-portal/{token}` is strictly read-only so Zalo/Messenger link previews never invalidate customer links; `POST .../approve` and `.../decline-all` send stable `Idempotency-Key` headers and gracefully handle last-second `Shortage` fallbacks.
   - **RFC 7807 `ProblemDetails`** ([`src/shared/api/problemDetails.ts`](src/shared/api/problemDetails.ts)) maps backend domain codes (`ADVISOR_DISCOUNT_LIMIT_EXCEEDED`, `CREDIT_LIMIT_EXCEEDED`, `DVI_TOKEN_INVALID`, etc.) into clear Vietnamese feedback.

---

## 2. 4-Role RBAC & Data Masking Matrix

Enforced at Sidebar Navigation, `<RoleGuard>` routes (`403 Forbidden`), and field-level UI controls in [`src/apps/erp/config/rbac.ts`](src/apps/erp/config/rbac.ts):

| Module / Route | `Admin` *(Chủ Gara)* | `ServiceAdvisor` *(Cố vấn DV)* | `WarehouseKeeper` *(Thủ kho)* | `Technician` *(Kỹ thuật viên)* |
| :--- | :---: | :---: | :---: | :---: |
| Quick Plate Lookup & CRM (`/app/lookup`, `/customers`, `/vehicles`) | Full (+ Credit Limits) | Full (Credit Read-Only) | `403` | `403` |
| Repair Orders (`/app/repair-orders`, `/:id`) | Full + Costs & `NetProfit` | Sales Prices (Zero Cost) | Parts Only (Zero Prices) | Tech Tasks Only (`0 ₫`) |
| Discount Ceiling & Override | `100%` + Approve Override | `<= 5.00%` | `403` | `403` |
| Parts Catalog & Ledger (`/app/inventory/parts`) | Full + `WAC` + Adjust | Read-Only (Zero `WAC`) | Full Catalog + Ledger | `403` |
| Purchase Receipts & RO Fulfillment (`/app/inventory/*`) | Full | `403` | Full (`IssueToRO` / `BuyIn`) | `403` |
| Workshop Kanban & Bays (`/app/workshop/kanban`, `/bays`) | Full + `NetProfit` + DVI Link | Full + Totals + DVI Link | Parts Counters Only (`0 ₫`) | `403` |
| Technician My Tasks (`/app/workshop/my-tasks`) | View All + Actions | `403` | `403` | Own Tasks + Start/Complete |
| Invoices & Split Payment (`/app/finance/invoices`) | Full + `NetProfit` + Void | Checkout + PDF (No Cost/Void) | `403` | `403` |
| Receivables `AR` (`/app/finance/receivables`) | Collect + `Claim WriteOff` | Collect Only | `403` | `403` |
| Payables `AP` (`/app/finance/payables`) | Full (`Pay`) | `403` | Full (`Pay`) | `403` |
| Executive Dashboard & Audit Logs (`/app/reports/dashboard`, `/audit-logs`) | Full (Exclusive) | `403` | `403` | `403` |
| Maintenance Reminders (`/app/reports/reminders`) | Full | Full | `403` | `403` |
| **Customer DVI Portal** (`/quote/:token`) | Anonymous Magic Link (4-digit phone verification) | | | |

---

## 3. Implemented Modules (Phases 1–5)

- **Phase 1 — Auth, RBAC, Quick Lookup & Master Data:** Login + 4 **1-Click Demo Personas**, Topbar Demo Role Switcher, Quick Plate Lookup (`30k56899` -> ODO & active warranty alerts), Customers (`Individual` / `Corporate` / `Insurance`), Vehicles, Parts Catalog, Suppliers, Service Bays.
- **Phase 2 — Core RO Lifecycle & Hybrid Inventory:** 9-state RO pipeline (`Received -> Quoted -> Approved -> InProgress -> QC -> Completed -> Paid | Cancelled | Expired`), Quote Draft & Supplemental `v2+` builders, Direct MinIO Presigned Media upload, QuestPDF export (`quote`, `job-card`, `invoice`), Immutable Stock Ledger modal, Purchase Receipts with live Moving WAC preview, Warehouse RO Fulfillment (`IssueToRO` / `BuyInPart` / `Partial Return`), and Admin Stock Adjustment.
- **Phase 3 — Mobile DVI Portal, SignalR Real-Time & Workshop Board:** Isolated `/quote/:token` mobile portal with Red/Yellow/Green grouping, 4-angle intake photos + lightbox, instant client-side total recalculation, 4-digit phone verification, SignalR `/hubs/workshop` live sync, 5-column Kanban Board, and Technician `Bắt đầu` / `Hoàn thành` task actions.
- **Phase 4 — Finance, Executive Reporting & Audit:** `Split Payment` multi-payer checkout (`Cash`/`BankTransfer`/`Card`/`ReceivableCredit` with credit limit check), Invoices list + Admin Void, `AR` collection + Admin Insurance Claim Write-Off, `AP` supplier settlements, Admin Executive Dashboard (`NetProfit` chart, Technician commissions, Low-stock & Overdue aging), 180-day Maintenance Reminders, and Immutable Audit Logs (`OldValues` / `NewValues` JSON diff).
- **Phase 5 — Docker Packaging & Portfolio Documentation:** Multi-stage Node 22 + Nginx 1.27 Alpine container (`Dockerfile`, `nginx.conf`, `docker-compose.yml`) serving SPA routes on port `3000`.

---

## 4. Getting Started

### Prerequisites
- **Node.js `>= 20`** & **npm** (for local dev)
- **Docker** (optional, for standalone container deployment)
- **`garageflow-backend`** (`.NET 8` API + PostgreSQL 16 + MinIO) running on `http://localhost:5000` (`GET /health`)

### Option A — Local Development (`:5173`)
```bash
cp .env.example .env
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # tsc -b --noEmit
npm run build      # tsc -b && vite build -> dist/
```

### Option B — Standalone Docker Container (`:3000`)
```bash
docker compose up -d --build   # Serves SPA via Nginx on http://localhost:3000
```
*(Backend CORS in `garageflow-backend` already whitelists both `http://localhost:5173` and `http://localhost:3000`.)*

Default `.env.example`:
```env
VITE_API_BASE_URL=http://localhost:5000
VITE_SIGNALR_HUB_URL=http://localhost:5000/hubs/workshop
```

---

## 5. 5-Minute Interactive Portfolio Demo Script

With the backend seeded via `DemoDataSeeder`:

1. **Quick Plate Lookup & Warranty (`/login` -> `@admin` -> `/app/lookup`):**  
   Click **`Chủ Gara / Giám đốc`** (`admin`) for 1-click login. Search **`30k56899`** -> inspect normalized `30K-568.99` (`Toyota Camry`), ODO timeline, and active warranty warning badges.
2. **Real-Time Kanban & Physical DTO Masking (`/app/workshop/kanban`):**  
   Verify `SignalR Live` in Topbar, 5 Kanban columns (`10 RO`), and `BAY-01..06` floor strip. Note `Lãi dự kiến` on `Admin` cards, then switch to **`Cố vấn DV`** (cost/profit hidden) and **`Thủ kho`** (all customer names, prices, and DVI links stripped at DTO level).
3. **Mobile-First DVI Portal (`/quote/demo-quote-cx5-51k88215-v1` & `demo-supp-c300-51h33988-v2`):**  
   Click **`Mở DVI Portal`** on `RO-DEMO-0003` (`51K-882.15`) to open the isolated `32.83 kB` bundle. Inspect 5 MinIO intake photos + DVI evidence lightbox, toggle optional **Yellow** items to watch the sticky VAT total recalculate live (`3.709.000 ₫` <-> `2.974.600 ₫`), and approve with the last 4 digits of the customer's phone (`4321`) to watch the Kanban card jump live over SignalR.
4. **Technician Zero-Price Execution (`/app/workshop/my-tasks`):**  
   Switch to **`Kỹ thuật viên`** (`tech.hung`) -> inspect `RO-DEMO-0007` (`InProgress`) with `Bắt đầu thi công` / `Hoàn thành công việc` controls and `0 ₫` monetary leakage. Try navigating directly to `/app/workshop/kanban` to verify `403 Forbidden`.
5. **Split Payment Checkout, AR/AP & Admin NetProfit (`/app/finance/invoices` & `/app/reports/dashboard`):**  
   Switch back to **`Chủ Gara`** (`admin`). Open `RO-DEMO-0010` (`Completed`, `16.868.000 ₫`) -> test **Split Payment** (Owner Cash + Insurance `ReceivableCredit` with credit limit check). Inspect `HD-SEED-0001`, overdue `AR-SEED-0002` (141 days + Admin `Chế tài`), overdue `AP-SEED-0004`, **`30F-512.08`** in 180-day Reminders, and **Executive Dashboard** (`43.91%` NetProfit margin, tech commissions, MinStock alerts, and Audit Logs JSON diff).

---

## 6. Repository Structure

```text
garageflow-frontend/
|-- .dockerignore
|-- .env.example
|-- .gitattributes
|-- .gitignore
|-- Dockerfile                          # Multi-stage Node 22 + Nginx 1.27 Alpine
|-- README.md
|-- SRS.md
|-- docker-compose.yml                  # Standalone container on port 3000:80
|-- index.html
|-- nginx.conf                          # Gzip, security headers, immutable /assets/, SPA fallback
|-- package.json
|-- tsconfig.json / tsconfig.app.json / tsconfig.node.json
|-- vite.config.ts                      # Chunk splitting: dvi-portal, shared-utils, erp, erp-vendor
'-- src/
    |-- App.tsx                         # Root React.lazy() split (/quote/:token vs /*)
    |-- main.tsx
    |-- index.css                       # Tailwind v4 + Pit-Wall Industrial tokens
    |-- shared/
    |   |-- api/                        # Axios client & RFC 7807 ProblemDetails parser
    |   |-- types/                      # Swagger-verified TypeScript DTO contracts (Phases 1-4)
    |   |-- ui/                         # Button, Badge, LicensePlateBadge, Modal, Pagination
    |   '-- utils/                      # VNĐ AwayFromZero & WAC pricing, formatters, storage, cn
    '-- apps/
        |-- dvi-portal/                 # Isolated Mobile DVI Portal (/quote/:token)
        |   |-- DviLineItemCard.tsx
        |   |-- DviPortalApp.tsx
        |   '-- dviApi.ts
        '-- erp/                        # Internal Workshop ERP (/login, /app/*)
            |-- ErpApp.tsx
            |-- auth/                   # AuthContext, LoginPage, RoleGuard, ForbiddenPage
            |-- config/                 # RBAC matrix & capability helpers
            |-- crm/                    # QuickPlateLookup, Customers, Vehicles
            |-- finance/                # SplitPayment, Invoices, AR/AP, Dashboard, Reminders, Audit
            |-- inventory/              # Parts, StockLedger, PurchaseReceipts WAC, Fulfillment, Suppliers
            |-- layout/                 # ErpLayout, DemoRoleSwitcher, SignalR Live indicator
            |-- realtime/               # WorkshopSignalRContext (/hubs/workshop)
            |-- repair-orders/          # RO List/Detail, Quote/Supplemental builders, Media, PDFs
            '-- workshop/               # 5-Column Kanban, Service Bays, Technician My Tasks
```
