import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getWarehouses, createWarehouse, updateWarehouse,
  updateCapacity, updateWarehouseStatus, getNearlyFullWarehouses
} from '../../api/warehouseApi';
import Navbar from '../../components/common/Navbar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getStatusColor, formatDateTime } from '../../utils/helpers';
import { Plus, X, ChevronLeft, ChevronRight, Search, AlertTriangle } from 'lucide-react';

const STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'UNDER_MAINTENANCE', 'FULL'];

const Warehouse = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [capacityItem, setCapacityItem] = useState(null);
  const [selectedWarehouse, setSelectedWarehouse] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['warehouses', page],
    queryFn: async () => {
      const res = await getWarehouses(page, 10);
      return res.data.data;
    },
  });

  const { data: nearlyFullData } = useQuery({
    queryKey: ['nearlyFull'],
    queryFn: async () => {
      const res = await getNearlyFullWarehouses();
      return res.data.data;
    },
  });

  const invalidate = () => queryClient.invalidateQueries(['warehouses']);

  const createMutation = useMutation({
    mutationFn: createWarehouse,
    onSuccess: () => { invalidate(); setShowAddModal(false); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateWarehouse(id, data),
    onSuccess: () => { invalidate(); setEditItem(null); },
  });

  const capacityMutation = useMutation({
    mutationFn: ({ id, data }) => updateCapacity(id, data),
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries(['nearlyFull']);
      setCapacityItem(null);
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => updateWarehouseStatus(id, status),
    onSuccess: invalidate,
  });

  const warehouses = data?.content || [];
  const totalPages = data?.totalPages || 0;
  const totalElements = data?.totalElements || 0;

  const filtered = warehouses.filter((w) => {
    const matchSearch = search === '' ||
      w.name.toLowerCase().includes(search.toLowerCase()) ||
      w.city?.toLowerCase().includes(search.toLowerCase()) ||
      w.warehouseCode.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === '' || w.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <Navbar title="Warehouses" />

      <main className="flex-1 p-6 space-y-4">

        {/* ── Alerts ── */}
        {nearlyFullData?.length > 0 && (
          <div className="flex items-center gap-2 px-4 py-2.5 bg-orange-50 border border-orange-200 text-orange-700 text-sm rounded-lg w-fit">
            <AlertTriangle size={15} />
            {nearlyFullData.length} warehouse(s) are nearly full (above 80% capacity)
          </div>
        )}

        {/* ── Toolbar ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search warehouses..."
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
            Add Warehouse
          </button>
        </div>

        {/* ── Cards grid ── */}
        {isLoading ? <LoadingSpinner /> : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.length === 0 ? (
              <p className="text-gray-400 col-span-3 text-center py-12">No warehouses found</p>
            ) : filtered.map((w) => (
              <WarehouseCard
                key={w.id}
                warehouse={w}
                onClick={() => setSelectedWarehouse(w)}
                onEdit={(e) => { e.stopPropagation(); setEditItem(w); }}
                onUpdateCapacity={(e) => { e.stopPropagation(); setCapacityItem(w); }}
                onStatusChange={(status) => statusMutation.mutate({ id: w.id, status })}
              />
            ))}
          </div>
        )}

        {/* ── Table view for overflow ── */}
        {filtered.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100">
              <p className="text-sm text-gray-500">{totalElements} total warehouses</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wide">
                  <tr>
                    {['Code','Name','City','Manager','Capacity','Occupancy','Status','Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((w) => (
                    <tr
                      key={w.id}
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => setSelectedWarehouse(w)}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-primary-600">
                        {w.warehouseCode}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-800">{w.name}</td>
                      <td className="px-4 py-3 text-gray-600">{w.city || '—'}</td>
                      <td className="px-4 py-3 text-gray-600">{w.managerName || '—'}</td>
                      <td className="px-4 py-3 text-gray-600">
                        {w.usedCapacity} / {w.totalCapacity}
                      </td>
                      <td className="px-4 py-3">
                        <OccupancyBar pct={w.occupancyPercentage} />
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(w.status)}`}>
                          {w.status?.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setCapacityItem(w)}
                            className="text-xs text-blue-600 border border-blue-200 hover:border-blue-400 rounded px-2 py-1 transition-colors"
                          >
                            Capacity
                          </button>
                          <button
                            onClick={() => setEditItem(w)}
                            className="text-xs text-gray-600 border border-gray-200 hover:border-gray-400 rounded px-2 py-1 transition-colors"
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
        )}
      </main>

      {showAddModal && (
        <WarehouseFormModal
          title="Add Warehouse"
          onClose={() => setShowAddModal(false)}
          onSubmit={(data) => createMutation.mutate(data)}
          loading={createMutation.isPending}
          error={createMutation.error?.response?.data?.message}
        />
      )}

      {editItem && (
        <WarehouseFormModal
          title="Edit Warehouse"
          initial={editItem}
          onClose={() => setEditItem(null)}
          onSubmit={(data) => updateMutation.mutate({ id: editItem.id, data })}
          loading={updateMutation.isPending}
          error={updateMutation.error?.response?.data?.message}
        />
      )}

      {capacityItem && (
        <CapacityModal
          warehouse={capacityItem}
          onClose={() => setCapacityItem(null)}
          onSubmit={(data) => capacityMutation.mutate({ id: capacityItem.id, data })}
          loading={capacityMutation.isPending}
          error={capacityMutation.error?.response?.data?.message}
        />
      )}

      {selectedWarehouse && (
        <WarehouseDetailModal
          warehouse={selectedWarehouse}
          onClose={() => setSelectedWarehouse(null)}
        />
      )}
    </div>
  );
};

const OccupancyBar = ({ pct }) => {
  const color = pct >= 90 ? 'bg-red-500' : pct >= 80 ? 'bg-orange-400' : pct >= 60 ? 'bg-yellow-400' : 'bg-green-400';
  return (
    <div className="flex items-center gap-2">
      <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      <span className="text-xs text-gray-500">{pct?.toFixed(1)}%</span>
    </div>
  );
};

const WarehouseCard = ({ warehouse: w, onClick, onEdit, onUpdateCapacity, onStatusChange }) => (
  <div
    className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 cursor-pointer hover:shadow-md transition-shadow"
    onClick={onClick}
  >
    <div className="flex items-start justify-between mb-3">
      <div>
        <p className="font-semibold text-gray-800">{w.name}</p>
        <p className="text-xs text-primary-600 font-mono">{w.warehouseCode}</p>
      </div>
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(w.status)}`}>
        {w.status?.replace('_', ' ')}
      </span>
    </div>
    <p className="text-sm text-gray-500 mb-3">{w.city}{w.state ? `, ${w.state}` : ''}</p>
    <div className="mb-3">
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>Occupancy</span>
        <span>{w.usedCapacity} / {w.totalCapacity}</span>
      </div>
      <OccupancyBar pct={w.occupancyPercentage} />
    </div>
    <div className="flex items-center justify-between pt-3 border-t border-gray-50">
      <p className="text-xs text-gray-400">{w.managerName || 'No manager'}</p>
      <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onUpdateCapacity}
          className="text-xs text-blue-600 border border-blue-200 hover:border-blue-400 rounded px-2 py-1"
        >
          Capacity
        </button>
        <button
          onClick={onEdit}
          className="text-xs text-gray-600 border border-gray-200 hover:border-gray-400 rounded px-2 py-1"
        >
          Edit
        </button>
      </div>
    </div>
  </div>
);

const WarehouseFormModal = ({ title, initial, onClose, onSubmit, loading, error }) => {
  const [form, setForm] = useState({
    name: initial?.name || '',
    address: initial?.address || '',
    city: initial?.city || '',
    state: initial?.state || '',
    country: initial?.country || '',
    managerName: initial?.managerName || '',
    managerEmail: initial?.managerEmail || '',
    phone: initial?.phone || '',
    totalCapacity: initial?.totalCapacity ?? '',
    usedCapacity: initial?.usedCapacity ?? 0,
    notes: initial?.notes || '',
  });

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      totalCapacity: parseInt(form.totalCapacity),
      usedCapacity: parseInt(form.usedCapacity),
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
        <Field label="Warehouse Name">
          <input name="name" required value={form.name}
            onChange={handleChange} className={inputCls} placeholder="Mumbai Central" />
        </Field>
        <Field label="Address">
          <input name="address" required value={form.address}
            onChange={handleChange} className={inputCls} placeholder="Plot 12, MIDC" />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="City">
            <input name="city" value={form.city}
              onChange={handleChange} className={inputCls} placeholder="Mumbai" />
          </Field>
          <Field label="State">
            <input name="state" value={form.state}
              onChange={handleChange} className={inputCls} placeholder="Maharashtra" />
          </Field>
          <Field label="Country">
            <input name="country" value={form.country}
              onChange={handleChange} className={inputCls} placeholder="India" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Manager Name">
            <input name="managerName" value={form.managerName}
              onChange={handleChange} className={inputCls} placeholder="Suresh Patel" />
          </Field>
          <Field label="Manager Email">
            <input name="managerEmail" type="email" value={form.managerEmail}
              onChange={handleChange} className={inputCls} placeholder="suresh@scm.com" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Total Capacity">
            <input name="totalCapacity" type="number" required min="1" value={form.totalCapacity}
              onChange={handleChange} className={inputCls} placeholder="10000" />
          </Field>
          <Field label="Used Capacity">
            <input name="usedCapacity" type="number" min="0" value={form.usedCapacity}
              onChange={handleChange} className={inputCls} placeholder="0" />
          </Field>
        </div>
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

const CapacityModal = ({ warehouse, onClose, onSubmit, loading, error }) => {
  const [form, setForm] = useState({
    usedCapacity: warehouse.usedCapacity,
    reason: '',
  });

  return (
    <Modal title={`Update Capacity — ${warehouse.name}`} onClose={onClose}>
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
          {error}
        </div>
      )}
      <div className="mb-4 p-3 bg-gray-50 rounded-lg text-sm">
        <div className="flex justify-between mb-2">
          <span className="text-gray-500">Total capacity</span>
          <span className="font-semibold">{warehouse.totalCapacity}</span>
        </div>
        <div className="flex justify-between mb-2">
          <span className="text-gray-500">Current used</span>
          <span className="font-semibold">{warehouse.usedCapacity}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Available</span>
          <span className="font-semibold text-green-600">{warehouse.availableCapacity}</span>
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }} className="space-y-4">
        <Field label="New Used Capacity">
          <input
            type="number" required min="0" max={warehouse.totalCapacity}
            value={form.usedCapacity}
            onChange={(e) => setForm({ ...form, usedCapacity: parseInt(e.target.value) })}
            className={inputCls}
          />
        </Field>
        <Field label="Reason">
          <input
            required value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            className={inputCls} placeholder="Stock received from supplier"
          />
        </Field>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit" disabled={loading}
            className="px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50">
            {loading ? 'Updating...' : 'Update'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const WarehouseDetailModal = ({ warehouse: w, onClose }) => (
  <Modal title={w.name} onClose={onClose}>
    <div className="space-y-2 text-sm">
      {[
        ['Code',          w.warehouseCode],
        ['Address',       w.address],
        ['City',          w.city || '—'],
        ['State',         w.state || '—'],
        ['Country',       w.country || '—'],
        ['Manager',       w.managerName || '—'],
        ['Manager Email', w.managerEmail || '—'],
        ['Phone',         w.phone || '—'],
        ['Total Capacity',w.totalCapacity],
        ['Used Capacity', w.usedCapacity],
        ['Available',     w.availableCapacity],
        ['Occupancy',     `${w.occupancyPercentage?.toFixed(1)}%`],
        ['Status',        w.status],
        ['Notes',         w.notes || '—'],
        ['Created',       formatDateTime(w.createdAt)],
      ].map(([label, value]) => (
        <div key={label} className="flex justify-between py-2 border-b border-gray-50">
          <span className="text-gray-500">{label}</span>
          <span className="font-medium text-gray-800">{value}</span>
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

export default Warehouse;