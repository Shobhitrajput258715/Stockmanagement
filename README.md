# Pentagon ERP — Operations and Logistics Workflow

The supplied ERP now includes a complete Operations → Logistics stock handover workflow. Operations creates a stock entry, records its invoice, and hands the stock to Logistics. Logistics accepts or rejects the transfer, tracks location and processing, and manages delivery through completion.

The source retains the supplied Node.js / Express / Prisma / PostgreSQL backend and Angular frontend. Existing ERP modules remain in the project; the Operations and Logistics workspaces and their navigation focus on stock transfer and delivery.

## Local installation

Prerequisites: Node.js 22 or later, npm, and PostgreSQL.

1. Copy `ERP Pentagon/Pentagon_erp/.env.example` to `ERP Pentagon/Pentagon_erp/.env` and configure `DATABASE_URL`, `JWT_ACCESS_SECRET_KEY`, `JWT_ACCESS_TOKEN_EXPIRY`, `JWT_REFRESH_TOKEN`, `JWT_REFRESH_TOKEN_EXPIRY`, `PORT=4000`, and `CORS_ORIGINS=http://localhost:4200`. Keep real credentials out of source control.
2. In `ERP Pentagon/Pentagon_erp`, run:

   ```powershell
   npm ci
   npx prisma validate
   npx prisma migrate status
   npx prisma migrate deploy
   npx prisma generate
   npm start
   ```

3. In `ERP.Frontend`, run:

   ```powershell
   npm ci
   npm start
   ```

4. Open `http://localhost:4200`. The local frontend uses `http://localhost:4000/api/v1`.

The new migration `20261208120000_operations_logistics_stock_workflow` adds stock entry, invoice document, transfer, receipt, tracking, delivery and activity tables. It does not delete or rewrite existing rows. Back up the database before applying it. Do not run `prisma migrate reset` against an existing ERP database.

## Operations pages

- `/operations` — dashboard metrics, stock overview, recent entries and activity
- `/operations/new-stock` — stock entry and invoice upload
- `/operations/invoices` — invoice search, review, and authenticated file preview/download
- `/operations/stock-information` — search, filters, details, invoice view/download, edits and handover
- `/operations/stock-history` — stock records and their full activity/transfer timeline
- `/operations/sent-to-logistics` — verify and send pending handovers

## Logistics pages

- `/logistics/dashboard-overview` — received, processing, transit, delivery and completion metrics
- `/logistics/incoming-stock` — accept or reject Operations handovers (rejection reason required)
- `/logistics/received-stock` — stock accepted by Logistics
- `/logistics/stock-tracking` — current location and processing timeline
- `/logistics/delivery-management` — create and update linked deliveries
- `/logistics/delivery-history` — delivered, completed and failed deliveries

Operations is the only stock creation entry point. Only transferred stock appears in Logistics, where staff can receive, reject, track and deliver it. The legacy Sales, Management and order workflow pages and generic order workflow API are not active. Existing unrelated ERP modules and APIs remain unchanged.

## API and access

All stock API endpoints use `/api/v1/stock-workflow`. API requests reuse the existing cookie JWT authentication. Operations APIs require `OPERATIONS_MANAGER` or `OPERATIONS_EXECUTIVE` (or `SUPER_ADMIN`); Logistics APIs require an existing SCM / Supply Chain role (or `SUPER_ADMIN`). Authorization is checked on the backend.

Invoice uploads accept PDF/JPG/JPEG/PNG up to 10 MB. The API checks the file signature and MIME type and stores the file bytes and metadata in PostgreSQL. Access to invoice files uses authenticated routes. See `WORKFLOW_API_GUIDE.md` for endpoint details.

## Verification

Run backend checks from `ERP Pentagon/Pentagon_erp`:

```powershell
npm run test:workflow
npm run test:logistics
npm run test:stock-workflow
```

Run the Angular production build from `ERP.Frontend`:

```powershell
npm run build
```

These checks require the dependencies in each package lock file. The live workflow also needs an ERP database with existing Operations and SCM / Logistics users. Applying a migration and running the source locally does not deploy it to a hosted environment.
