// FILE: src/api/inventory/inventory.routes.js
import { Router } from 'express';
import { authenticateToken, requireAdmin } from '../../middleware/auth.middleware.js';
import {
    getInventoryStats,
    getAllInventoryItems,
    getInventoryItemById,
    createInventoryItem,
    updateInventoryItem,
    adjustStock,
    deleteInventoryItem,
    getItemLogs,
} from './inventory.controller.js';

const router = Router();

// All routes require authentication and admin role
router.use(authenticateToken);
router.use(requireAdmin);

// Stats endpoint
router.get('/stats', getInventoryStats);

// CRUD operations
router.get('/', getAllInventoryItems);
router.get('/:id', getInventoryItemById);
router.post('/', createInventoryItem);
router.patch('/:id', updateInventoryItem);
router.delete('/:id', deleteInventoryItem);

// Stock adjustment (critical - creates audit log)
router.patch('/:id/adjust', adjustStock);

// Audit logs
router.get('/:id/logs', getItemLogs);

export default router;
