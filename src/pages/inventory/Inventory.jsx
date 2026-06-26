import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getInventory, addInventoryItem, updateInventoryItem,
  adjustStock, getLowStockAlerts, getOutOfStockItems
} from '../../api/inventoryApi';
import Navbar from '../../components/common/Navbar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getStatusColor, formatCurrency, formatDateTime } from '../../utils/helpers';
import { Plus, X, ChevronLeft, ChevronRight, Search, AlertTriangle } from 'lucide-react';

const Inventory = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [adjustItem, setAdjustItem] = useState(null);
  const [showAlerts, setShowAlerts] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['inventory', page],
    queryFn: async () => {
      const res = await getInventory(page, 10);
      return res.data.data;
    },
  });

  const { data: lowStockData } = useQuery({
    queryKey: ['lowStock'],
    queryFn: async () => {
      const res = await getLowStockAlerts();
      return res.data.data;
    },
  });

  const { data: outOfStockData } = useQuery({
    queryKey: ['outOfStock'],
    queryFn: async () => {
      const res = await getOutOfStockItems();
      return res.data.data;
    },
  });

  const addMutation = useMutation({
    mutationFn: addInventoryItem,
    onSuccess: () => {
      queryClient.invalidateQueries(['inventory']);
      setShowAddModal(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateInventoryItem(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['inventory']);
      setEditItem(null);
    },
  });

  const adjustMutation = useMutation({
    mutationFn: ({ id, data }) => adjustStock(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['inventory']);
      queryClient.invalidateQueries(['lowStock']);
      queryClient.invalidateQueries(['outOfStock']);
      setAdjustItem(null);
    },
  });

  const items = data?.content || [];
  const totalPages = data?.totalPages || 0;
  const totalElements = data?.totalElements || 0;

  const filtered = items.filter((i) => {
    const matchSearch = search === '' ||
      i.productName.toLowerCase().includes(search.toLowerCase()) ||
      i.sku.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === '' || i.stockStatus === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <Navbar title="Inventory" />

      <main className="flex-1 p-6 space-y-4">

        {/* ── Alert banners ── */}
        {(lowStockData?.length > 0 || outOfStockData?.length > 0) && (
          <div className="flex flex-wrap gap-3">
            {outOfStockData?.length > 0 && (
              <button
                onClick={() => setShowAlerts(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg hover:bg-red-100 transition-colors"
              >
                <AlertTriangle size={15} />
                {outOfStockData.length} item(s) out of stock
              </button>
            )}
            {lowStockData?.length > 0 && (
              <button
                onClick={() => setShowAlerts(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-yellow-50 border border-yellow-200 text-yellow-700 text-sm rounded-lg hover:bg-yellow-100 transition-colors"
              >
                <AlertTriangle size={15} />
                {lowStockData.length} item(s) low on stock
              </button>
            )}
          </div>
        )}

        {/* ── Toolbar ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 w-60"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">All statuses</option>
              <option value="IN_STOCK">In Stock</option>
              <option value="LOW_STOCK">Low Stock</option>
              <option value="OUT_OF_STOCK">Out of Stock</option>
            </select>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus size={16} />
            Add Item
          </button>
        </div>

        {/* ── Table ── */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <p className="text-sm text-gray-500">{totalElements} total items</p>
          </div>

          {isLoading ? <LoadingSpinner /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wide">
                  <tr>
                    {['SKU','Product','Category','Qty','Reorder Level','Unit Price','Location','Status','Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-gray-400">
                        No inventory items found
                      </td>
                    </tr>
                  ) : filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-primary-600">
                        {item.sku}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{item.productName}</p>
                        <p className="text-xs text-gray-400 line-clamp-1">{item.description}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{item.category || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`font-semibold ${item.quantityInStock === 0 ? 'text-red-600' : item.quantityInStock <= item.reorderLevel ? 'text-yellow-600' : 'text-gray-800'}`}>
                          {item.quantityInStock}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{item.reorderLevel}</td>
                      <td className="px-4 py-3 text-gray-800">{formatCurrency(item.unitPrice)}</td>
                      <td className="px-4 py-3 text-gray-600">{item.warehouseLocation || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(item.stockStatus)}`}>
                          {item.stockStatus?.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setAdjustItem(item)}
                            className="text-xs text-blue-600 hover:text-blue-800 border border-blue-200 hover:border-blue-400 rounded px-2 py-1 transition-colors"
                          >
                            Adjust
                          </button>
                          <button
                            onClick={() => setEditItem(item)}
                            className="text-xs text-gray-600 hover:text-gray-800 border border-gray-200 hover:border-gray-400 rounded px-2 py-1 transition-colors"
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
              <p className="text-xs text-gray-500">Page {page + 1} of {totalPages}</p>
              <div className="flex items-center gap-2">
                <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}
                  className="p-1.5 rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50">
                  <ChevronLeft size={14} />
                </button>
                <button onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
                  className="p-1.5 rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50">
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {showAddModal && (
        <ItemFormModal
          title="Add Inventory Item"
          onClose={() => setShowAddModal(false)}
          onSubmit={(data) => addMutation.mutate(data)}
          loading={addMutation.isPending}
          error={addMutation.error?.response?.data?.message}
        />
      )}

      {editItem && (
        <ItemFormModal
          title="Edit Inventory Item"
          initial={editItem}
          onClose={() => setEditItem(null)}
          onSubmit={(data) => updateMutation.mutate({ id: editItem.id, data })}
          loading={updateMutation.isPending}
          error={updateMutation.error?.response?.data?.message}
        />
      )}

      {adjustItem && (
        <AdjustStockModal
          item={adjustItem}
          onClose={() => setAdjustItem(null)}
          onSubmit={(data) => adjustMutation.mutate({ id: adjustItem.id, data })}
          loading={adjustMutation.isPending}
          error={adjustMutation.error?.response?.data?.message}
        />
      )}

      {showAlerts && (
        <AlertsModal
          lowStock={lowStockData || []}
          outOfStock={outOfStockData || []}
          onClose={() => setShowAlerts(false)}
        />
      )}
    </div>
  );
};

const ItemFormModal = ({ title, initial, onClose, onSubmit, loading, error }) => {
  const [form, setForm] = useState({
    sku: initial?.sku || '',
    productName: initial?.productName || '',
    description: initial?.description || '',
    category: initial?.category || '',
    quantityInStock: initial?.quantityInStock ?? '',
    reorderLevel: initial?.reorderLevel ?? '',
    unitPrice: initial?.unitPrice ?? '',
    warehouseLocation: initial?.warehouseLocation || '',
  });

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      quantityInStock: parseInt(form.quantityInStock),
      reorderLevel: parseInt(form.reorderLevel),
      unitPrice: parseFloat(form.unitPrice),
    });
  };

  return (
    <Modal title={title} onClose={onClose}>
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="SKU">
            <input name="sku" required value={form.sku} onChange={handleChange}
              className={inputCls} placeholder="SKU-001" disabled={!!initial} />
          </Field>
          <Field label="Category">
            <input name="category" value={form.category} onChange={handleChange}
              className={inputCls} placeholder="Electronics" />
          </Field>
        </div>
        <Field label="Product Name">
          <input name="productName" required value={form.productName} onChange={handleChange}
            className={inputCls} placeholder="Product name" />
        </Field>
        <Field label="Description">
          <input name="description" value={form.description} onChange={handleChange}
            className={inputCls} placeholder="Short description" />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Quantity">
            <input name="quantityInStock" type="number" required min="0"
              value={form.quantityInStock} onChange={handleChange} className={inputCls} />
          </Field>
          <Field label="Reorder Level">
            <input name="reorderLevel" type="number" required min="1"
              value={form.reorderLevel} onChange={handleChange} className={inputCls} />
          </Field>
          <Field label="Unit Price (₹)">
            <input name="unitPrice" type="number" step="0.01" required
              value={form.unitPrice} onChange={handleChange} className={inputCls} />
          </Field>
        </div>
        <Field label="Warehouse Location">
          <input name="warehouseLocation" value={form.warehouseLocation} onChange={handleChange}
            className={inputCls} placeholder="Shelf A-12" />
        </Field>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit" disabled={loading}
            className="px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50">
            {loading ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const AdjustStockModal = ({ item, onClose, onSubmit, loading, error }) => {
  const [form, setForm] = useState({ quantity: '', reason: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ quantity: parseInt(form.quantity), reason: form.reason });
  };

  return (
    <Modal title={`Adjust Stock — ${item.productName}`} onClose={onClose}>
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
          {error}
        </div>
      )}
      <div className="mb-4 p-3 bg-gray-50 rounded-lg text-sm">
        <p className="text-gray-500">Current stock</p>
        <p className="text-2xl font-bold text-gray-800 mt-1">{item.quantityInStock} units</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Quantity (use negative to reduce)">
          <input type="number" required value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            className={inputCls} placeholder="+100 or -20" />
        </Field>
        <Field label="Reason">
          <input required value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            className={inputCls} placeholder="New shipment received" />
        </Field>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit" disabled={loading}
            className="px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50">
            {loading ? 'Adjusting...' : 'Adjust Stock'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const AlertsModal = ({ lowStock, outOfStock, onClose }) => (
  <Modal title="Stock Alerts" onClose={onClose}>
    {outOfStock.length > 0 && (
      <div className="mb-4">
        <p className="text-xs font-semibold text-red-600 uppercase mb-2">
          Out of Stock ({outOfStock.length})
        </p>
        <div className="space-y-2">
          {outOfStock.map((item) => (
            <div key={item.id} className="flex justify-between text-sm p-2 bg-red-50 rounded-lg">
              <span className="font-medium text-gray-800">{item.productName}</span>
              <span className="text-red-600 font-mono text-xs">{item.sku}</span>
            </div>
          ))}
        </div>
      </div>
    )}
    {lowStock.length > 0 && (
      <div>
        <p className="text-xs font-semibold text-yellow-600 uppercase mb-2">
          Low Stock ({lowStock.length})
        </p>
        <div className="space-y-2">
          {lowStock.map((item) => (
            <div key={item.id} className="flex justify-between text-sm p-2 bg-yellow-50 rounded-lg">
              <span className="font-medium text-gray-800">{item.productName}</span>
              <span className="text-yellow-700">{item.quantityInStock} / {item.reorderLevel} units</span>
            </div>
          ))}
        </div>
      </div>
    )}
  </Modal>
);

const Modal = ({ title, onClose, children }) => (
  <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <h3 className="font-semibold text-gray-800">{title}</h3>
        <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
          <X size={16} />
        </button>
      </div>
      <div className="px-6 py-4">{children}</div>
    </div>
  </div>
);

const Field = ({ label, children }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
    {children}
  </div>
);

const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500";

export default Inventory;