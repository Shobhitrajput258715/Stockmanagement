import { test, mock, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

process.env.JWT_ACCESS_SECRET_KEY = 'stock-workflow-test-secret';
process.env.NODE_ENV = 'test';

const names = ['user', 'stockEntry', 'stockInvoiceDocument', 'stockTransfer', 'stockReceipt', 'stockTrackingEvent', 'stockDelivery', 'stockActivity', 'auditLog'];
const db = {};
const rows = Object.fromEntries(names.map(name => [name, name === 'user' ? [{ id: 1, name: 'Test User', empcode: 'TEST1' }, { id: 2, name: 'Logistics User', empcode: 'TEST2' }] : []]));
const sequence = Object.fromEntries(names.map(name => [name, rows[name].length]));

function table(name) { return rows[name]; }
function matches(name, row, where = {}) {
  return Object.entries(where).every(([key, expected]) => {
    if (key === 'AND') return expected.every(item => matches(name, row, item));
    if (key === 'OR') return expected.some(item => matches(name, row, item));
    if (key === 'transfers' && expected.some) return rows.stockTransfer.some(transfer => transfer.stockEntryId === row.id);
    const actual = row[key];
    if (expected && typeof expected === 'object' && !(expected instanceof Date)) {
      if ('in' in expected) return expected.in.includes(actual);
      if ('notIn' in expected) return !expected.notIn.includes(actual);
      if ('contains' in expected) return String(actual || '').toLowerCase().includes(expected.contains.toLowerCase());
      if ('gte' in expected && !(actual >= expected.gte)) return false;
      if ('lt' in expected && !(actual < expected.lt)) return false;
      return true;
    }
    return actual === expected;
  });
}

function expose(name, row) {
  if (!row) return null;
  if (name === 'stockInvoiceDocument') return { ...row };
  const result = { ...row };
  if (name === 'stockEntry') {
    result.createdBy = rows.user.find(user => user.id === row.createdById) || null;
    const document = rows.stockInvoiceDocument.find(item => item.stockEntryId === row.id);
    result.invoiceDocument = document ? { id: document.id, fileName: document.fileName, mimeType: document.mimeType, size: document.size, createdAt: document.createdAt } : null;
    result.transfers = rows.stockTransfer.filter(item => item.stockEntryId === row.id).sort((a, b) => b.transferAt - a.transferAt).map(item => ({ ...item, sentBy: rows.user.find(user => user.id === item.sentById) }));
    result.receipts = rows.stockReceipt.filter(item => item.stockEntryId === row.id).sort((a, b) => b.receivedAt - a.receivedAt).map(item => ({ ...item, receivedBy: rows.user.find(user => user.id === item.receivedById) }));
    result.trackingEvents = rows.stockTrackingEvent.filter(item => item.stockEntryId === row.id).sort((a, b) => b.createdAt - a.createdAt).map(item => ({ ...item, createdBy: rows.user.find(user => user.id === item.createdById) }));
    result.deliveries = rows.stockDelivery.filter(item => item.stockEntryId === row.id);
    result.activities = rows.stockActivity.filter(item => item.stockEntryId === row.id).sort((a, b) => b.createdAt - a.createdAt).map(item => ({ ...item, performedBy: rows.user.find(user => user.id === item.performedById) }));
  }
  if (name === 'stockDelivery') result.stockEntry = expose('stockEntry', rows.stockEntry.find(entry => entry.id === row.stockEntryId));
  return result;
}

for (const name of names) {
  db[name] = {
    findUnique: async ({ where, select } = {}) => {
      const row = table(name).find(item => matches(name, item, where));
      if (!row) return null;
      if (name === 'stockInvoiceDocument' && select) return Object.fromEntries(Object.keys(select).map(key => [key, row[key]]));
      return expose(name, row);
    },
    findMany: async (options = {}) => {
      let result = table(name).filter(row => matches(name, row, options.where));
      if (options.orderBy) {
        const [key, direction] = Object.entries(options.orderBy)[0];
        result = result.sort((a, b) => direction === 'asc' ? String(a[key] ?? '').localeCompare(String(b[key] ?? '')) : String(b[key] ?? '').localeCompare(String(a[key] ?? '')));
      }
      result = result.slice(options.skip || 0, (options.skip || 0) + (options.take || 1000));
      return result.map(row => expose(name, row));
    },
    count: async ({ where } = {}) => table(name).filter(row => matches(name, row, where)).length,
    create: async ({ data }) => {
      if (name === 'stockEntry' && table(name).some(row => row.invoiceKey === data.invoiceKey)) {
        const error = new Error('Unique constraint'); error.code = 'P2002'; throw error;
      }
      const row = { id: ++sequence[name], createdAt: new Date(), updatedAt: new Date(), ...data };
      if (name === 'stockDelivery') row.status ||= 'PENDING';
      table(name).push(row);
      return expose(name, row);
    },
    update: async ({ where, data }) => {
      const row = table(name).find(item => matches(name, item, where));
      if (!row) { const error = new Error('Missing row'); error.code = 'P2025'; throw error; }
      for (const [key, value] of Object.entries(data)) if (value !== undefined) row[key] = value;
      if ('updatedAt' in row) row.updatedAt = new Date();
      return expose(name, row);
    },
    deleteMany: async ({ where } = {}) => {
      const before = table(name).length;
      rows[name] = table(name).filter(row => !matches(name, row, where));
      return { count: before - rows[name].length };
    },
    delete: async ({ where } = {}) => {
      const index = table(name).findIndex(row => matches(name, row, where));
      if (index < 0) { const error = new Error('Missing row'); error.code = 'P2025'; throw error; }
      return expose(name, table(name).splice(index, 1)[0]);
    },
    upsert: async ({ where, create, update }) => {
      const row = table(name).find(item => matches(name, item, where));
      if (row) { Object.assign(row, update); return expose(name, row); }
      const created = { id: ++sequence[name], createdAt: new Date(), ...create };
      table(name).push(created);
      return expose(name, created);
    },
    groupBy: async ({ by }) => {
      const grouped = new Map();
      for (const row of table(name)) {
        const key = row[by[0]];
        grouped.set(key, (grouped.get(key) || []).concat(row));
      }
      return [...grouped].map(([key, items]) => ({ [by[0]]: key, _count: { _all: items.length }, _sum: { quantity: items.reduce((sum, item) => sum + (item.quantity || 0), 0) } }));
    },
  };
}

db.stockInvoiceDocument.findUnique = async ({ where, select }) => {
  const row = rows.stockInvoiceDocument.find(item => matches('stockInvoiceDocument', item, where));
  if (!row) return null;
  return select ? Object.fromEntries(Object.keys(select).map(key => [key, row[key]])) : { ...row };
};
const createStockEntry = db.stockEntry.create;
db.stockEntry.create = async ({ data }) => {
  const nestedInvoice = data.invoiceDocument?.create;
  const entryData = { ...data };
  delete entryData.invoiceDocument;
  entryData.status ||= 'PENDING';
  const created = await createStockEntry({ data: entryData });
  if (nestedInvoice) rows.stockInvoiceDocument.push({ id: ++sequence.stockInvoiceDocument, stockEntryId: created.id, createdAt: new Date(), ...nestedInvoice });
  return expose('stockEntry', rows.stockEntry.find(row => row.id === created.id));
};
db.$transaction = async argument => typeof argument === 'function' ? argument(db) : Promise.all(argument);

mock.module('../src/config/db.js', { defaultExport: db });
const { default: app } = await import('../src/app.js');
const { default: swagger } = await import('../src/swagger.js');
const server = app.listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));
after(() => server.close());

const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/stock-workflow`;
const token = role => jwt.sign({ id: role.startsWith('SCM') ? 2 : 1, roles: [role] }, process.env.JWT_ACCESS_SECRET_KEY);
async function call(path, { role = 'OPERATIONS_MANAGER', method = 'GET', body } = {}) {
  const headers = {};
  if (role) headers.Cookie = `access_token=${token(role)}`;
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${baseUrl}${path}`, { method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
  const data = response.headers.get('content-type')?.includes('application/json') ? await response.json() : null;
  return { response, data };
}

function entryForm(invoiceNumber, invoice) {
  const form = new FormData();
  for (const [key, value] of Object.entries({ invoiceNumber, supplierName: 'Example Supplier', itemName: 'Display Unit', quantity: '3', unit: 'pcs', warehouse: 'Main Warehouse', unitPrice: '50.00' })) form.append(key, value);
  if (invoice) form.append('invoice', new Blob([invoice], { type: 'application/pdf' }), 'invoice.pdf');
  return form;
}

test('department role protection and invoice-backed stock creation', async () => {
  assert.equal((await call('/operations/dashboard', { role: null })).response.status, 401);
  assert.equal((await call('/entries', { role: 'SCM_MANAGER', method: 'POST', body: entryForm('INV-DENIED') })).response.status, 403);

  const pdf = Buffer.from('%PDF-1.4\nTest invoice');
  const created = await call('/entries', { method: 'POST', body: entryForm('INV-100', pdf) });
  assert.equal(created.response.status, 201);
  const entry = created.data.data;
  assert.match(entry.entryNumber, /^STK-\d{8}-[A-F0-9]{8}$/);
  assert.equal(entry.invoiceNumber, 'INV-100');
  assert.equal(Number(entry.totalAmount), 150);
  assert.equal(entry.status, 'PENDING');
  assert.equal(entry.invoiceDocument.fileName, 'invoice.pdf');

  const duplicate = await call('/entries', { method: 'POST', body: entryForm('inv-100') });
  assert.equal(duplicate.response.status, 409);
  const invalid = await call('/entries', { method: 'POST', body: entryForm('INV-BAD', Buffer.from('not a PDF')) });
  assert.equal(invalid.response.status, 400);

  const invoiceResponse = await fetch(`${baseUrl}/entries/${entry.id}/invoice`, { headers: { Cookie: `access_token=${token('SCM_MANAGER')}` } });
  assert.equal(invoiceResponse.status, 200);
  assert.equal(invoiceResponse.headers.get('content-type'), 'application/pdf');
  assert.deepEqual(Buffer.from(await invoiceResponse.arrayBuffer()), pdf);
  const search = await call('/entries?search=inv-100');
  assert.equal(search.data.pagination.total, 1);
  assert.equal(search.data.data[0].invoiceNumber, 'INV-100');
  const disposable = await call('/entries', { method: 'POST', body: entryForm('INV-DELETE') });
  assert.equal((await call(`/entries/${disposable.data.data.id}`, { method: 'DELETE' })).response.status, 200);
  assert.equal((await call(`/entries/${disposable.data.data.id}`)).response.status, 404);
});

test('handover, acceptance, tracking, delivery transitions and activity history', async () => {
  const created = await call('/entries', { method: 'POST', body: entryForm('INV-200') });
  const id = created.data.data.id;
  assert.equal((await call(`/entries/${id}/send`, { method: 'POST', body: { remarks: 'Handover verified' } })).data.data.status, 'SENT_TO_LOGISTICS');
  assert.equal((await call(`/entries/${id}`, { method: 'DELETE' })).response.status, 409);
  assert.equal((await call(`/entries/${id}/send`, { method: 'POST', body: {} })).response.status, 409);
  assert.equal((await call(`/entries/${id}/accept`, { role: 'OPERATIONS_MANAGER', method: 'POST', body: {} })).response.status, 403);
  assert.equal((await call(`/entries/${id}/accept`, { role: 'SCM_MANAGER', method: 'POST', body: {} })).data.data.status, 'RECEIVED');
  assert.equal((await call(`/entries/${id}/accept`, { role: 'SCM_MANAGER', method: 'POST', body: {} })).response.status, 409);
  assert.equal((await call(`/entries/${id}/tracking`, { role: 'SCM_MANAGER', method: 'POST', body: { status: 'PROCESSING', location: 'Receiving bay' } })).data.data.status, 'PROCESSING');

  const delivery = await call('/deliveries', { role: 'SCM_MANAGER', method: 'POST', body: { stockEntryId: id, deliveryDate: '2026-12-10', destination: 'Site A', receiverName: 'Receiver A', receiverContact: '1234567890', trackingNumber: 'TRK-200' } });
  assert.equal(delivery.response.status, 201);
  const deliveryId = delivery.data.data.id;
  assert.equal((await call(`/deliveries/${deliveryId}`, { role: 'SCM_MANAGER', method: 'PATCH', body: { status: 'DELIVERED' } })).response.status, 409);
  for (const status of ['ASSIGNED', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED']) {
    const updated = await call(`/deliveries/${deliveryId}`, { role: 'SCM_MANAGER', method: 'PATCH', body: { status } });
    assert.equal(updated.response.status, 200, `expected status ${status}`);
  }
  const detail = await call(`/entries/${id}`, { role: 'SCM_MANAGER' });
  assert.equal(detail.data.data.status, 'COMPLETED');
  assert.equal(detail.data.data.transfers.length, 1);
  assert.equal(detail.data.data.receipts[0].status, 'ACCEPTED');
  assert.ok(detail.data.data.trackingEvents.length >= 3);
  assert.ok(detail.data.data.activities.some(activity => activity.action === 'STOCK_SENT_TO_LOGISTICS'));
  assert.ok(detail.data.data.activities.some(activity => activity.action === 'DELIVERY_COMPLETED'));
  assert.ok(rows.auditLog.length >= detail.data.data.activities.length);
});

test('rejection requires a reason and can be corrected before resubmission', async () => {
  const created = await call('/entries', { method: 'POST', body: entryForm('INV-300') });
  const id = created.data.data.id;
  await call(`/entries/${id}/send`, { method: 'POST', body: {} });
  assert.equal((await call(`/entries/${id}/reject`, { role: 'SCM_MANAGER', method: 'POST', body: {} })).response.status, 422);
  const rejected = await call(`/entries/${id}/reject`, { role: 'SCM_MANAGER', method: 'POST', body: { reason: 'Incorrect quantity' } });
  assert.equal(rejected.data.data.status, 'REJECTED');
  assert.equal(rejected.data.data.receipts[0].remarks, 'Incorrect quantity');
  const corrected = await call(`/entries/${id}`, { method: 'PATCH', body: { quantity: 4, remarks: 'Quantity verified' } });
  assert.equal(corrected.data.data.status, 'PENDING');
  assert.equal(corrected.data.data.quantity, 4);
  assert.equal((await call(`/entries/${id}/send`, { method: 'POST', body: {} })).data.data.status, 'SENT_TO_LOGISTICS');
});

test('department dashboards and Swagger expose live stock workflow data', async () => {
  const operations = await call('/operations/dashboard');
  assert.equal(operations.response.status, 200);
  assert.equal(operations.data.data.totalStockEntries, 3);
  assert.equal(operations.data.data.completedStockEntries, 1);
  assert.equal(operations.data.data.stockSentToLogistics, 2);
  const logistics = await call('/logistics/dashboard', { role: 'SCM_MANAGER' });
  assert.equal(logistics.data.data.totalReceivedStock, 1);
  assert.equal(logistics.data.data.completedDeliveries, 1);
  const reports = await call('/reports', { role: 'SCM_MANAGER' });
  assert.ok(reports.data.data.entries.some(row => row.status === 'COMPLETED' && row.count === 1));
  const transferHistory = await call('/entries?transferred=true');
  assert.equal(transferHistory.data.pagination.total, 2);
  assert.ok(swagger.paths['/stock-workflow/entries']?.post);
  assert.ok(swagger.paths['/stock-workflow/entries/{id}/reject']?.post);
  assert.ok(swagger.paths['/stock-workflow/deliveries/{id}']?.patch);
});
