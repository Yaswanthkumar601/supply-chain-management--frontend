import axiosInstance from './axiosInstance';

export const getShipments = (page = 0, size = 10) => axiosInstance.get(`/shipments?page=${page}&size=${size}`);
export const getShipmentById = (id) => axiosInstance.get(`/shipments/${id}`);
export const createShipment = (data) => axiosInstance.post('/shipments', data);
export const updateShipmentStatus = (id, status) => axiosInstance.patch(`/shipments/${id}/status?status=${status}`);
export const confirmDelivery = (id, data) => axiosInstance.patch(`/shipments/${id}/deliver`, data);
export const trackShipment = (trackingNumber) => axiosInstance.get(`/shipments/track/${trackingNumber}`);
export const getActiveShipments = () => axiosInstance.get('/shipments/active');
export const getDelayedShipments = () => axiosInstance.get('/shipments/alerts/delayed');