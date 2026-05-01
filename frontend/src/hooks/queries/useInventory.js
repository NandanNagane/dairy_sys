import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryAPI } from '../../services/inventoryService';
import { toast } from 'sonner';

// ============================================
// QUERY KEYS
// ============================================
export const inventoryKeys = {
    all: ['inventory'],
    lists: () => [...inventoryKeys.all, 'list'],
    list: (filters) => [...inventoryKeys.lists(), filters],
    details: () => [...inventoryKeys.all, 'detail'],
    detail: (id) => [...inventoryKeys.details(), id],
    stats: () => [...inventoryKeys.all, 'stats'],
    logs: (id) => [...inventoryKeys.all, 'logs', id],
};

// ============================================
// QUERIES
// ============================================

/**
 * Fetch inventory stats (Total Value, Low Stock, Expiry Risk)
 */
export const useInventoryStats = () => {
    return useQuery({
        queryKey: inventoryKeys.stats(),
        queryFn: () => inventoryAPI.getStats(),
        staleTime: 2 * 60 * 1000, // 2 minutes
        select: (data) => data.stats,
    });
};

/**
 * Fetch all inventory items with optional filtering
 */
export const useInventoryItems = (params = {}) => {
    return useQuery({
        queryKey: inventoryKeys.list(params),
        queryFn: () => inventoryAPI.getAllItems(params),
        staleTime: 2 * 60 * 1000,
        select: (data) => ({
            items: data.items || [],
            pagination: data.pagination,
        }),
    });
};

/**
 * Fetch single inventory item
 */
export const useInventoryItem = (itemId) => {
    return useQuery({
        queryKey: inventoryKeys.detail(itemId),
        queryFn: () => inventoryAPI.getItemById(itemId),
        enabled: !!itemId,
        staleTime: 5 * 60 * 1000,
        select: (data) => data.item,
    });
};

/**
 * Fetch audit logs for an item
 */
export const useInventoryLogs = (itemId, params = {}) => {
    return useQuery({
        queryKey: [...inventoryKeys.logs(itemId), params],
        queryFn: () => inventoryAPI.getItemLogs(itemId, params),
        enabled: !!itemId,
        staleTime: 1 * 60 * 1000,
    });
};

// ============================================
// MUTATIONS
// ============================================

/**
 * Create new inventory item
 */
export const useCreateInventoryItem = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (itemData) => inventoryAPI.createItem(itemData),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
            toast.success('Inventory item created successfully!');
        },

        onError: (error) => {
            toast.error(error.response?.data?.error || 'Failed to create inventory item');
        },
    });
};

/**
 * Update inventory item
 */
export const useUpdateInventoryItem = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ itemId, itemData }) =>
            inventoryAPI.updateItem(itemId, itemData),

        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: inventoryKeys.detail(variables.itemId) });
            queryClient.invalidateQueries({ queryKey: inventoryKeys.lists() });
            toast.success('Inventory item updated successfully!');
        },

        onError: (error) => {
            toast.error(error.response?.data?.error || 'Failed to update inventory item');
        },
    });
};

/**
 * Adjust stock quantity (CRITICAL - creates audit log)
 */
export const useAdjustStock = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ itemId, adjustData }) =>
            inventoryAPI.adjustStock(itemId, adjustData),

        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
            toast.success('Stock adjusted successfully!');
        },

        onError: (error) => {
            toast.error(error.response?.data?.error || 'Failed to adjust stock');
        },
    });
};

/**
 * Delete inventory item
 */
export const useDeleteInventoryItem = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (itemId) => inventoryAPI.deleteItem(itemId),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
            toast.success('Inventory item deleted successfully!');
        },

        onError: (error) => {
            toast.error(error.response?.data?.error || 'Failed to delete inventory item');
        },
    });
};
