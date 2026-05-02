// FILE: src/api/payments/payments.routes.js

import express from 'express';
import * as paymentsController from './payments.controller.js';
import { authenticateToken, requireAdmin } from '../../middleware/auth.middleware.js';

const router = express.Router();

/**
 * @route   GET /api/v1/payments/finance/summary
 * @desc    Finance page stat cards — total paid, farmers paid, pending payouts
 * @access  Admin only
 */
router.get('/payments/finance/summary', authenticateToken, requireAdmin, paymentsController.getFinanceSummary);

/**
 * @route   POST /api/v1/payments/bulk-payout
 * @desc    Mark all (or selected) PENDING payments as PAID
 * @access  Admin only
 */
router.post('/payments/bulk-payout', authenticateToken, requireAdmin, paymentsController.processBulkPayout);

/**
 * @route   POST /api/v1/billing/generate
 * @desc    Generate payment records from unbilled milk collections
 * @access  Admin only
 */
router.post('/billing/generate', authenticateToken, requireAdmin, paymentsController.generateBilling);

/**
 * @route   GET /api/v1/payments/my/summary
 * @desc    Personal payment summary stats for logged-in farmer (total earned, pending, last payout)
 * @access  Authenticated (any role — scoped to own userId)
 */
router.get('/payments/my/summary', authenticateToken, paymentsController.getMyPaymentSummary);

/**
 * @route   GET /api/v1/payments/my
 * @desc    Farmer's own paginated payment history
 * @access  Authenticated (any role — scoped to own userId)
 */
router.get('/payments/my', authenticateToken, paymentsController.getMyPayments);

/**
 * @route   GET /api/v1/payments
 * @desc    Get all payment records with filtering & pagination
 * @access  Admin only
 */
router.get('/payments', authenticateToken, requireAdmin, paymentsController.getAllPayments);

/**
 * @route   GET /api/v1/payments/:id
 * @desc    Get a specific payment by ID
 * @access  Admin only
 */
router.get('/payments/:id', authenticateToken, requireAdmin, paymentsController.getPaymentById);

/**
 * @route   PATCH /api/v1/payments/:id
 * @desc    Update payment status (PENDING | PAID)
 * @access  Admin only
 */
router.patch('/payments/:id', authenticateToken, requireAdmin, paymentsController.updatePaymentStatus);

export default router;
