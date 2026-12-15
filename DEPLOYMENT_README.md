# Deployment — Pentagon ERP Operations and Logistics

## Required configuration

Configure the backend from `ERP Pentagon/Pentagon_erp/.env.example`:

- `DATABASE_URL`: PostgreSQL connection string.
- `JWT_ACCESS_SECRET_KEY`, `JWT_ACCESS_TOKEN_EXPIRY`, `JWT_REFRESH_TOKEN`, `JWT_REFRESH_TOKEN_EXPIRY`: the existing ERP JWT configuration.
- `PORT`: backend port (4000 for the local frontend default; compose uses 3000 internally).
- `CORS_ORIGINS`: comma separated exact frontend origins.
- Existing Redis, Cloudinary and attendance settings if those original ERP features are in use.

Do not place production credentials in the ZIP, README, or frontend. Set the production API URL in `ERP.Frontend/src/environments/environment.prod.ts` before the production build. Use HTTPS in production so the ERP secure cookies are sent.

## Database rollout

1. Back up the existing PostgreSQL database.
2. Review `npx prisma migrate status` and resolve existing migration drift before deployment.
3. Run `npx prisma validate`, `npx prisma migrate deploy`, and `npx prisma generate` from `ERP Pentagon/Pentagon_erp`.
4. Start the backend with `npm start` and verify `/health`.
5. Build and deploy the Angular frontend from `ERP.Frontend` using `npm ci` and `npm run build`.

The Operations/Logistics migration `20261208120000_operations_logistics_stock_workflow` is additive. It creates stock entries, invoice documents, transfers, receipts, tracking events, deliveries and activity records. It does not reset existing tables. Invoice file bytes are in PostgreSQL, so database backup and retention policy cover these documents.

## Docker Compose

`compose.production.yml` expects the backend `.env` file and the PostgreSQL service/host in `DATABASE_URL` to already be configured. Confirm the frontend API URL, CORS origin, secure cookie settings, database reachability and backup policy before using the compose file. The compose file does not provision or migrate a database automatically; run Prisma migrations as a controlled deployment step.

## Operational smoke check

After deployment, sign in with existing Operations and SCM/Logistics users. Create a stock entry and invoice, send it, accept/reject it as Logistics, update tracking, create a delivery, and move the delivery through its valid status path. Verify activity history and an authenticated invoice preview. Confirm API access fails for roles outside the route's allowed department.
