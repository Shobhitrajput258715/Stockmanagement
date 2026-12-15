# Current Operations and Logistics release

This manifest describes the source delivered with this ZIP. The included ERP source retains its existing modules and architecture. The new department workflow is Operations → Logistics stock transfer and delivery.

## Backend

- Added additive Prisma migration and models for stock entries, invoice files, transfers, receipts, tracking, deliveries and activity history.
- Added authenticated/role protected stock workflow APIs, validators, controller and service.
- Added upload validation for PDF/JPG/JPEG/PNG invoice files up to 10 MB, invoice uniqueness, status transition checks, transactional handover and audit history.
- Reused the existing ERP JWT cookie, role middleware, audit log, Prisma client and centralized error handling.

## Frontend

- Added Operations and Logistics dashboards, stock entry and invoice management, searchable stock lists, history/detail timelines, transfer receipt actions, tracking, and delivery management/history.
- Added direct routes and department role guards using the existing Angular router.
- Updated Operations and Logistics sidebars and login landing routes to present only the requested stock workflow. Legacy Sales, Management, and order-workflow routes were removed from the active app.

## Documentation

- Updated the root README, start guide, deployment guide, API guide and manifests for the stock workflow.
- No real `.env`, database dump, uploaded user documents or dependency caches are included.
