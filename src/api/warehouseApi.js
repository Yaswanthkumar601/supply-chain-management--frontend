import axiosInstance from './axiosInstance';

export const getWarehouses = (page = 0, size = 10) => axiosInstance.get(`/warehouses?page=${page}&size=${size}`);
export const getWarehouseById = (id) => axiosInstance.get(`/warehouses/${id}`);
export const createWarehouse = (data) => axiosInstance.post('/warehouses', data);
export const updateWarehouse = (id, data) => axiosInstance.put(`/warehouses/${id}`, data);
export const updateCapacity = (id, data) => axiosInstance.patch(`/warehouses/${id}/capacity`, data);
export const updateWarehouseStatus = (id, status) => axiosInstance.patch(`/warehouses/${id}/status?status=${status}`);
export const getNearlyFullWarehouses = () => axiosInstance.get('/warehouses/alerts/nearly-full');