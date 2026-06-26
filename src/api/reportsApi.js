import axiosInstance from './axiosInstance';

export const getDashboardSummary = () => axiosInstance.get('/reports/dashboard');
export const getOrderReport = () => axiosInstance.get('/reports/orders');
export const getInventoryReport = () => axiosInstance.get('/reports/inventory');
export const getSupplierReport = () => axiosInstance.get('/reports/suppliers');
export const getProcurementReport = () => axiosInstance.get('/reports/procurement');
export const getWarehouseReport = () => axiosInstance.get('/reports/warehouses');
export const getLogisticsReport = () => axiosInstance.get('/reports/logistics');
export const getFleetReport = () => axiosInstance.get('/reports/fleet');