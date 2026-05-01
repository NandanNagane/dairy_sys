// FILE: src/api/inventory/inventory.controller.js
import prisma from '../../config/prisma.js';
import { z } from 'zod';

// ==============================================
// VALIDATION SCHEMAS
// ==============================================

const createInventorySchema = z.object({
    name: z.string().min(1, 'Name is required'),
    category: z.enum(['FEED', 'MEDICINE', 'SUPPLEMENT', 'EQUIPMENT', 'OTHER']),
    quantity: z.number().min(0, 'Quantity must be non-negative'),
    unit: z.string().min(1, 'Unit is required'),
    minQuantity: z.number().min(0).default(0),
    pricePerUnit: z.number().min(0, 'Price must be non-negative'),
    supplier: z.string().nullable().optional(),
    supplierPhone: z.string().nullable().optional(),
    expiryDate: z.string().optional().nullable(), // Accepts YYYY-MM-DD from date input
});

const updateInventorySchema = createInventorySchema.partial().omit({ quantity: true });

const adjustStockSchema = z.object({
    quantityChange: z.number().refine(val => val !== 0, 'Quantity change cannot be zero'),
    actionType: z.enum(['ADD', 'CONSUME', 'ADJUST', 'EXPIRED']),
    reason: z.string().nullable().optional(),
});

// ==============================================
// CONTROLLERS
// ==============================================

/**
 * Get inventory stats (Total Value, Low Stock Count, Expiry Risk)
 */
const getInventoryStats = async (req, res) => {
    try {
        const now = new Date();
        const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

        // Get all items for calculations
        const items = await prisma.inventoryItem.findMany({
            select: {
                quantity: true,
                pricePerUnit: true,
                minQuantity: true,
                expiryDate: true,
            },
        });

        // Calculate stats
        let totalValue = 0;
        let lowStockCount = 0;
        let expiryRiskValue = 0;

        for (const item of items) {
            const itemValue = item.quantity * item.pricePerUnit;
            totalValue += itemValue;

            if (item.quantity < item.minQuantity) {
                lowStockCount++;
            }

            if (item.expiryDate && item.expiryDate <= thirtyDaysFromNow) {
                expiryRiskValue += itemValue;
            }
        }

        res.json({
            stats: {
                totalValue,
                lowStockCount,
                expiryRiskValue,
                totalItems: items.length,
            },
        });
    } catch (error) {
        console.error('Get inventory stats error:', error);
        res.status(500).json({ error: 'Failed to fetch inventory stats' });
    }
};

/**
 * Get all inventory items with filtering
 */
const getAllInventoryItems = async (req, res) => {
    try {
        const {
            lowStock,
            expiringSoon,
            category,
            search,
            page = 1,
            limit = 20,
            sortBy = 'createdAt',
            sortOrder = 'desc'
        } = req.query;

        const where = {};
        const now = new Date();
        const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

        // Filter: Expiring soon (within 30 days)
        if (expiringSoon === 'true') {
            where.expiryDate = {
                not: null,
                lte: thirtyDaysFromNow,
                gte: now,
            };
        }

        // Filter: By category
        if (category && ['FEED', 'MEDICINE', 'SUPPLEMENT', 'EQUIPMENT', 'OTHER'].includes(category)) {
            where.category = category;
        }

        // Filter: Search by name
        if (search) {
            where.name = { contains: search, mode: 'insensitive' };
        }

        // Pagination
        const skip = (parseInt(page) - 1) * parseInt(limit);
        const take = parseInt(limit);

        // Sorting
        const validSortFields = ['name', 'createdAt', 'quantity', 'pricePerUnit'];
        const orderBy = {};
        if (validSortFields.includes(sortBy)) {
            orderBy[sortBy] = sortOrder === 'asc' ? 'asc' : 'desc';
        } else {
            orderBy.createdAt = 'desc';
        }

        let [items, totalCount] = await Promise.all([
            prisma.inventoryItem.findMany({
                where,
                orderBy,
                skip: lowStock === 'true' ? undefined : skip, // Don't paginate before filtering for lowStock
                take: lowStock === 'true' ? undefined : take,
                include: {
                    logs: {
                        take: 1,
                        orderBy: { createdAt: 'desc' },
                    },
                },
            }),
            prisma.inventoryItem.count({ where }),
        ]);

        // Filter low stock items in JS (Prisma can't compare two columns)
        if (lowStock === 'true') {
            items = items.filter(item => item.quantity < item.minQuantity);
            totalCount = items.length;
            // Apply pagination after filtering
            items = items.slice(skip, skip + take);
        }

        const totalPages = Math.ceil(totalCount / take);

        res.json({
            items,
            pagination: {
                currentPage: parseInt(page),
                totalPages,
                totalCount,
                hasNextPage: parseInt(page) < totalPages,
                hasPrevPage: parseInt(page) > 1,
            },
        });
    } catch (error) {
        console.error('Get all inventory items error:', error);
        res.status(500).json({ error: 'Failed to fetch inventory items' });
    }
};

/**
 * Get single inventory item by ID
 */
const getInventoryItemById = async (req, res) => {
    try {
        const { id } = req.params;

        const item = await prisma.inventoryItem.findUnique({
            where: { id },
            include: {
                logs: {
                    orderBy: { createdAt: 'desc' },
                    take: 20,
                },
            },
        });

        if (!item) {
            return res.status(404).json({ error: 'Inventory item not found' });
        }

        res.json({ item });
    } catch (error) {
        console.error('Get inventory item by ID error:', error);
        res.status(500).json({ error: 'Failed to fetch inventory item' });
    }
};

/**
 * Create new inventory item
 */
const createInventoryItem = async (req, res) => {
    try {
        const validation = createInventorySchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                error: 'Validation failed',
                details: validation.error.errors
            });
        }

        const data = validation.data;

        const item = await prisma.inventoryItem.create({
            data: {
                ...data,
                expiryDate: data.expiryDate ? new Date(data.expiryDate) : null,
                lastRestocked: new Date(),
            },
        });

        // Create initial log if quantity > 0
        if (data.quantity > 0) {
            await prisma.inventoryLog.create({
                data: {
                    itemId: item.id,
                    actionType: 'ADD',
                    quantityChange: data.quantity,
                    reason: 'Initial stock',
                    performedBy: req.user?.userId || 'system',
                },
            });
        }

        res.status(201).json({
            message: 'Inventory item created successfully',
            item,
        });
    } catch (error) {
        console.error('Create inventory item error:', error);
        res.status(500).json({ error: 'Failed to create inventory item' });
    }
};

/**
 * Update inventory item (metadata only, NOT quantity)
 */
const updateInventoryItem = async (req, res) => {
    try {
        const { id } = req.params;

        const validation = updateInventorySchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                error: 'Validation failed',
                details: validation.error.errors
            });
        }

        const existingItem = await prisma.inventoryItem.findUnique({ where: { id } });

        if (!existingItem) {
            return res.status(404).json({ error: 'Inventory item not found' });
        }

        const data = validation.data;

        const item = await prisma.inventoryItem.update({
            where: { id },
            data: {
                ...data,
                expiryDate: data.expiryDate ? new Date(data.expiryDate) : undefined,
            },
        });

        res.json({
            message: 'Inventory item updated successfully',
            item,
        });
    } catch (error) {
        console.error('Update inventory item error:', error);
        res.status(500).json({ error: 'Failed to update inventory item' });
    }
};

/**
 * Adjust stock quantity (CRITICAL - creates audit log)
 */
const adjustStock = async (req, res) => {
    try {
        const { id } = req.params;

        const validation = adjustStockSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                error: 'Validation failed',
                details: validation.error.errors
            });
        }

        const { quantityChange, actionType, reason } = validation.data;

        const existingItem = await prisma.inventoryItem.findUnique({ where: { id } });

        if (!existingItem) {
            return res.status(404).json({ error: 'Inventory item not found' });
        }

        // Prevent negative stock
        const newQuantity = existingItem.quantity + quantityChange;
        if (newQuantity < 0) {
            return res.status(400).json({
                error: 'Insufficient stock',
                currentQuantity: existingItem.quantity,
                requestedChange: quantityChange
            });
        }

        // Transaction: Update quantity AND create log atomically
        const [updatedItem, log] = await prisma.$transaction([
            prisma.inventoryItem.update({
                where: { id },
                data: {
                    quantity: { increment: quantityChange },
                    lastRestocked: actionType === 'ADD' ? new Date() : undefined,
                },
            }),
            prisma.inventoryLog.create({
                data: {
                    itemId: id,
                    actionType,
                    quantityChange,
                    reason,
                    performedBy: req.user?.userId || 'system',
                },
            }),
        ]);

        res.json({
            message: 'Stock adjusted successfully',
            item: updatedItem,
            log,
        });
    } catch (error) {
        console.error('Adjust stock error:', error);
        res.status(500).json({ error: 'Failed to adjust stock' });
    }
};

/**
 * Delete inventory item
 */
const deleteInventoryItem = async (req, res) => {
    try {
        const { id } = req.params;

        const existingItem = await prisma.inventoryItem.findUnique({ where: { id } });

        if (!existingItem) {
            return res.status(404).json({ error: 'Inventory item not found' });
        }

        await prisma.inventoryItem.delete({ where: { id } });

        res.json({ message: 'Inventory item deleted successfully' });
    } catch (error) {
        console.error('Delete inventory item error:', error);
        res.status(500).json({ error: 'Failed to delete inventory item' });
    }
};

/**
 * Get audit logs for an item
 */
const getItemLogs = async (req, res) => {
    try {
        const { id } = req.params;
        const { page = 1, limit = 20 } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const take = parseInt(limit);

        const [logs, totalCount] = await Promise.all([
            prisma.inventoryLog.findMany({
                where: { itemId: id },
                orderBy: { createdAt: 'desc' },
                skip,
                take,
            }),
            prisma.inventoryLog.count({ where: { itemId: id } }),
        ]);

        const totalPages = Math.ceil(totalCount / take);

        res.json({
            logs,
            pagination: {
                currentPage: parseInt(page),
                totalPages,
                totalCount,
                hasNextPage: parseInt(page) < totalPages,
                hasPrevPage: parseInt(page) > 1,
            },
        });
    } catch (error) {
        console.error('Get item logs error:', error);
        res.status(500).json({ error: 'Failed to fetch audit logs' });
    }
};

export {
    getInventoryStats,
    getAllInventoryItems,
    getInventoryItemById,
    createInventoryItem,
    updateInventoryItem,
    adjustStock,
    deleteInventoryItem,
    getItemLogs,
};
