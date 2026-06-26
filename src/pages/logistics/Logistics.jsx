import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getShipments, createShipment, updateShipmentStatus,
  confirmDelivery, getActiveShipments, getDelayedShipments
} from '../../api/logisticsApi';
import Navbar from '../../components/common/Navbar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getStatusColor, formatDateTime } from '../../utils/helpers';
import { Plus, X, ChevronLeft, ChevronRight, Search, AlertTriangle } from 'lucide-react';

const STATUS_OPTIONS = [
  'PENDING','PICKED_UP','IN_TRANSIT',
  'OUT_FOR_DELIVERY','DELIVERED','FAILED_DELIVERY','RETURNED'
];

const Logistics = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState(null);
  const [deliverModal, setDeliverModal] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['shipments', page],
    queryFn: async () => {
      const res = await getShipments(page, 10);
      return res.data.data;
    },
  });

  const { data: activeData } = useQuery({
    queryKey: ['activeShipments'],
    queryFn: async () => {
      const res = await getActiveShipments();
      return res.data.data;
    },
  });

  const { data: delayedData } = useQuery({
    queryKey: ['delayedShipments'],
    queryFn: async () => {
      const res = await getDelayedShipments();
      return res.data.data;
    },
  });

  const invalidate = () => {
    queryClient.invalidateQueries(['shipments']);
    queryClient.invalidateQueries(['activeShipments']);
    queryClient.invalidateQueries(['delayedShipments']);
  };

  const createMutation = useMutation({
    mutationFn: createShipment,
    onSuccess: () => { invalidate(); setShowAddModal(false); },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => updateShipmentStatus(id, status),
    onSuccess: invalidate,
  });

  const deliverMutation = useMutation({
    mutationFn: ({ id, data }) => confirmDelivery(id, data),
    onSuccess: () => { invalidate(); setDeliverModal(null); },
  });

  const shipments = data?.content || [];
  const totalPages = data?.totalPages || 0;
  const totalElements = data?.totalElements || 0;

  const filtered = shipments.filter((s) => {
    const matchSearch = search === '' ||
      s.trackingNumber.toLowerCase().includes(search.toLowerCase()) ||
      s.recipientName.toLowerCase().includes(search.toLowerCase()) ||
      s.carrierName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === '' || s.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <Navbar title="Logistics & Shipments" />

      <main className="flex-1 p-6 space-y-4">

        {/* ── Summary pills ── */}
        <div className="flex flex-wrap gap-3">
          <SummaryPill label="Active shipments" value={activeData?.length ?? 0} color="blue" />
          <SummaryPill label="Delayed" value={delayedData?.length ?? 0} color="red" />
          <SummaryPill label="Total" value={totalElements} color="gray" />
        </div>

        {/* ── Delayed alert ── */}
        {delayedData?.length > 0 && (
          <div className="flex items-center gap-2 px-4 py-2.5 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg w-fit">
            <AlertTriangle size={15} />
            {delayedData.length} shipment(s) are past their estimated delivery date
          </div>
        )}

        {/* ── Toolbar ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search tracking, carrier, recipient..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 w-64"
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
            New Shipment
          </button>
        </div>

        {/* ── Table ── */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <p className="text-sm text-gray-500">{totalElements} total shipments</p>
          </div>

          {isLoading ? <LoadingSpinner /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wide">
                  <tr>
                    {['Tracking #','Order #','Carrier','Recipient','Destination','Status','Created','Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                        No shipments found
                      </td>
                    </tr>
                  ) : filtered.map((s) => (
                    <tr
                      key={s.id}
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => setSelectedShipment(s)}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-primary-600">
                        {s.trackingNumber}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-600">
                        {s.orderNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{s.carrierName}</p>
                        {s.carrierTrackingId && (
                          <p className="text-xs text-gray-400">{s.carrierTrackingId}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{s.recipientName}</p>
                        <p className="text-xs text-gray-400">{s.recipientPhone}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-600 max-w-[140px] truncate">
                        {s.destinationAddress}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(s.status)}`}>
                          {s.status?.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {formatDateTime(s.createdAt)}
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1 flex-wrap">
                          {s.status === 'OUT_FOR_DELIVERY' && (
                            <button
                              onClick={() => setDeliverModal(s)}
                              className="text-xs text-green-600 border border-green-200 hover:border-green-400 rounded px-2 py-1 transition-colors"
                            >
                              Deliver
                            </button>
                          )}
                          {!['DELIVERED','RETURNED','FAILED_DELIVERY'].includes(s.status) && (
                            <select
                              className="text-xs border border-gray-200 rounded px-2 py-1 focus:outline-none"
                              defaultValue=""
                              onChange={(e) => {
                                if (e.target.value)
                                  statusMutation.mutate({ id: s.id, status: e.target.value });
                                e.target.value = '';
                              }}
                            >
                              <option value="" disabled>Update</option>
                              {STATUS_OPTIONS
                                .filter((st) => st !== s.status && st !== 'DELIVERED')
                                .map((st) => (
                                  <option key={st} value={st}>{st.replace('_', ' ')}</option>
                              ))}
                            </select>
                          )}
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
        <CreateShipmentModal
          onClose={() => setShowAddModal(false)}
          onSubmit={(data) => createMutation.mutate(data)}
          loading={createMutation.isPending}
          error={createMutation.error?.response?.data?.message}
        />
      )}

      {selectedShipment && (
        <ShipmentDetailModal
          shipment={selectedShipment}
          onClose={() => setSelectedShipment(null)}
        />
      )}

      {deliverModal && (
        <DeliverModal
          shipment={deliverModal}
          onClose={() => setDeliverModal(null)}
          onSubmit={(data) => deliverMutation.mutate({ id: deliverModal.id, data })}
          loading={deliverMutation.isPending}
        />
      )}
    </div>
  );
};

const SummaryPill = ({ label, value, color }) => {
  const colors = {
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    red:  'bg-red-50 text-red-700 border-red-200',
    gray: 'bg-gray-50 text-gray-700 border-gray-200',
  };
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm ${colors[color]}`}>
      <span className="font-semibold">{value}</span>
      <span className="text-xs opacity-70">{label}</span>
    </div>
  );
};

const CreateShipmentModal = ({ onClose, onSubmit, loading, error }) => {
  const [form, setForm] = useState({
    orderId: '', orderNumber: '', carrierName: '',
    carrierTrackingId: '', originAddress: '', destinationAddress: '',
    recipientName: '', recipientPhone: '', weightKg: '', notes: '',
  });

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      orderId: parseInt(form.orderId),
      weightKg: form.weightKg ? parseFloat(form.weightKg) : null,
    });
  };

  return (
    <Modal title="Create Shipment" onClose={onClose}>
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Order ID">
            <input name="orderId" type="number" required value={form.orderId}
              onChange={handleChange} className={inputCls} placeholder="1" />
          </Field>
          <Field label="Order Number">
            <input name="orderNumber" required value={form.orderNumber}
              onChange={handleChange} className={inputCls} placeholder="ORD-xxx" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Carrier Name">
            <input name="carrierName" required value={form.carrierName}
              onChange={handleChange} className={inputCls} placeholder="Blue Dart" />
          </Field>
          <Field label="Carrier Tracking ID">
            <input name="carrierTrackingId" value={form.carrierTrackingId}
              onChange={handleChange} className={inputCls} placeholder="BD123456" />
          </Field>
        </div>
        <Field label="Origin Address">
          <input name="originAddress" required value={form.originAddress}
            onChange={handleChange} className={inputCls} placeholder="Warehouse A, Mumbai" />
        </Field>
        <Field label="Destination Address">
          <input name="destinationAddress" required value={form.destinationAddress}
            onChange={handleChange} className={inputCls} placeholder="123 Main St, Delhi" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Recipient Name">
            <input name="recipientName" required value={form.recipientName}
              onChange={handleChange} className={inputCls} placeholder="John Doe" />
          </Field>
          <Field label="Recipient Phone">
            <input name="recipientPhone" required value={form.recipientPhone}
              onChange={handleChange} className={inputCls} placeholder="+91-9876543210" />
          </Field>
        </div>
        <Field label="Weight (kg)">
          <input name="weightKg" type="number" step="0.1" value={form.weightKg}
            onChange={handleChange} className={inputCls} placeholder="2.5" />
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
            {loading ? 'Creating...' : 'Create Shipment'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const DeliverModal = ({ shipment, onClose, onSubmit, loading }) => {
  const [form, setForm] = useState({ proofOfDelivery: '', notes: '' });
  return (
    <Modal title={`Confirm Delivery — ${shipment.trackingNumber}`} onClose={onClose}>
      <div className="mb-4 p-3 bg-green-50 rounded-lg text-sm text-green-800">
        Confirming delivery to {shipment.recipientName} at {shipment.destinationAddress}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }} className="space-y-4">
        <Field label="Proof of Delivery Reference">
          <input required value={form.proofOfDelivery}
            onChange={(e) => setForm({ ...form, proofOfDelivery: e.target.value })}
            className={inputCls} placeholder="SIGN-JohnDoe-20260405" />
        </Field>
        <Field label="Notes">
          <textarea value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className={inputCls} rows={2} placeholder="Delivered and signed by recipient" />
        </Field>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit" disabled={loading}
            className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
            {loading ? 'Confirming...' : 'Confirm Delivery'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const ShipmentDetailModal = ({ shipment: s, onClose }) => (
  <Modal title={`Shipment — ${s.trackingNumber}`} onClose={onClose}>
    <div className="space-y-2 text-sm">
      {[
        ['Tracking #',       s.trackingNumber],
        ['Order #',          s.orderNumber],
        ['Carrier',          s.carrierName],
        ['Carrier Tracking', s.carrierTrackingId || '—'],
        ['Origin',           s.originAddress],
        ['Destination',      s.destinationAddress],
        ['Recipient',        s.recipientName],
        ['Phone',            s.recipientPhone],
        ['Status',           s.status?.replace('_', ' ')],
        ['Weight',           s.weightKg ? `${s.weightKg} kg` : '—'],
        ['Dimensions',       s.dimensions || '—'],
        ['Est. Delivery',    formatDateTime(s.estimatedDelivery)],
        ['Actual Delivery',  formatDateTime(s.actualDelivery)],
        ['Proof of Delivery',s.proofOfDelivery || '—'],
        ['Notes',            s.notes || '—'],
        ['Created',          formatDateTime(s.createdAt)],
      ].map(([label, value]) => (
        <div key={label} className="flex justify-between py-2 border-b border-gray-50">
          <span className="text-gray-500">{label}</span>
          <span className="font-medium text-gray-800 text-right max-w-[220px]">{value}</span>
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

export default Logistics;