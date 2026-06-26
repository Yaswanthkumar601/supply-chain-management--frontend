import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getVehicles, addVehicle, updateVehicle, updateVehicleStatus,
  assignDriver, recordMaintenance, getAvailableVehicles
} from '../../api/fleetApi';
import Navbar from '../../components/common/Navbar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getStatusColor, formatDateTime } from '../../utils/helpers';
import { Plus, X, ChevronLeft, ChevronRight, Search, AlertTriangle, Car } from 'lucide-react';

const STATUS_OPTIONS = ['AVAILABLE', 'IN_USE', 'UNDER_MAINTENANCE', 'OUT_OF_SERVICE'];
const VEHICLE_TYPES = ['TRUCK', 'VAN', 'PICKUP', 'MOTORCYCLE', 'CONTAINER'];

const Fleet = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [driverModal, setDriverModal] = useState(null);
  const [maintenanceModal, setMaintenanceModal] = useState(null);
  const [selectedVehicle, setSelectedVehicle] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['fleet', page],
    queryFn: async () => {
      const res = await getVehicles(page, 10);
      return res.data.data;
    },
  });

  const { data: availableData } = useQuery({
    queryKey: ['availableVehicles'],
    queryFn: async () => {
      const res = await getAvailableVehicles();
      return res.data.data;
    },
  });

  const invalidate = () => {
    queryClient.invalidateQueries(['fleet']);
    queryClient.invalidateQueries(['availableVehicles']);
  };

  const addMutation = useMutation({
    mutationFn: addVehicle,
    onSuccess: () => { invalidate(); setShowAddModal(false); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateVehicle(id, data),
    onSuccess: () => { invalidate(); setEditItem(null); },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => updateVehicleStatus(id, status),
    onSuccess: invalidate,
  });

  const driverMutation = useMutation({
    mutationFn: ({ id, driverName, driverPhone }) =>
      assignDriver(id, driverName, driverPhone),
    onSuccess: () => { invalidate(); setDriverModal(null); },
  });

  const maintenanceMutation = useMutation({
    mutationFn: ({ id, data }) => recordMaintenance(id, data),
    onSuccess: () => { invalidate(); setMaintenanceModal(null); },
  });

  const vehicles = data?.content || [];
  const totalPages = data?.totalPages || 0;
  const totalElements = data?.totalElements || 0;

  const filtered = vehicles.filter((v) => {
    const matchSearch = search === '' ||
      v.vehicleNumber.toLowerCase().includes(search.toLowerCase()) ||
      v.make.toLowerCase().includes(search.toLowerCase()) ||
      v.model.toLowerCase().includes(search.toLowerCase()) ||
      v.assignedDriverName?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === '' || v.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <Navbar title="Fleet Management" />

      <main className="flex-1 p-6 space-y-4">

        {/* ── Summary pills ── */}
        <div className="flex flex-wrap gap-3">
          <SummaryPill
            label="Available"
            value={availableData?.length ?? 0}
            color="green"
          />
          <SummaryPill label="Total" value={totalElements} color="gray" />
        </div>

        {/* ── Toolbar ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search vehicle, driver..."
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
            Add Vehicle
          </button>
        </div>

        {/* ── Cards ── */}
        {isLoading ? <LoadingSpinner /> : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.length === 0 ? (
              <p className="text-gray-400 col-span-3 text-center py-12">
                No vehicles found
              </p>
            ) : filtered.map((v) => (
              <VehicleCard
                key={v.id}
                vehicle={v}
                onClick={() => setSelectedVehicle(v)}
                onEdit={(e) => { e.stopPropagation(); setEditItem(v); }}
                onAssignDriver={(e) => { e.stopPropagation(); setDriverModal(v); }}
                onMaintenance={(e) => { e.stopPropagation(); setMaintenanceModal(v); }}
                onStatusChange={(status) => statusMutation.mutate({ id: v.id, status })}
              />
            ))}
          </div>
        )}

        {/* ── Table ── */}
        {filtered.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100">
              <p className="text-sm text-gray-500">{totalElements} total vehicles</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wide">
                  <tr>
                    {['Vehicle #','Make/Model','Type','Capacity','Driver','Odometer','Status','Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((v) => (
                    <tr
                      key={v.id}
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => setSelectedVehicle(v)}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-primary-600">
                        {v.vehicleNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{v.make} {v.model}</p>
                        <p className="text-xs text-gray-400">{v.year}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{v.type}</td>
                      <td className="px-4 py-3 text-gray-600">{v.capacityTons}T</td>
                      <td className="px-4 py-3">
                        {v.assignedDriverName ? (
                          <>
                            <p className="font-medium text-gray-800">{v.assignedDriverName}</p>
                            <p className="text-xs text-gray-400">{v.assignedDriverPhone}</p>
                          </>
                        ) : (
                          <span className="text-gray-400 text-xs">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {v.currentOdometerKm ? `${v.currentOdometerKm} km` : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(v.status)}`}>
                          {v.status?.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1 flex-wrap">
                          <select
                            className="text-xs border border-gray-200 rounded px-2 py-1 focus:outline-none"
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value)
                                statusMutation.mutate({ id: v.id, status: e.target.value });
                              e.target.value = '';
                            }}
                          >
                            <option value="" disabled>Status</option>
                            {STATUS_OPTIONS.filter((s) => s !== v.status).map((s) => (
                              <option key={s} value={s}>{s.replace('_', ' ')}</option>
                            ))}
                          </select>
                          <button
                            onClick={() => setDriverModal(v)}
                            className="text-xs text-blue-600 border border-blue-200 hover:border-blue-400 rounded px-2 py-1 transition-colors"
                          >
                            Driver
                          </button>
                          <button
                            onClick={() => setMaintenanceModal(v)}
                            className="text-xs text-yellow-600 border border-yellow-200 hover:border-yellow-400 rounded px-2 py-1 transition-colors"
                          >
                            Service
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
        <VehicleFormModal
          title="Add Vehicle"
          onClose={() => setShowAddModal(false)}
          onSubmit={(data) => addMutation.mutate(data)}
          loading={addMutation.isPending}
          error={addMutation.error?.response?.data?.message}
        />
      )}

      {editItem && (
        <VehicleFormModal
          title="Edit Vehicle"
          initial={editItem}
          onClose={() => setEditItem(null)}
          onSubmit={(data) => updateMutation.mutate({ id: editItem.id, data })}
          loading={updateMutation.isPending}
          error={updateMutation.error?.response?.data?.message}
        />
      )}

      {driverModal && (
        <AssignDriverModal
          vehicle={driverModal}
          onClose={() => setDriverModal(null)}
          onSubmit={({ driverName, driverPhone }) =>
            driverMutation.mutate({ id: driverModal.id, driverName, driverPhone })}
          loading={driverMutation.isPending}
        />
      )}

      {maintenanceModal && (
        <MaintenanceModal
          vehicle={maintenanceModal}
          onClose={() => setMaintenanceModal(null)}
          onSubmit={(data) => maintenanceMutation.mutate({ id: maintenanceModal.id, data })}
          loading={maintenanceMutation.isPending}
        />
      )}

      {selectedVehicle && (
        <VehicleDetailModal
          vehicle={selectedVehicle}
          onClose={() => setSelectedVehicle(null)}
        />
      )}
    </div>
  );
};

const SummaryPill = ({ label, value, color }) => {
  const colors = {
    green: 'bg-green-50 text-green-700 border-green-200',
    gray:  'bg-gray-50 text-gray-700 border-gray-200',
  };
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm ${colors[color]}`}>
      <span className="font-semibold">{value}</span>
      <span className="text-xs opacity-70">{label}</span>
    </div>
  );
};

const VehicleCard = ({ vehicle: v, onClick, onEdit, onAssignDriver, onMaintenance, onStatusChange }) => {
  const statusColors = {
    AVAILABLE:         'border-l-green-400',
    IN_USE:            'border-l-blue-400',
    UNDER_MAINTENANCE: 'border-l-yellow-400',
    OUT_OF_SERVICE:    'border-l-red-400',
  };

  return (
    <div
      className={`bg-white rounded-xl border border-gray-200 border-l-4 ${statusColors[v.status] || 'border-l-gray-300'} shadow-sm p-5 cursor-pointer hover:shadow-md transition-shadow`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-gray-100 rounded-lg">
            <Car size={16} className="text-gray-600" />
          </div>
          <div>
            <p className="font-semibold text-gray-800">{v.vehicleNumber}</p>
            <p className="text-xs text-gray-400">{v.make} {v.model} · {v.year}</p>
          </div>
        </div>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(v.status)}`}>
          {v.status?.replace('_', ' ')}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-gray-500 mb-3">
        <div>
          <p className="text-gray-400">Type</p>
          <p className="font-medium text-gray-700">{v.type}</p>
        </div>
        <div>
          <p className="text-gray-400">Capacity</p>
          <p className="font-medium text-gray-700">{v.capacityTons}T</p>
        </div>
        <div>
          <p className="text-gray-400">Driver</p>
          <p className="font-medium text-gray-700">{v.assignedDriverName || 'Unassigned'}</p>
        </div>
        <div>
          <p className="text-gray-400">Odometer</p>
          <p className="font-medium text-gray-700">
            {v.currentOdometerKm ? `${v.currentOdometerKm} km` : '—'}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-gray-50"
        onClick={(e) => e.stopPropagation()}>
        <select
          className="text-xs border border-gray-200 rounded px-2 py-1 focus:outline-none"
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) onStatusChange(e.target.value);
            e.target.value = '';
          }}
        >
          <option value="" disabled>Change status</option>
          {STATUS_OPTIONS.filter((s) => s !== v.status).map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <div className="flex gap-1">
          <button onClick={onAssignDriver}
            className="text-xs text-blue-600 border border-blue-200 rounded px-2 py-1">
            Driver
          </button>
          <button onClick={onMaintenance}
            className="text-xs text-yellow-600 border border-yellow-200 rounded px-2 py-1">
            Service
          </button>
          <button onClick={onEdit}
            className="text-xs text-gray-600 border border-gray-200 rounded px-2 py-1">
            Edit
          </button>
        </div>
      </div>
    </div>
  );
};

const VehicleFormModal = ({ title, initial, onClose, onSubmit, loading, error }) => {
  const [form, setForm] = useState({
    vehicleNumber: initial?.vehicleNumber || '',
    make: initial?.make || '',
    model: initial?.model || '',
    year: initial?.year || '',
    type: initial?.type || 'TRUCK',
    capacityTons: initial?.capacityTons || '',
    assignedDriverName: initial?.assignedDriverName || '',
    assignedDriverPhone: initial?.assignedDriverPhone || '',
    currentOdometerKm: initial?.currentOdometerKm || '',
    insuranceNumber: initial?.insuranceNumber || '',
    notes: initial?.notes || '',
  });

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      year: parseInt(form.year),
      capacityTons: parseFloat(form.capacityTons),
      currentOdometerKm: form.currentOdometerKm ? parseFloat(form.currentOdometerKm) : null,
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
          <Field label="Vehicle Number">
            <input name="vehicleNumber" required value={form.vehicleNumber}
              onChange={handleChange} className={inputCls}
              placeholder="MH-12-AB-1234" disabled={!!initial} />
          </Field>
          <Field label="Type">
            <select name="type" value={form.type} onChange={handleChange} className={inputCls}>
              {VEHICLE_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Make">
            <input name="make" required value={form.make}
              onChange={handleChange} className={inputCls} placeholder="Tata" />
          </Field>
          <Field label="Model">
            <input name="model" required value={form.model}
              onChange={handleChange} className={inputCls} placeholder="Ace" />
          </Field>
          <Field label="Year">
            <input name="year" type="number" required value={form.year}
              onChange={handleChange} className={inputCls} placeholder="2022" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Capacity (Tons)">
            <input name="capacityTons" type="number" step="0.1" required value={form.capacityTons}
              onChange={handleChange} className={inputCls} placeholder="1.5" />
          </Field>
          <Field label="Odometer (km)">
            <input name="currentOdometerKm" type="number" value={form.currentOdometerKm}
              onChange={handleChange} className={inputCls} placeholder="15000" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Driver Name">
            <input name="assignedDriverName" value={form.assignedDriverName}
              onChange={handleChange} className={inputCls} placeholder="Ramesh Singh" />
          </Field>
          <Field label="Driver Phone">
            <input name="assignedDriverPhone" value={form.assignedDriverPhone}
              onChange={handleChange} className={inputCls} placeholder="+91-9876543210" />
          </Field>
        </div>
        <Field label="Insurance Number">
          <input name="insuranceNumber" value={form.insuranceNumber}
            onChange={handleChange} className={inputCls} placeholder="INS-2024-MH12AB1234" />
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

const AssignDriverModal = ({ vehicle, onClose, onSubmit, loading }) => {
  const [form, setForm] = useState({
    driverName: vehicle.assignedDriverName || '',
    driverPhone: vehicle.assignedDriverPhone || '',
  });
  return (
    <Modal title={`Assign Driver — ${vehicle.vehicleNumber}`} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }} className="space-y-4">
        <Field label="Driver Name">
          <input required value={form.driverName}
            onChange={(e) => setForm({ ...form, driverName: e.target.value })}
            className={inputCls} placeholder="Ramesh Singh" />
        </Field>
        <Field label="Driver Phone">
          <input required value={form.driverPhone}
            onChange={(e) => setForm({ ...form, driverPhone: e.target.value })}
            className={inputCls} placeholder="+91-9876543210" />
        </Field>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit" disabled={loading}
            className="px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50">
            {loading ? 'Assigning...' : 'Assign Driver'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const MaintenanceModal = ({ vehicle, onClose, onSubmit, loading }) => {
  const [form, setForm] = useState({
    lastMaintenanceDate: '',
    nextMaintenanceDue: '',
    currentOdometerKm: vehicle.currentOdometerKm || '',
    notes: '',
  });
  return (
    <Modal title={`Record Service — ${vehicle.vehicleNumber}`} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }} className="space-y-4">
        <Field label="Last Maintenance Date">
          <input type="datetime-local" required value={form.lastMaintenanceDate}
            onChange={(e) => setForm({ ...form, lastMaintenanceDate: e.target.value })}
            className={inputCls} />
        </Field>
        <Field label="Next Maintenance Due">
          <input type="datetime-local" required value={form.nextMaintenanceDue}
            onChange={(e) => setForm({ ...form, nextMaintenanceDue: e.target.value })}
            className={inputCls} />
        </Field>
        <Field label="Current Odometer (km)">
          <input type="number" value={form.currentOdometerKm}
            onChange={(e) => setForm({ ...form, currentOdometerKm: e.target.value })}
            className={inputCls} placeholder="15000" />
        </Field>
        <Field label="Service Notes">
          <textarea value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className={inputCls} rows={2} placeholder="Oil change, tyre rotation..." />
        </Field>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit" disabled={loading}
            className="px-4 py-2 text-sm bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 disabled:opacity-50">
            {loading ? 'Recording...' : 'Record Service'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const VehicleDetailModal = ({ vehicle: v, onClose }) => (
  <Modal title={`${v.vehicleNumber} — ${v.make} ${v.model}`} onClose={onClose}>
    <div className="space-y-2 text-sm">
      {[
        ['Vehicle Number',  v.vehicleNumber],
        ['Make / Model',    `${v.make} ${v.model}`],
        ['Year',            v.year],
        ['Type',            v.type],
        ['Capacity',        `${v.capacityTons} tons`],
        ['Status',          v.status?.replace('_', ' ')],
        ['Driver',          v.assignedDriverName || '—'],
        ['Driver Phone',    v.assignedDriverPhone || '—'],
        ['Odometer',        v.currentOdometerKm ? `${v.currentOdometerKm} km` : '—'],
        ['Insurance #',     v.insuranceNumber || '—'],
        ['Insurance Expiry',formatDateTime(v.insuranceExpiry)],
        ['Last Service',    formatDateTime(v.lastMaintenanceDate)],
        ['Next Service',    formatDateTime(v.nextMaintenanceDue)],
        ['Notes',           v.notes || '—'],
        ['Added On',        formatDateTime(v.createdAt)],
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

export default Fleet;