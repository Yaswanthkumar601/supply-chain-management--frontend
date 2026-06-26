import axiosInstance from './axiosInstance';

export const getInventory = (page = 0, size = 10) => axiosInstance.get(`/inventory?page=${page}&size=${size}`);
export const getInventoryById = (id) => axiosInstance.get(`/inventory/${id}`);
export const addInventoryItem = (data) => axiosInstance.post('/inventory', data);
export const updateInventoryItem = (id, data) => axiosInstance.put(`/inventory/${id}`, data);
export const adjustStock = (id, data) => axiosInstance.patch(`/inventory/${id}/adjust-stock`, data);
export const getLowStockAlerts = () => axiosInstance.get('/inventory/alerts/low-stock');
export const getOutOfStockItems = () => axiosInstance.get('/inventory/alerts/out-of-stock');
export const searchInventory = (name, page = 0) => axiosInstance.get(`/inventory/search?name=${name}&page=${page}`);