import axiosInstance from './axiosInstance';

export const getSuppliers = (page = 0, size = 10) => axiosInstance.get(`/suppliers?page=${page}&size=${size}`);
export const getSupplierById = (id) => axiosInstance.get(`/suppliers/${id}`);
export const addSupplier = (data) => axiosInstance.post('/suppliers', data);
export const updateSupplier = (id, data) => axiosInstance.put(`/suppliers/${id}`, data);
export const updateSupplierStatus = (id, status) => axiosInstance.patch(`/suppliers/${id}/status?status=${status}`);
export const rateSupplier = (id, rating) => axiosInstance.patch(`/suppliers/${id}/rate?rating=${rating}`);
export const searchSuppliers = (name, page = 0) => axiosInstance.get(`/suppliers/search?name=${name}&page=${page}`);