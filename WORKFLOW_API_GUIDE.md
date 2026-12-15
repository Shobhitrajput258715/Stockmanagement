# Operations → Logistics Stock Workflow API

Base path: `/api/v1/stock-workflow`. All routes require the ERP `access_token` cookie. JSON success responses use `{ "success": true, "data": ... }`; list responses also include `pagination`. Validation errors return 422. Conflicts such as duplicate invoices and invalid transitions return 409.

## Role access

- Operations: `OPERATIONS_MANAGER`, `OPERATIONS_EXECUTIVE`, `SUPER_ADMIN`.
- Logistics: `SCM_MANAGER`, `SCM_EXECUTIVE`, `SCM_DIRECTOR`, `SUPPLY_CHAIN_DIRECTOR`, `SUPPLY_CHAIN_EXECUTIVE`, `SUPER_ADMIN`.
- Stock reads are available to both role groups.

## Operations endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/operations/dashboard` | Operations metrics, status overview, recent entries and activities |
| GET | `/entries` | Search/list entries; supports `search`, comma separated `status`, `transferred=true` for transfer history, `from`, `to`, `page`, `limit`, `sortBy`, `sortOrder` |
| POST | `/entries` | Create a stock entry; multipart form fields follow the Stock Entry fields below; optional file field `invoice` |
| GET | `/entries/:id` | Stock entry detail, transfer/receiving/tracking/delivery/activity history |
| PATCH | `/entries/:id` | Edit an Operations entry while it is pending or rejected |
| DELETE | `/entries/:id` | Delete an untransferred pending entry; entries with handover or Logistics history are protected |
| POST | `/entries/:id/invoice` | Upload/replace an invoice using multipart field `invoice` |
| POST | `/entries/:id/send` | Confirm handover and record optional `{ "remarks": "..." }` |
| GET | `/entries/:id/invoice` | Authenticated inline preview/download response |

Required entry fields: `invoiceNumber`, `supplierName`, `itemName`, positive integer `quantity`, `unit`, `warehouse`. Optional fields: `invoiceDate`, `supplierContact`, `itemDescription`, `category`, `unitPrice`, `totalAmount`, `receivedDate`, and `remarks`. Invoice numbers are trimmed and checked case-insensitively for duplicates. When `unitPrice` is supplied without `totalAmount`, total amount is calculated from quantity.

Invoice uploads accept PDF, JPG/JPEG and PNG up to 10 MB. The backend checks both declared MIME type and file signature. File bytes and original safe filename metadata are stored in the `StockInvoiceDocument` table.

## Logistics endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/logistics/dashboard` | Incoming, received, processing, transit and delivery metrics |
| GET | `/entries?status=SENT_TO_LOGISTICS` | Incoming stock queue |
| POST | `/entries/:id/accept` | Accept an incoming handover; optional `{ "remarks": "..." }` |
| POST | `/entries/:id/reject` | Reject an incoming handover; required `{ "reason": "..." }` |
| POST | `/entries/:id/tracking` | Add `{ "status": "PROCESSING"|"IN_TRANSIT", "location": "...", "remarks": "..." }` |
| GET | `/deliveries` | Search/filter deliveries; supports `search`, comma separated `status`, `from`, `to`, `page`, `limit` |
| POST | `/deliveries` | Create a delivery linked to accepted stock |
| GET | `/deliveries/:id` | Delivery detail with linked stock history |
| PATCH | `/deliveries/:id` | Update delivery details or advance its status |

Delivery creation requires `stockEntryId`, `deliveryDate`, `destination` and `receiverName`; optional fields include `receiverContact`, `transportDetails`, `trackingNumber` and `remarks`. Allowed transitions are `PENDING → ASSIGNED → IN_TRANSIT → DELIVERED → COMPLETED`, with `FAILED → ASSIGNED` for a retry. Failure is available from `ASSIGNED` or `IN_TRANSIT`. Only one active delivery is allowed per stock entry.

## Workflow status transitions

`PENDING → SENT_TO_LOGISTICS → RECEIVED → PROCESSING → IN_TRANSIT → DELIVERED → COMPLETED`

Logistics may reject `SENT_TO_LOGISTICS` stock. The rejection reason and user remain in receipt history. Operations can edit rejected stock, which returns it to `PENDING` before a new handover. Accepted stock fields are read-only to Operations. Duplicate/invalid handovers and transitions are rejected in transactional service methods.

Every state change creates a `StockActivity` row and a record in the existing ERP `AuditLog`. Tracking and receiving details are retained in their own event tables. Dashboards use live database aggregates.
