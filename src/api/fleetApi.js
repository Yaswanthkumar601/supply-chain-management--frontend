import axiosInstance from './axiosInstance';

export const getVehicles = (page = 0, size = 10) => axiosInstance.get(`/fleet?page=${page}&size=${size}`);
export const getVehicleById = (id) => axiosInstance.get(`/fleet/${id}`);
export const addVehicle = (data) => axiosInstance.post('/fleet', data);
export const updateVehicle = (id, data) => axiosInstance.put(`/fleet/${id}`, data);
export const updateVehicleStatus = (id, status) => axiosInstance.patch(`/fleet/${id}/status?status=${status}`);
export const assignDriver = (id, driverName, driverPhone) => axiosInstance.patch(`/fleet/${id}/assign-driver?driverName=${driverName}&driverPhone=${driverPhone}`);
export const recordMaintenance = (id, data) => axiosInstance.patch(`/fleet/${id}/maintenance`, data);
export const getAvailableVehicles = () => axiosInstance.get('/fleet/available');