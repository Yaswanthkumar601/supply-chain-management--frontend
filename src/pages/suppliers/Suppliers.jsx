import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getSuppliers, addSupplier, updateSupplier,
  updateSupplierStatus, rateSupplier
} from '../../api/supplierApi';
import Navbar from '../../components/common/Navbar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getStatusColor, formatDateTime } from '../../utils/helpers';
import { Plus, X, ChevronLeft, ChevronRight, Search, Star } from 'lucide-react';

const STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'PENDING_APPROVAL', 'BLACKLISTED'];

const Suppliers = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [selectedSupplier, setSelectedSupplier] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['suppliers', page],
    queryFn: async () => {
      const res = await getSuppliers(page, 10);
      return res.data.data;
    },
  });

  const addMutation = useMutation({
    mutationFn: addSupplier,
    onSuccess: () => {
      queryClient.invalidateQueries(['suppliers']);
      setShowAddModal(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateSupplier(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['suppliers']);
      setEditItem(null);
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => updateSupplierStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries(['suppliers']),
  });

  const rateMutation = useMutation({
    mutationFn: ({ id, rating }) => rateSupplier(id, rating),
    onSuccess: () => queryClient.invalidateQueries(['suppliers']),
  });

  const suppliers = data?.content || [];
  const totalPages = data?.totalPages || 0;
  const totalElements = data?.totalElements || 0;

  const filtered = suppliers.filter((s) => {
    const matchSearch = search === '' ||
      s.companyName.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === '' || s.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <Navbar title="Suppliers" />

      <main className="flex-1 p-6 space-y-4">

        {/* ── Toolbar ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search suppliers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 w-56"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus size={16} />
            Add Supplier
          </button>
        </div>

        {/* ── Table ── */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <p className="text-sm text-gray-500">{totalElements} total suppliers</p>
          </div>

          {isLoading ? <LoadingSpinner /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wide">
                  <tr>
                    {['Code','Company','Contact','Email','Country','Rating','Status','Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                        No suppliers found
                      </td>
                    </tr>
                  ) : filtered.map((supplier) => (
                    <tr
                      key={supplier.id}
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => setSelectedSupplier(supplier)}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-primary-600">
                        {supplier.supplierCode}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{supplier.companyName}</p>
                        <p className="text-xs text-gray-400">{supplier.productCategories}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{supplier.contactPerson}</td>
                      <td className="px-4 py-3 text-gray-600">{supplier.email}</td>
                      <td className="px-4 py-3 text-gray-600">{supplier.country || '—'}</td>
                      <td className="px-4 py-3">
                        <StarRating
                          rating={supplier.performanceRating}
                          onRate={(r) => rateMutation.mutate({ id: supplier.id, rating: r })}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(supplier.status)}`}>
                          {supplier.status?.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-2">
                          <select
                            className="text-xs border border-gray-200 rounded px-2 py-1 focus:outline-none"
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value)
                                statusMutation.mutate({ id: supplier.id, status: e.target.value });
                              e.target.value = '';
                            }}
                          >
                            <option value="" disabled>Status</option>
                            {STATUS_OPTIONS.filter((s) => s !== supplier.status).map((s) => (
                              <option key={s} value={s}>{s.replace('_', ' ')}</option>
                            ))}
                          </select>
                          <button
                            onClick={() => setEditItem(supplier)}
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
        <SupplierFormModal
          title="Add Supplier"
          onClose={() => setShowAddModal(false)}
          onSubmit={(data) => addMutation.mutate(data)}
          loading={addMutation.isPending}
          error={addMutation.error?.response?.data?.message}
        />
      )}

      {editItem && (
        <SupplierFormModal
          title="Edit Supplier"
          initial={editItem}
          onClose={() => setEditItem(null)}
          onSubmit={(data) => updateMutation.mutate({ id: editItem.id, data })}
          loading={updateMutation.isPending}
          error={updateMutation.error?.response?.data?.message}
        />
      )}

      {selectedSupplier && (
        <SupplierDetailModal
          supplier={selectedSupplier}
          onClose={() => setSelectedSupplier(null)}
        />
      )}
    </div>
  );
};

const StarRating = ({ rating, onRate }) => (
  <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
    {[1, 2, 3, 4, 5].map((star) => (
      <button key={star} onClick={() => onRate(star)}>
        <Star
          size={14}
          className={star <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}
        />
      </button>
    ))}
  </div>
);

const SupplierFormModal = ({ title, initial, onClose, onSubmit, loading, error }) => {
  const [form, setForm] = useState({
    companyName: initial?.companyName || '',
    contactPerson: initial?.contactPerson || '',
    email: initial?.email || '',
    phone: initial?.phone || '',
    address: initial?.address || '',
    country: initial?.country || '',
    productCategories: initial?.productCategories || '',
    notes: initial?.notes || '',
    performanceRating: initial?.performanceRating ?? 0,
  });

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ ...form, performanceRating: parseInt(form.performanceRating) });
  };

  return (
    <Modal title={title} onClose={onClose}>
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label="Company Name">
          <input name="companyName" required value={form.companyName}
            onChange={handleChange} className={inputCls} placeholder="Acme Corp" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Contact Person">
            <input name="contactPerson" required value={form.contactPerson}
              onChange={handleChange} className={inputCls} placeholder="John Doe" />
          </Field>
          <Field label="Email">
            <input name="email" type="email" required value={form.email}
              onChange={handleChange} className={inputCls} placeholder="john@acme.com" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Phone">
            <input name="phone" value={form.phone}
              onChange={handleChange} className={inputCls} placeholder="+91-9876543210" />
          </Field>
          <Field label="Country">
            <input name="country" value={form.country}
              onChange={handleChange} className={inputCls} placeholder="India" />
          </Field>
        </div>
        <Field label="Address">
          <input name="address" value={form.address}
            onChange={handleChange} className={inputCls} placeholder="Street, City" />
        </Field>
        <Field label="Product Categories">
          <input name="productCategories" value={form.productCategories}
            onChange={handleChange} className={inputCls} placeholder="Electronics, Hardware" />
        </Field>
        <Field label="Performance Rating (0–5)">
          <input name="performanceRating" type="number" min="0" max="5"
            value={form.performanceRating} onChange={handleChange} className={inputCls} />
        </Field>
        <Field label="Notes">
          <textarea name="notes" value={form.notes} onChange={handleChange}
            className={inputCls} rows={2} placeholder="Optional notes" />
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

const SupplierDetailModal = ({ supplier, onClose }) => (
  <Modal title={supplier.companyName} onClose={onClose}>
    <div className="space-y-2 text-sm">
      {[
        ['Supplier Code',      supplier.supplierCode],
        ['Contact Person',     supplier.contactPerson],
        ['Email',              supplier.email],
        ['Phone',              supplier.phone || '—'],
        ['Address',            supplier.address || '—'],
        ['Country',            supplier.country || '—'],
        ['Product Categories', supplier.productCategories || '—'],
        ['Rating',             `${supplier.performanceRating} / 5`],
        ['Status',             supplier.status],
        ['Notes',              supplier.notes || '—'],
        ['Created',            formatDateTime(supplier.createdAt)],
      ].map(([label, value]) => (
        <div key={label} className="flex justify-between py-2 border-b border-gray-50">
          <span className="text-gray-500">{label}</span>
          <span className="font-medium text-gray-800 text-right max-w-[200px]">{value}</span>
        </div>
      ))}
    </div>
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

export default Suppliers;