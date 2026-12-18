import axios from 'axios';
import {
  Product,
  Category,
  Brand,
  Vehicle,
  Supplier,
  Customer,
  Sale,
  PurchaseOrder,
  StockMovement,
  NotificationItem,
  DemandForecastItem,
  AnomalyItem,
  DashboardData
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

// Attach JWT token from localStorage to every request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('autostock_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response error handler
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token expired or invalid
      // Only clear if not already on login
      if (!window.location.pathname.includes('/login')) {
        localStorage.removeItem('autostock_token');
        localStorage.removeItem('autostock_user');
      }
    }
    return Promise.reject(error);
  }
);

// Auth Endpoints
export const authApi = {
  login: (formData: FormData) => apiClient.post('/auth/login', formData),
  register: (data: any) => apiClient.post('/auth/register', data),
  getProfile: () => apiClient.get('/auth/me'),
};

// Dashboard
export const dashboardApi = {
  getStats: () => apiClient.get<DashboardData>('/dashboard/stats'),
};

// Products
export const productsApi = {
  list: (params?: { search?: string; category_id?: number; brand_id?: number; stock_status?: string; sort_by?: string }) =>
    apiClient.get<Product[]>('/products', { params }),
  get: (id: number) => apiClient.get<Product>(`/products/${id}`),
  create: (data: any) => apiClient.post<Product>('/products', data),
  update: (id: number, data: any) => apiClient.put<Product>(`/products/${id}`, data),
  delete: (id: number) => apiClient.delete(`/products/${id}`),
};

// Categories & Brands
export const categoriesApi = {
  list: () => apiClient.get<Category[]>('/categories'),
  create: (data: { name: string; level: number; description?: string }) => apiClient.post('/categories', data),
  createSubcategory: (data: { category_id: number; name: string; description?: string }) =>
    apiClient.post('/categories/subcategories', data),
  listBrands: () => apiClient.get<Brand[]>('/categories/brands'),
  createBrand: (data: { name: string; country?: string; description?: string }) =>
    apiClient.post('/categories/brands', data),
};

// Vehicles & Compatibility
export const vehiclesApi = {
  list: () => apiClient.get<Vehicle[]>('/vehicles'),
  getBrands: () => apiClient.get<string[]>('/vehicles/brands'),
  getModels: (brand: string) => apiClient.get<string[]>('/vehicles/models', { params: { brand } }),
  getYears: (brand: string, model: string) => apiClient.get<number[]>('/vehicles/years', { params: { brand, model } }),
  getEngines: (brand: string, model: string, year: number) =>
    apiClient.get<any[]>('/vehicles/engines', { params: { brand, model, year } }),
  findCompatibleProducts: (brand: string, model: string, year?: number, vehicle_id?: number) =>
    apiClient.get<any[]>('/vehicles/compatible-products', { params: { brand, model, year, vehicle_id } }),
  create: (data: any) => apiClient.post<Vehicle>('/vehicles', data),
};

// Inventory
export const inventoryApi = {
  getMovements: (params?: { product_id?: number; movement_type?: string; limit?: number }) =>
    apiClient.get<StockMovement[]>('/inventory/movements', { params }),
  adjustStock: (data: { product_id: number; movement_type: string; quantity: number; reason: string }) =>
    apiClient.post('/inventory/adjust', data),
  updateShelfLocation: (productId: number, location: string) =>
    apiClient.put(`/inventory/shelf-location/${productId}`, null, { params: { location } }),
};

// POS & Sales
export const salesApi = {
  list: (params?: { limit?: number; customer_id?: number }) => apiClient.get<Sale[]>('/sales', { params }),
  get: (id: number) => apiClient.get<Sale>(`/sales/${id}`),
  create: (data: {
    customer_id?: number;
    items: { product_id: number; quantity: number; unit_price: number }[];
    discount_amount?: number;
    tax_amount?: number;
    payment_method: string;
    notes?: string;
  }) => apiClient.post<Sale>('/sales', data),
  updateStatus: (saleId: number, status: string) =>
    apiClient.put(`/sales/${saleId}/status`, null, { params: { status } }),
  trackOrder: (invoiceNumber: string) =>
    apiClient.get<any>(`/sales/track/${invoiceNumber}`),
};

// Purchases
export const purchasesApi = {
  list: (params?: { status?: string; supplier_id?: number }) => apiClient.get<PurchaseOrder[]>('/purchases', { params }),
  create: (data: {
    supplier_id: number;
    items: { product_id: number; quantity_ordered: number; unit_cost: number }[];
    notes?: string;
  }) => apiClient.post<PurchaseOrder>('/purchases', data),
  receive: (id: number) => apiClient.put(`/purchases/${id}/receive`),
};

// Suppliers
export const suppliersApi = {
  list: () => apiClient.get<Supplier[]>('/suppliers'),
  get: (id: number) => apiClient.get<any>(`/suppliers/${id}`),
  create: (data: any) => apiClient.post<Supplier>('/suppliers', data),
  update: (id: number, data: any) => apiClient.put<Supplier>(`/suppliers/${id}`, data),
  delete: (id: number) => apiClient.delete(`/suppliers/${id}`),
};

// Customers
export const customersApi = {
  list: () => apiClient.get<Customer[]>('/customers'),
  get: (id: number) => apiClient.get<any>(`/customers/${id}`),
  create: (data: any) => apiClient.post<Customer>('/customers', data),
  update: (id: number, data: any) => apiClient.put<Customer>(`/customers/${id}`, data),
};

// Demand & Restock Analytics
export const analyticsApi = {
  getForecast: () => apiClient.get<DemandForecastItem[]>('/ai/forecast'),
  getAnomalies: () => apiClient.get<AnomalyItem[]>('/ai/anomalies'),
  getClusters: () => apiClient.get<any>('/ai/clusters'),
};
export const aiApi = analyticsApi;

// AI Assistant & Customer Shopping Advisor
export const assistantApi = {
  chat: (question: string) => apiClient.post<any>('/assistant/chat', { question }),
};

// Reports
export const reportsApi = {
  downloadExcelUrl: (reportType: string) => `${API_BASE_URL}/reports/excel?report_type=${reportType}`,
  downloadPdfUrl: (reportType: string) => `${API_BASE_URL}/reports/pdf?report_type=${reportType}`,
};

// Notifications
export const notificationsApi = {
  list: () => apiClient.get<NotificationItem[]>('/notifications'),
  getUnreadCount: () => apiClient.get<{ unread_count: number }>('/notifications/unread-count'),
  markRead: (id: number) => apiClient.put(`/notifications/${id}/read`),
  markAllRead: () => apiClient.put('/notifications/mark-all-read'),
  delete: (id: number) => apiClient.delete(`/notifications/${id}`),
};
