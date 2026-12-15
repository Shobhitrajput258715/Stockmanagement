# Pentagon ERP Operations and Logistics

This release adds a database backed stock workflow to the supplied ERP:

**Operations → Logistics → delivery completion**

Operations records stock and its invoice, then hands the entry to Logistics. Logistics accepts or rejects it, records stock movement, and manages a linked delivery through completion. The rest of the supplied ERP source remains available to its existing roles.

## Start the application

Use Node.js 22 or later and PostgreSQL. From the project root:

1. Copy `ERP Pentagon/Pentagon_erp/.env.example` to `.env` in that backend directory and set `DATABASE_URL` and the existing ERP JWT secrets. Add the frontend origin to `CORS_ORIGINS`.
2. In `ERP Pentagon/Pentagon_erp`, run `npm ci`, `npx prisma validate`, `npx prisma migrate status`, `npx prisma migrate deploy`, `npx prisma generate`, and `npm start`.
3. In `ERP.Frontend`, run `npm ci` and `npm start`.
4. Open `http://localhost:4200` and sign in with an existing Operations or SCM / Logistics account.

Back up the database before applying migrations. The new stock workflow migration is additive. Do not reset an existing database to install this feature.

## Use the workflow

1. In **Operations → New Stock Entry**, enter the invoice and item details and optionally upload a PDF, JPG, JPEG or PNG invoice (up to 10 MB).
2. Review the generated stock ID and saved invoice in Stock Information. Operations can edit a pending or rejected entry.
3. Select **Send** to record the handover. Logistics sees the entry in Incoming Stock.
4. Logistics accepts the entry or rejects it with a reason. Acceptance starts the receiving and tracking history.
5. Logistics adds location/status updates, creates a delivery, and advances it through Assigned → In Transit → Delivered → Completed.
6. Use Stock History, Delivery History and Reports to review activity.

The system prevents duplicate invoice numbers without regard to case, repeated handovers while a transfer is pending, invalid status changes and concurrent duplicate decisions. Invoice bytes are stored in PostgreSQL and served through authenticated endpoints. Status changes use transactions and are recorded in the stock activity timeline and existing AuditLog table.

## Access and setup notes

- Operations pages and APIs require an existing `OPERATIONS_MANAGER` or `OPERATIONS_EXECUTIVE` role (or `SUPER_ADMIN`).
- Logistics pages and APIs require an existing SCM / Supply Chain role (or `SUPER_ADMIN`). API role checks are enforced by the backend as well as frontend guards.
- Set `CORS_ORIGINS` to the exact frontend origin. The development frontend API URL is `http://localhost:4000/api/v1`.
- For deployment, set the production API URL in `ERP.Frontend/src/environments/environment.prod.ts` before building. Configure PostgreSQL backups for invoice documents because their file bytes are stored in the database.
- Existing database data and existing uploaded files are not altered by the new migration.

See `WORKFLOW_API_GUIDE.md` for the stock API and `DEPLOYMENT_README.md` for deployment guidance.
