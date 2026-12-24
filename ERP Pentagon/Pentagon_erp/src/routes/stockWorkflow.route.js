import express from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import authMiddleware from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/logistics.middleware.js';
import { dispatchRoles, operationsRoles } from '../services/workflow.service.js';
import * as c from '../controllers/stockWorkflow.controller.js';

const router = express.Router();
const stockRoles = [...new Set([...operationsRoles, ...dispatchRoles])];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 20, fieldSize: 20000 },
});
const uploadLimit = rateLimit({ windowMs: 60000, limit: 20, standardHeaders: true, legacyHeaders: false });

router.use(authMiddleware);

router.get('/operations/dashboard', requireRoles(operationsRoles), c.operationsDashboard);
router.get('/logistics/dashboard', requireRoles(dispatchRoles), c.logisticsDashboard);

router.get('/entries', requireRoles(stockRoles), c.listEntries);
router.post('/entries', requireRoles(operationsRoles), uploadLimit, upload.single('invoice'), c.createEntry);
router.get('/entries/:id', requireRoles(stockRoles), c.getEntry);
router.patch('/entries/:id', requireRoles(operationsRoles), c.updateEntry);
router.delete('/entries/:id', requireRoles(operationsRoles), c.deleteEntry);
router.post('/entries/:id/invoice', requireRoles(operationsRoles), uploadLimit, upload.single('invoice'), c.attachInvoice);
router.get('/entries/:id/invoice', requireRoles(stockRoles), c.invoice);
router.post('/entries/:id/send', requireRoles(operationsRoles), c.sendToLogistics);
router.post('/entries/:id/accept', requireRoles(dispatchRoles), c.acceptStock);
router.post('/entries/:id/reject', requireRoles(dispatchRoles), c.rejectStock);
router.post('/entries/:id/tracking', requireRoles(dispatchRoles), c.addTracking);

router.get('/deliveries', requireRoles(dispatchRoles), c.listDeliveries);
router.post('/deliveries', requireRoles(dispatchRoles), c.createDelivery);
router.get('/deliveries/:id', requireRoles(dispatchRoles), c.getDelivery);
router.patch('/deliveries/:id', requireRoles(dispatchRoles), c.updateDelivery);
router.get('/stock-outs', requireRoles(stockRoles), c.listStockOuts);

export default router;
