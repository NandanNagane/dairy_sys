// Payment and billing API services
import apiClient from '../lib/api.js';

export const paymentAPI = {
  // Generate billing from unbilled collections (Admin only)
  generateBilling: async (billingData) => {
    const response = await apiClient.post('/billing/generate', billingData);
    return response.data;
  },

  // Get finance page summary stats (Admin only)
  getFinanceSummary: async () => {
    const response = await apiClient.get('/payments/finance/summary');
    return response.data;
  },

  // Get all payments with filters & pagination (Admin only)
  getAllPayments: async (params = {}) => {
    const response = await apiClient.get('/payments', { params });
    return response.data;
  },

  // Get payment by ID (Admin only)
  getPaymentById: async (id) => {
    const response = await apiClient.get(`/payments/${id}`);
    return response.data;
  },

  // Update payment status (Admin only)
  updatePaymentStatus: async (id, statusData) => {
    const response = await apiClient.patch(`/payments/${id}`, statusData);
    return response.data;
  },

  // Bulk mark PENDING → PAID (Admin only)
  processBulkPayout: async (paymentIds = []) => {
    const response = await apiClient.post('/payments/bulk-payout', { paymentIds });
    return response.data;
  },

  // Farmer: get own paginated payments
  getMyPayments: async (params = {}) => {
    const response = await apiClient.get('/payments/my', { params });
    return response.data;
  },

  // Farmer: get own summary stats
  getMyPaymentSummary: async () => {
    const response = await apiClient.get('/payments/my/summary');
    return response.data;
  },
};