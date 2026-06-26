import axiosInstance from './axiosInstance';

export const getPOs = (page = 0, size = 10) => axiosInstance.get(`/procurement?page=${page}&size=${size}`);
export const getPOById = (id) => axiosInstance.get(`/procurement/${id}`);
export const createPO = (data) => axiosInstance.post('/procurement', data);
export const submitPO = (id) => axiosInstance.patch(`/procurement/${id}/submit`);
export const approvePO = (id, data) => axiosInstance.patch(`/procurement/${id}/approve`, data);
export const rejectPO = (id, reason) => axiosInstance.patch(`/procurement/${id}/reject?reason=${reason}`);
export const markAsOrdered = (id) => axiosInstance.patch(`/procurement/${id}/order`);
export const markAsReceived = (id) => axiosInstance.patch(`/procurement/${id}/receive`);
export const cancelPO = (id) => axiosInstance.patch(`/procurement/${id}/cancel`);