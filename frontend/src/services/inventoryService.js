// Inventory management API services
import apiClient from '../lib/api.js';

export const inventoryAPI = {
    // Get inventory stats (Total Value, Low Stock, Expiry Risk)
    getStats: async () => {
        const response = await apiClient.get('/inventory/stats');
        return response.data;
    },

    // Get all inventory items with optional filtering
    getAllItems: async (params = {}) => {
        const response = await apiClient.get('/inventory', { params });
        return response.data;
    },

    // Get single inventory item by ID
    getItemById: async (id) => {
        const response = await apiClient.get(`/inventory/${id}`);
        return response.data;
    },

    // Create new inventory item
    createItem: async (itemData) => {
        const response = await apiClient.post('/inventory', itemData);
        return response.data;
    },

    // Update inventory item metadata (NOT quantity)
    updateItem: async (id, updateData) => {
        const response = await apiClient.patch(`/inventory/${id}`, updateData);
        return response.data;
    },

    // Adjust stock quantity (creates audit log)
    adjustStock: async (id, adjustData) => {
        const response = await apiClient.patch(`/inventory/${id}/adjust`, adjustData);
        return response.data;
    },

    // Delete inventory item
    deleteItem: async (id) => {
        const response = await apiClient.delete(`/inventory/${id}`);
        return response.data;
    },

    // Get audit logs for an item
    getItemLogs: async (id, params = {}) => {
        const response = await apiClient.get(`/inventory/${id}/logs`, { params });
        return response.data;
    },
};
