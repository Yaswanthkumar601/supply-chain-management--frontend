import axiosInstance from './axiosInstance';

export const getOrders = (page = 0, size = 10) => axiosInstance.get(`/orders?page=${page}&size=${size}`);
export const getOrderById = (id) => axiosInstance.get(`/orders/${id}`);
export const createOrder = (data) => axiosInstance.post('/orders', data);
export const updateOrderStatus = (id, status) => axiosInstance.patch(`/orders/${id}/status?status=${status}`);
export const cancelOrder = (id) => axiosInstance.patch(`/orders/${id}/cancel`);
export const getOrdersByStatus = (status, page = 0) => axiosInstance.get(`/orders/status/${status}?page=${page}`);