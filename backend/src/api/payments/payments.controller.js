// FILE: src/api/payments/payments.controller.js

import prisma from '../../config/prisma.js';

// Milk rate per liter (can be made configurable)
const MILK_RATE_PER_LITER = 35;

/**
 * GET /api/v1/payments/finance/summary
 * Finance page — stat cards:
 *   - totalPaidThisMonth  (sum of PAID payments in current calendar month)
 *   - farmersPaidThisMonth (distinct farmer count with PAID payment this month)
 *   - pendingAmount       (sum of all PENDING payment amounts)
 *   - pendingCount        (number of PENDING payments)
 *   - paidVsLastMonth     (% change vs previous month's total PAID)
 * @access Admin only
 */
const getFinanceSummary = async (req, res) => {
  try {
    const now = new Date();

    // Current month boundaries
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Previous month boundaries
    const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthEnd   = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    const [currentMonthData, prevMonthData, pendingData, farmersPaid] = await Promise.all([
      // Current month PAID aggregate
      prisma.payment.aggregate({
        where: {
          status: 'PAID',
          createdAt: { gte: monthStart, lte: monthEnd },
        },
        _sum: { amount: true },
        _count: true,
      }),

      // Previous month PAID aggregate
      prisma.payment.aggregate({
        where: {
          status: 'PAID',
          createdAt: { gte: prevMonthStart, lte: prevMonthEnd },
        },
        _sum: { amount: true },
      }),

      // All PENDING payments aggregate
      prisma.payment.aggregate({
        where: { status: 'PENDING' },
        _sum: { amount: true },
        _count: true,
      }),

      // Distinct farmers who received a PAID payment this month
      prisma.payment.groupBy({
        by: ['userId'],
        where: {
          status: 'PAID',
          createdAt: { gte: monthStart, lte: monthEnd },
        },
      }),
    ]);

    const totalPaidThisMonth  = currentMonthData._sum.amount ?? 0;
    const prevMonthTotal      = prevMonthData._sum.amount ?? 0;
    const pendingAmount       = pendingData._sum.amount ?? 0;
    const pendingCount        = pendingData._count;
    const farmersPaidCount    = farmersPaid.length;

    // % change vs last month (avoid div-by-zero)
    const paidVsLastMonth = prevMonthTotal === 0
      ? null
      : (((totalPaidThisMonth - prevMonthTotal) / prevMonthTotal) * 100).toFixed(1);

    res.json({
      totalPaidThisMonth,
      farmersPaidThisMonth: farmersPaidCount,
      pendingAmount,
      pendingCount,
      paidVsLastMonth: paidVsLastMonth !== null ? parseFloat(paidVsLastMonth) : null,
    });
  } catch (error) {
    console.error('Finance summary error:', error);
    res.status(500).json({ error: 'Failed to fetch finance summary' });
  }
};

/**
 * POST /api/v1/payments/bulk-payout
 * Mark all PENDING payments as PAID in one operation.
 * Optionally accepts { paymentIds: string[] } to target specific records.
 * @access Admin only
 */
const processBulkPayout = async (req, res) => {
  try {
    const { paymentIds } = req.body; // optional array of specific IDs

    const where = paymentIds && paymentIds.length > 0
      ? { id: { in: paymentIds }, status: 'PENDING' }
      : { status: 'PENDING' };

    const result = await prisma.payment.updateMany({
      where,
      data: { status: 'PAID' },
    });

    res.json({
      message: `Successfully processed ${result.count} payment(s)`,
      processedCount: result.count,
    });
  } catch (error) {
    console.error('Bulk payout error:', error);
    res.status(500).json({ error: 'Failed to process bulk payout' });
  }
};

/**
 * Generate payment records from unbilled milk collections
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const generateBilling = async (req, res) => {
  try {
    const { periodStartDate, periodEndDate, ratePerLiter = MILK_RATE_PER_LITER } = req.body;

    // Validate inputs
    if (!periodStartDate || !periodEndDate) {
      return res.status(400).json({ 
        error: 'periodStartDate and periodEndDate are required' 
      });
    }

    const startDate = new Date(periodStartDate);
    const endDate = new Date(periodEndDate);

    if (startDate >= endDate) {
      return res.status(400).json({ 
        error: 'periodStartDate must be before periodEndDate' 
      });
    }

    if (typeof ratePerLiter !== 'number' || ratePerLiter <= 0) {
      return res.status(400).json({ 
        error: 'ratePerLiter must be a positive number' 
      });
    }

    // Find all unbilled milk collections within the period
    const unbilledCollections = await prisma.milkCollection.findMany({
      where: {
        isBilled: false,
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    if (unbilledCollections.length === 0) {
      return res.status(200).json({ 
        message: 'No unbilled milk collections found for the specified period',
        paymentsGenerated: []
      });
    }

    // Group collections by user
    const collectionsByUser = unbilledCollections.reduce((acc, collection) => {
      const userId = collection.userId;
      if (!acc[userId]) {
        acc[userId] = {
          user: collection.user,
          collections: [],
          totalQuantity: 0
        };
      }
      acc[userId].collections.push(collection);
      acc[userId].totalQuantity += collection.quantity;
      return acc;
    }, {});

    const generatedPayments = [];
    const collectionIdsToUpdate = [];

    // Use transaction to ensure data consistency
    await prisma.$transaction(async (tx) => {
      // Create payment records for each user
      for (const [userId, userData] of Object.entries(collectionsByUser)) {
        const amount = userData.totalQuantity * ratePerLiter;
        
        const payment = await tx.payment.create({
          data: {
            userId,
            amount,
            periodStartDate: startDate,
            periodEndDate: endDate,
            status: 'PENDING'
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        });

        generatedPayments.push({
          ...payment,
          totalQuantity: userData.totalQuantity,
          ratePerLiter,
          collectionsCount: userData.collections.length
        });

        // Collect collection IDs to mark as billed
        userData.collections.forEach(collection => {
          collectionIdsToUpdate.push(collection.id);
        });
      }

      // Mark all collections as billed
      await tx.milkCollection.updateMany({
        where: {
          id: {
            in: collectionIdsToUpdate
          }
        },
        data: {
          isBilled: true
        }
      });
    });

    res.status(201).json({
      message: `Successfully generated ${generatedPayments.length} payment records`,
      paymentsGenerated: generatedPayments,
      summary: {
        totalFarmers: generatedPayments.length,
        totalCollections: collectionIdsToUpdate.length,
        totalAmount: generatedPayments.reduce((sum, payment) => sum + payment.amount, 0),
        periodStartDate,
        periodEndDate,
        ratePerLiter
      }
    });

  } catch (error) {
    console.error('Generate billing error:', error);
    res.status(500).json({ error: 'Failed to generate billing' });
  }
};

/**
 * GET /api/v1/payments
 * Get all payment records with filtering and pagination.
 * Returns a display-friendly sequential ID (PAY-001 style) based on row rank.
 * @access Admin only
 */
const getAllPayments = async (req, res) => {
  try {
    const {
      userId,
      status,
      startDate,
      endDate,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    // Build where clause
    const where = {};

    if (userId) where.userId = userId;

    if (status && ['PENDING', 'PAID'].includes(status.toUpperCase())) {
      where.status = status.toUpperCase();
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate)   where.createdAt.lte = new Date(endDate);
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    // Sort validation
    const validSortFields = ['createdAt', 'amount', 'periodStartDate', 'periodEndDate'];
    const orderBy = validSortFields.includes(sortBy)
      ? { [sortBy]: sortOrder === 'asc' ? 'asc' : 'desc' }
      : { createdAt: 'desc' };

    const [payments, totalCount, summary, statusSummary] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy,
        skip,
        take,
      }),
      prisma.payment.count({ where }),
      prisma.payment.aggregate({
        where,
        _sum: { amount: true },
        _count: true,
      }),
      prisma.payment.groupBy({
        by: ['status'],
        where,
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    // Attach a display ID: PAY-001, PAY-002 … based on global position
    const globalOffset = skip + 1; // rank of the first row on this page
    const paymentsWithDisplayId = payments.map((p, i) => ({
      ...p,
      displayId: `PAY-${String(globalOffset + i).padStart(3, '0')}`,
    }));

    const totalPages = Math.ceil(totalCount / take);

    res.json({
      payments: paymentsWithDisplayId,
      summary: {
        totalAmount: summary._sum.amount ?? 0,
        totalRecords: summary._count,
        statusBreakdown: statusSummary.reduce((acc, item) => {
          acc[item.status] = { count: item._count, amount: item._sum.amount ?? 0 };
          return acc;
        }, {}),
      },
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalCount,
        hasNextPage: parseInt(page) < totalPages,
        hasPrevPage: parseInt(page) > 1,
      },
    });
  } catch (error) {
    console.error('Get all payments error:', error);
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
};

/**
 * Get a specific payment by ID
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const getPaymentById = async (req, res) => {
  try {
    const { id } = req.params;

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    res.json({ payment });

  } catch (error) {
    console.error('Get payment by ID error:', error);
    res.status(500).json({ error: 'Failed to fetch payment' });
  }
};

/**
 * Update payment status
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Validate status
    if (!status || !['PENDING', 'PAID'].includes(status.toUpperCase())) {
      return res.status(400).json({ 
        error: 'Status must be either PENDING or PAID' 
      });
    }

    // Check if payment exists
    const existingPayment = await prisma.payment.findUnique({
      where: { id }
    });

    if (!existingPayment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    // Update payment status
    const updatedPayment = await prisma.payment.update({
      where: { id },
      data: { status: status.toUpperCase() },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    res.json({
      message: 'Payment status updated successfully',
      payment: updatedPayment
    });

  } catch (error) {
    console.error('Update payment status error:', error);
    res.status(500).json({ error: 'Failed to update payment status' });
  }
};

/**
 * GET /api/v1/payments/my
 * Returns paginated payments for the currently logged-in farmer.
 * Supports same filters as getAllPayments (status, startDate, endDate, page, limit).
 * @access Authenticated (any role — scoped to own userId)
 */
const getMyPayments = async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      status,
      startDate,
      endDate,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const where = { userId }; // always scoped to this farmer

    if (status && ['PENDING', 'PAID'].includes(status.toUpperCase())) {
      where.status = status.toUpperCase();
    }
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate)   where.createdAt.lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);
    const validSortFields = ['createdAt', 'amount', 'periodStartDate', 'periodEndDate'];
    const orderBy = validSortFields.includes(sortBy)
      ? { [sortBy]: sortOrder === 'asc' ? 'asc' : 'desc' }
      : { createdAt: 'desc' };

    const [payments, totalCount] = await Promise.all([
      prisma.payment.findMany({
        where,
        orderBy,
        skip,
        take,
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.payment.count({ where }),
    ]);

    const totalPages = Math.ceil(totalCount / take);
    const globalOffset = skip + 1;
    const paymentsWithDisplayId = payments.map((p, i) => ({
      ...p,
      displayId: `PAY-${String(globalOffset + i).padStart(3, '0')}`,
    }));

    res.json({
      payments: paymentsWithDisplayId,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalCount,
        hasNextPage: parseInt(page) < totalPages,
        hasPrevPage: parseInt(page) > 1,
      },
    });
  } catch (error) {
    console.error('Get my payments error:', error);
    res.status(500).json({ error: 'Failed to fetch your payments' });
  }
};

/**
 * GET /api/v1/payments/my/summary
 * Returns personal payment summary stats for the logged-in farmer:
 *   - totalEarned: lifetime PAID amount
 *   - pendingAmount: sum of PENDING payments
 *   - pendingCount: number of pending settlements
 *   - lastPaymentDate: most recent PAID payment date
 *   - totalPayments: total number of payment records
 * @access Authenticated (any role — scoped to own userId)
 */
const getMyPaymentSummary = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [paidData, pendingData, lastPayment, totalCount] = await Promise.all([
      // Total lifetime earnings (PAID)
      prisma.payment.aggregate({
        where: { userId, status: 'PAID' },
        _sum: { amount: true },
        _count: true,
      }),
      // All pending payments
      prisma.payment.aggregate({
        where: { userId, status: 'PENDING' },
        _sum: { amount: true },
        _count: true,
      }),
      // Most recent PAID payment
      prisma.payment.findFirst({
        where: { userId, status: 'PAID' },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true, amount: true },
      }),
      // Total payment records
      prisma.payment.count({ where: { userId } }),
    ]);

    res.json({
      totalEarned:     paidData._sum.amount ?? 0,
      paidCount:       paidData._count,
      pendingAmount:   pendingData._sum.amount ?? 0,
      pendingCount:    pendingData._count,
      lastPaymentDate: lastPayment?.createdAt ?? null,
      lastPaymentAmt:  lastPayment?.amount ?? null,
      totalPayments:   totalCount,
    });
  } catch (error) {
    console.error('Get my payment summary error:', error);
    res.status(500).json({ error: 'Failed to fetch payment summary' });
  }
};

export {
  generateBilling,
  getAllPayments,
  getPaymentById,
  updatePaymentStatus,
  getFinanceSummary,
  processBulkPayout,
  getMyPayments,
  getMyPaymentSummary,
};
