# Shop Management System

A full-stack shop management application for Indian retail — garments, fabrics, accessories. Handles inventory, GST billing, udhaar (credit), loyalty points, suppliers, purchase orders, and reports.

**Stack:** FastAPI + SQLAlchemy 2.0 (async) + PostgreSQL · React 18 + Vite + Tailwind CSS · Celery + Redis · Docker Compose

---

## Quick Start (Docker)

```bash
cd shop-management
docker compose up -d
```

Then seed initial data (admin + default settings):

```bash
docker compose exec backend python -m app.utils.seed
```

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8000
- **API Docs (Swagger):** http://localhost:8000/api/docs

**Default login credentials (PIN: 1234):**

| Username | Role      |
|----------|-----------|
| admin    | ADMIN     |
| manager  | MANAGER   |
| cashier  | CASHIER   |

---

## Local Development (without Docker)

### Backend

**Requirements:** Python 3.12+, PostgreSQL 16, Redis 7

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env .env.local             # Edit DATABASE_URL / REDIS_URL etc.

# Run database migrations (after DB is running)
# Option A — let seed script create tables
python -m app.utils.seed

# Option B — use Alembic migrations
alembic upgrade head

# Seed initial data
python -m app.utils.seed

# Start dev server
uvicorn app.main:app --reload --port 8000

# Start Celery worker (in separate terminal)
celery -A app.tasks.celery_app worker -l info -B
```

### Frontend

**Requirements:** Node 20+

```bash
cd frontend
npm install
npm run dev              # → http://localhost:3000
```

The Vite dev server proxies `/api/*` → `http://localhost:8000`.

---

## Project Structure

```
shop-management/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, error handlers
│   │   ├── config.py            # Pydantic BaseSettings
│   │   ├── database.py          # Async SQLAlchemy engine + session
│   │   ├── dependencies.py      # JWT auth dependency, role checkers
│   │   ├── models/              # SQLAlchemy ORM models
│   │   │   ├── staff.py         # Staff, ShiftSession
│   │   │   ├── inventory.py     # Item, ItemVariant, Stock, StockAdjustment
│   │   │   ├── procurement.py   # Supplier, PurchaseOrder, PurchaseOrderItem
│   │   │   ├── customers.py     # Customer, LoyaltyTransaction
│   │   │   ├── billing.py       # Invoice, InvoiceItem, Payment, Udhaar
│   │   │   └── settings.py      # Setting (key-value store)
│   │   ├── schemas/             # Pydantic v2 request/response schemas
│   │   ├── routers/             # FastAPI routers (one per domain)
│   │   │   ├── auth.py          # PIN login, JWT token, /me
│   │   │   ├── staff.py         # Staff CRUD + shift sessions
│   │   │   ├── inventory.py     # Items, variants, stock adjustments
│   │   │   ├── procurement.py   # Suppliers + PO lifecycle
│   │   │   ├── customers.py     # Customer CRUD + loyalty/udhaar views
│   │   │   ├── billing.py       # Invoice creation + udhaar settlement
│   │   │   ├── reports.py       # Dashboard, sales, GST, P&L, stock
│   │   │   └── settings.py      # Key-value settings store
│   │   ├── services/
│   │   │   ├── auth_service.py  # JWT + bcrypt helpers
│   │   │   └── billing_service.py # Transactional invoice creation + cancel
│   │   ├── utils/
│   │   │   ├── pdf_generator.py # ReportLab invoice PDF
│   │   │   └── seed.py          # Initial data seeder
│   │   └── tasks/
│   │       ├── celery_app.py    # Celery configuration
│   │       └── celery_tasks.py  # PDF gen, reminders, daily summary, alerts
│   ├── alembic/                 # Database migrations
│   ├── .env                     # Environment variables
│   └── requirements.txt
│
├── frontend/
│   └── src/
│       ├── api/
│       │   ├── client.js        # Axios instance (auth header, 401 redirect)
│       │   └── hooks.js         # TanStack Query hooks for all endpoints
│       ├── store/
│       │   ├── authStore.js     # JWT token + current staff (persisted)
│       │   ├── themeStore.js    # CSS variable theme switcher (persisted)
│       │   └── toastStore.js    # Global toast notification queue
│       ├── components/
│       │   ├── layout/
│       │   │   ├── Layout.jsx   # Collapsible sidebar + topbar
│       │   │   └── ProtectedRoute.jsx
│       │   └── ui/              # Shared: Modal, Toast, Spinner, EmptyState…
│       ├── pages/
│       │   ├── auth/Login.jsx        # PIN numpad login screen
│       │   ├── Dashboard.jsx         # Charts + live stats
│       │   ├── staff/StaffList.jsx
│       │   ├── inventory/            # ItemList, ItemForm, ItemDetail, StockAdjustModal
│       │   ├── billing/              # NewInvoice (keyboard-first), InvoiceList, InvoiceDetail
│       │   ├── customers/            # CustomerList, CustomerDetail
│       │   ├── udhaar/UdhaarList.jsx
│       │   ├── procurement/          # POList, POForm, PODetail, SupplierList
│       │   ├── reports/              # SalesReport, GSTReport, ProfitLoss, StockReport
│       │   └── settings/Settings.jsx # Tabbed: Shop, Invoice, Loyalty, Themes
│       └── utils/format.js      # formatCurrency, formatQty, formatDate…
│
└── docker-compose.yml
```

---

## Key Features

### Billing (New Invoice screen)
- Press `/` anywhere to focus item search
- Real-time GST breakdown (CGST+SGST for intra-state, IGST for inter-state)
- Inline qty/price/discount editing per line
- Multi-mode payment (CASH/UPI/CARD/CHEQUE)
- Walk-in or customer-linked invoices
- Auto udhaar (credit) creation when amount_due > 0
- Loyalty points earned on payment
- PDF download (ReportLab with GST-formatted layout)

### Inventory
- Items with HSN codes, units (PIECE/METRE/KG/ROLL/SET), GST slabs
- Size+color variant support per item
- Atomic stock adjustments with reason codes and audit trail
- Low-stock alerts and reorder level tracking

### Purchase Orders
- DRAFT → SENT → RECEIVED lifecycle
- Receiving a PO atomically updates stock for all line items
- Auto-generated PO numbers (PO-YYYY-NNNN)

### Reports
- Dashboard: live sales + trend chart + payment mode pie + top items
- Sales: date range, group by day/week/month, Recharts bar/area chart
- GST: GSTR-1 style report by HSN code and tax slab
- Profit & Loss: revenue, COGS, gross profit, discounts
- Stock: full stock valuation with LOW/OUT status filter

### Themes
- 6 colour presets (Indigo, Blue, Green, Orange, Purple, Red)
- CSS custom properties applied on `<html>` — instant re-theme without reload

---

## API Reference

Full Swagger docs at `/api/docs` when the server is running.

| Prefix | Description |
|--------|-------------|
| `POST /api/auth/pin-login` | Staff PIN login → JWT |
| `GET /api/auth/me` | Current staff info |
| `GET/POST /api/staff/` | Staff management (ADMIN) |
| `POST /api/sessions/open` | Open shift |
| `GET/POST /api/inventory/items/` | Item catalog |
| `GET /api/inventory/items/search?q=` | Fast item lookup for billing |
| `POST /api/inventory/stock/adjust` | Stock adjustment |
| `GET/POST /api/procurement/suppliers/` | Supplier management |
| `POST /api/procurement/purchase-orders/{id}/receive` | Receive PO + update stock |
| `GET/POST /api/customers/` | Customer management |
| `POST /api/billing/invoices/` | Create invoice (transactional) |
| `GET /api/billing/invoices/{id}/pdf` | Download PDF |
| `POST /api/udhaar/{id}/settle` | Settle credit |
| `GET /api/reports/dashboard` | Dashboard data (Redis-cached 5min) |
| `GET /api/reports/gst?month=YYYY-MM` | GST report |
| `PUT /api/settings/bulk` | Bulk upsert settings |

---

## Environment Variables

```env
DATABASE_URL=postgresql+asyncpg://user:pass@host:5432/shopdb
SECRET_KEY=your-32-char-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=480
REDIS_URL=redis://localhost:6379/0
CELERY_BROKER_URL=redis://localhost:6379/1
MEDIA_DIR=./media
SHOP_STATE=Maharashtra
TWILIO_ACCOUNT_SID=          # optional — for WhatsApp reminders
TWILIO_AUTH_TOKEN=
SMTP_HOST=                   # optional — for email reports
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
```

---

## Running Tests

```bash
cd backend
source venv/bin/activate
pytest --cov=app --cov-report=term-missing -v
```
