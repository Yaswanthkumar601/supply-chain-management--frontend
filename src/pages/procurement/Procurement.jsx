import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getPOs, createPO, submitPO, approvePO,
  rejectPO, markAsOrdered, markAsReceived, cancelPO
} from '../../api/procurementApi';
import Navbar from '../../components/common/Navbar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getStatusColor, formatCurrency, formatDateTime } from '../../utils/helpers';
import { Plus, X, ChevronLeft, ChevronRight, Search } from 'lucide-react';

const STATUS_OPTIONS = ['DRAFT','SUBMITTED','APPROVED','REJECTED','ORDERED','RECEIVED','CANCELLED'];

const LIFECYCLE = {
  DRAFT:     { next: 'submit',  label: 'Submit',      action: (id, _, m) => m.submit(id) },
  SUBMITTED: { next: 'approve', label: 'Approve',     action: (id, _, m) => m.approve(id) },
  APPROVED:  { next: 'order',   label: 'Mark Ordered', action: (id, _, m) => m.order(id) },
  ORDERED:   { next: 'receive', label: 'Mark Received', action: (id, _, m) => m.receive(id) },
};

const Procurement = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedPO, setSelectedPO] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [approveModal, setApproveModal] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['procurement', page],
    queryFn: async () => {
      const res = await getPOs(page, 10);
      return res.data.data;
    },
  });

  const invalidate = () => queryClient.invalidateQueries(['procurement']);

  const createMutation = useMutation({
    mutationFn: createPO,
    onSuccess: () => { invalidate(); setShowAddModal(false); },
  });

  const submitMutation = useMutation({
    mutationFn: submitPO,
    onSuccess: invalidate,
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, data }) => approvePO(id, data),
    onSuccess: () => { invalidate(); setApproveModal(null); },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }) => rejectPO(id, reason),
    onSuccess: () => { invalidate(); setRejectModal(null); },
  });

  const orderMutation = useMutation({
    mutationFn: markAsOrdered,
    onSuccess: invalidate,
  });

  const receiveMutation = useMutation({
    mutationFn: markAsReceived,
    onSuccess: invalidate,
  });

  const cancelMutation = useMutation({
    mutationFn: cancelPO,
    onSuccess: invalidate,
  });

  const pos = data?.content || [];
  const totalPages = data?.totalPages || 0;
  const totalElements = data?.totalElements || 0;

  const filtered = pos.filter((p) => {
    const matchSearch = search === '' ||
      p.poNumber.toLowerCase().includes(search.toLowerCase()) ||
      p.supplierName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === '' || p.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <Navbar title="Procurement" />

      <main className="flex-1 p-6 space-y-4">

        {/* ── Toolbar ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search PO or supplier..."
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
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus size={16} />
            New PO
          </button>
        </div>

        {/* ── Table ── */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <p className="text-sm text-gray-500">{totalElements} purchase orders</p>
          </div>

          {isLoading ? <LoadingSpinner /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wide">
                  <tr>
                    {['PO Number','Supplier','Item','Qty','Total','Status','Created','Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                        No purchase orders found
                      </td>
                    </tr>
                  ) : filtered.map((po) => (
                    <tr
                      key={po.id}
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => setSelectedPO(po)}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-primary-600">
                        {po.poNumber}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-800">
                        {po.supplierName}
                      </td>
                      <td className="px-4 py-3 text-gray-600 max-w-[160px] truncate">
                        {po.itemDescription}
                      </td>
                      <td className="px-4 py-3 text-gray-800">{po.quantity}</td>
                      <td className="px-4 py-3 font-medium text-gray-800">
                        {formatCurrency(po.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(po.status)}`}>
                          {po.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {formatDateTime(po.createdAt)}
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1 flex-wrap">
                          {po.status === 'DRAFT' && (
                            <ActionBtn
                              label="Submit"
                              color="blue"
                              onClick={() => submitMutation.mutate(po.id)}
                            />
                          )}
                          {po.status === 'SUBMITTED' && (
                            <>
                              <ActionBtn
                                label="Approve"
                                color="green"
                                onClick={() => setApproveModal(po)}
                              />
                              <ActionBtn
                                label="Reject"
                                color="red"
                                onClick={() => setRejectModal(po)}
                              />
                            </>
                          )}
                          {po.status === 'APPROVED' && (
                            <ActionBtn
                              label="Order"
                              color="blue"
                              onClick={() => orderMutation.mutate(po.id)}
                            />
                          )}
                          {po.status === 'ORDERED' && (
                            <ActionBtn
                              label="Received"
                              color="green"
                              onClick={() => receiveMutation.mutate(po.id)}
                            />
                          )}
                          {!['RECEIVED','CANCELLED','REJECTED'].includes(po.status) && (
                            <ActionBtn
                              label="Cancel"
                              color="red"
                              onClick={() => cancelMutation.mutate(po.id)}
                            />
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
        <CreatePOModal
          onClose={() => setShowAddModal(false)}
          onSubmit={(data) => createMutation.mutate(data)}
          loading={createMutation.isPending}
          error={createMutation.error?.response?.data?.message}
        />
      )}

      {selectedPO && (
        <PODetailModal po={selectedPO} onClose={() => setSelectedPO(null)} />
      )}

      {approveModal && (
        <ApproveModal
          po={approveModal}
          onClose={() => setApproveModal(null)}
          onSubmit={(data) => approveMutation.mutate({ id: approveModal.id, data })}
          loading={approveMutation.isPending}
        />
      )}

      {rejectModal && (
        <RejectModal
          po={rejectModal}
          onClose={() => setRejectModal(null)}
          onSubmit={(reason) => rejectMutation.mutate({ id: rejectModal.id, reason })}
          loading={rejectMutation.isPending}
        />
      )}
    </div>
  );
};

const ActionBtn = ({ label, color, onClick }) => {
  const colors = {
    blue:  'text-blue-600 border-blue-200 hover:border-blue-400 hover:text-blue-800',
    green: 'text-green-600 border-green-200 hover:border-green-400 hover:text-green-800',
    red:   'text-red-500 border-red-200 hover:border-red-400 hover:text-red-700',
  };
  return (
    <button
      onClick={onClick}
      className={`text-xs border rounded px-2 py-1 transition-colors ${colors[color]}`}
    >
      {label}
    </button>
  );
};

const CreatePOModal = ({ onClose, onSubmit, loading, error }) => {
  const [form, setForm] = useState({
    supplierId: '', supplierName: '', itemDescription: '',
    quantity: '', unitPrice: '', deliveryAddress: '', notes: '',
  });

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      supplierId: parseInt(form.supplierId),
      quantity: parseInt(form.quantity),
      unitPrice: parseFloat(form.unitPrice),
    });
  };

  return (
    <Modal title="Create Purchase Order" onClose={onClose}>
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Supplier ID">
            <input name="supplierId" type="number" required value={form.supplierId}
              onChange={handleChange} className={inputCls} placeholder="1" />
          </Field>
          <Field label="Supplier Name">
            <input name="supplierName" required value={form.supplierName}
              onChange={handleChange} className={inputCls} placeholder="Acme Corp" />
          </Field>
        </div>
        <Field label="Item Description">
          <input name="itemDescription" required value={form.itemDescription}
            onChange={handleChange} className={inputCls} placeholder="500 units of M10 bolts" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Quantity">
            <input name="quantity" type="number" required min="1" value={form.quantity}
              onChange={handleChange} className={inputCls} />
          </Field>
          <Field label="Unit Price (₹)">
            <input name="unitPrice" type="number" step="0.01" required value={form.unitPrice}
              onChange={handleChange} className={inputCls} />
          </Field>
        </div>
        <Field label="Delivery Address">
          <input name="deliveryAddress" value={form.deliveryAddress}
            onChange={handleChange} className={inputCls} placeholder="Warehouse A, Mumbai" />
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
            {loading ? 'Creating...' : 'Create PO'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const ApproveModal = ({ po, onClose, onSubmit, loading }) => {
  const [approvedBy, setApprovedBy] = useState('');
  return (
    <Modal title={`Approve — ${po.poNumber}`} onClose={onClose}>
      <div className="mb-4 p-3 bg-green-50 rounded-lg text-sm text-green-800">
        Approving {po.itemDescription} from {po.supplierName} for {formatCurrency(po.totalAmount)}
      </div>
      <Field label="Approved By">
        <input value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)}
          className={inputCls} placeholder="Your name" required />
      </Field>
      <div className="flex justify-end gap-3 mt-4">
        <button onClick={onClose}
          className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">
          Cancel
        </button>
        <button
          onClick={() => onSubmit({ approvedBy })}
          disabled={!approvedBy || loading}
          className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
          {loading ? 'Approving...' : 'Confirm Approval'}
        </button>
      </div>
    </Modal>
  );
};

const RejectModal = ({ po, onClose, onSubmit, loading }) => {
  const [reason, setReason] = useState('');
  return (
    <Modal title={`Reject — ${po.poNumber}`} onClose={onClose}>
      <div className="mb-4 p-3 bg-red-50 rounded-lg text-sm text-red-800">
        Rejecting PO from {po.supplierName}
      </div>
      <Field label="Rejection Reason">
        <textarea value={reason} onChange={(e) => setReason(e.target.value)}
          className={inputCls} rows={3} placeholder="Reason for rejection..." required />
      </Field>
      <div className="flex justify-end gap-3 mt-4">
        <button onClick={onClose}
          className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">
          Cancel
        </button>
        <button
          onClick={() => onSubmit(reason)}
          disabled={!reason || loading}
          className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50">
          {loading ? 'Rejecting...' : 'Confirm Rejection'}
        </button>
      </div>
    </Modal>
  );
};

const PODetailModal = ({ po, onClose }) => (
  <Modal title={`PO — ${po.poNumber}`} onClose={onClose}>
    <div className="space-y-2 text-sm">
      {[
        ['Supplier',      po.supplierName],
        ['Item',          po.itemDescription],
        ['Quantity',      po.quantity],
        ['Unit Price',    formatCurrency(po.unitPrice)],
        ['Total Amount',  formatCurrency(po.totalAmount)],
        ['Status',        po.status],
        ['Delivery To',   po.deliveryAddress || '—'],
        ['Approved By',   po.approvedBy || '—'],
        ['Approved At',   formatDateTime(po.approvedAt)],
        ['Rejection',     po.rejectionReason || '—'],
        ['Notes',         po.notes || '—'],
        ['Created',       formatDateTime(po.createdAt)],
        ['Updated',       formatDateTime(po.updatedAt)],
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

export default Procurement;