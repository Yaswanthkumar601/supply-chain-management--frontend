import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  getDashboardSummary, getOrderReport, getInventoryReport,
  getSupplierReport, getProcurementReport,
  getWarehouseReport, getLogisticsReport, getFleetReport
} from '../../api/reportsApi';
import Navbar from '../../components/common/Navbar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency } from '../../utils/helpers';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
  LineChart, Line
} from 'recharts';
import {
  ShoppingCart, Package, Users, FileText,
  Warehouse, Truck, Car, BarChart3
} from 'lucide-react';

const COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#f97316'];

const TABS = [
  { key: 'overview',    label: 'Overview',    icon: BarChart3 },
  { key: 'orders',      label: 'Orders',      icon: ShoppingCart },
  { key: 'inventory',   label: 'Inventory',   icon: Package },
  { key: 'suppliers',   label: 'Suppliers',   icon: Users },
  { key: 'procurement', label: 'Procurement', icon: FileText },
  { key: 'warehouses',  label: 'Warehouses',  icon: Warehouse },
  { key: 'logistics',   label: 'Logistics',   icon: Truck },
  { key: 'fleet',       label: 'Fleet',       icon: Car },
];

const Reports = () => {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <Navbar title="Reports & Analytics" />

      <main className="flex-1 p-6 space-y-4">

        {/* ── Tab bar ── */}
        <div className="flex flex-wrap gap-2">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
                ${activeTab === key
                  ? 'bg-primary-600 text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>

        {/* ── Tab content ── */}
        {activeTab === 'overview'    && <OverviewReport />}
        {activeTab === 'orders'      && <OrdersReport />}
        {activeTab === 'inventory'   && <InventoryReport />}
        {activeTab === 'suppliers'   && <SuppliersReport />}
        {activeTab === 'procurement' && <ProcurementReport />}
        {activeTab === 'warehouses'  && <WarehousesReport />}
        {activeTab === 'logistics'   && <LogisticsReport />}
        {activeTab === 'fleet'       && <FleetReport />}
      </main>
    </div>
  );
};

/* ─────────────── Overview ─────────────── */
const OverviewReport = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['report-overview'],
    queryFn: async () => (await getDashboardSummary()).data.data.summary,
  });

  if (isLoading) return <LoadingSpinner />;

  const moduleData = [
    { name: 'Orders',     value: Number(data.orders.total) },
    { name: 'Inventory',  value: Number(data.inventory.total) },
    { name: 'Suppliers',  value: Number(data.suppliers.total) },
    { name: 'Shipments',  value: Number(data.shipments.total) },
    { name: 'Warehouses', value: Number(data.warehouses.total) },
    { name: 'Fleet',      value: Number(data.fleet.total) },
  ];

  const alertData = [
    { name: 'Low stock',       value: Number(data.inventory.lowStock) },
    { name: 'Out of stock',    value: Number(data.inventory.outOfStock) },
    { name: 'Delayed ships',   value: Number(data.shipments.delayed) },
    { name: 'Nearly full WH',  value: Number(data.warehouses.nearlyFull) },
    { name: 'Maintenance due', value: Number(data.fleet.maintenanceDue) },
  ];

  return (
    <div className="space-y-6">
      <SectionTitle title="Operations overview" subtitle="Live summary across all modules" />

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        {moduleData.map(({ name, value }, i) => (
          <MetricCard key={name} label={name} value={value} color={COLORS[i]} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Records per module">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={moduleData} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {moduleData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Active alerts">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={alertData} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
};

/* ─────────────── Orders ─────────────── */
const OrdersReport = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['report-orders'],
    queryFn: async () => (await getOrderReport()).data.data.summary,
  });

  if (isLoading) return <LoadingSpinner />;

  const chartData = [
    { name: 'Placed',     value: Number(data.placed) },
    { name: 'Confirmed',  value: Number(data.confirmed) },
    { name: 'Processing', value: Number(data.processing) },
    { name: 'Shipped',    value: Number(data.shipped) },
    { name: 'Delivered',  value: Number(data.delivered) },
    { name: 'Cancelled',  value: Number(data.cancelled) },
  ];

  const deliveryRate = data.totalOrders > 0
    ? ((data.delivered / data.totalOrders) * 100).toFixed(1)
    : 0;

  const cancellationRate = data.totalOrders > 0
    ? ((data.cancelled / data.totalOrders) * 100).toFixed(1)
    : 0;

  return (
    <div className="space-y-6">
      <SectionTitle title="Orders report" subtitle="Order volume and status breakdown" />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetricCard label="Total orders"      value={data.totalOrders}    color="#3b82f6" />
        <MetricCard label="Delivered"         value={data.delivered}      color="#10b981" />
        <MetricCard label="Delivery rate"     value={`${deliveryRate}%`}  color="#8b5cf6" />
        <MetricCard label="Cancellation rate" value={`${cancellationRate}%`} color="#ef4444" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Orders by status">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={chartData} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Status distribution">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={chartData} cx="50%" cy="50%"
                innerRadius={55} outerRadius={85}
                paddingAngle={3} dataKey="value">
                {chartData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend iconType="circle" iconSize={8}
                formatter={(v) => <span style={{ fontSize: 11 }}>{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
};

/* ─────────────── Inventory ─────────────── */
const InventoryReport = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['report-inventory'],
    queryFn: async () => (await getInventoryReport()).data.data.summary,
  });

  if (isLoading) return <LoadingSpinner />;

  const stockData = [
    { name: 'In Stock',      value: Number(data.inStock) },
    { name: 'Low Stock',     value: Number(data.lowStock) },
    { name: 'Out of Stock',  value: Number(data.outOfStock) },
  ];

  return (
    <div className="space-y-6">
      <SectionTitle title="Inventory report" subtitle="Stock levels and alert summary" />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetricCard label="Total items"   value={data.totalItems}   color="#3b82f6" />
        <MetricCard label="In stock"      value={data.inStock}      color="#10b981" />
        <MetricCard label="Low stock"     value={data.lowStock}     color="#f59e0b" />
        <MetricCard label="Out of stock"  value={data.outOfStock}   color="#ef4444" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Stock status breakdown">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={stockData} cx="50%" cy="50%"
                innerRadius={55} outerRadius={85}
                paddingAngle={3} dataKey="value">
                <Cell fill="#10b981" />
                <Cell fill="#f59e0b" />
                <Cell fill="#ef4444" />
              </Pie>
              <Tooltip />
              <Legend iconType="circle" iconSize={8}
                formatter={(v) => <span style={{ fontSize: 11 }}>{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Stock level comparison">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={stockData} barSize={48}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                <Cell fill="#10b981" />
                <Cell fill="#f59e0b" />
                <Cell fill="#ef4444" />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {data.lowStockItems?.length > 0 && (
        <AlertTable
          title="Low stock items"
          color="yellow"
          rows={data.lowStockItems.map((i) => ({
            label: i.productName,
            sub: i.sku,
            value: `${i.quantityInStock} / ${i.reorderLevel} units`,
          }))}
        />
      )}

      {data.outOfStockItems?.length > 0 && (
        <AlertTable
          title="Out of stock items"
          color="red"
          rows={data.outOfStockItems.map((i) => ({
            label: i.productName,
            sub: i.sku,
            value: '0 units',
          }))}
        />
      )}
    </div>
  );
};

/* ─────────────── Suppliers ─────────────── */
const SuppliersReport = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['report-suppliers'],
    queryFn: async () => (await getSupplierReport()).data.data.summary,
  });

  if (isLoading) return <LoadingSpinner />;

  const chartData = [
    { name: 'Active',           value: Number(data.active) },
    { name: 'Inactive',         value: Number(data.inactive) },
    { name: 'Pending Approval', value: Number(data.pendingApproval) },
    { name: 'Blacklisted',      value: Number(data.blacklisted) },
  ];

  return (
    <div className="space-y-6">
      <SectionTitle title="Suppliers report" subtitle="Supplier base and status overview" />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetricCard label="Total"           value={data.totalSuppliers}  color="#3b82f6" />
        <MetricCard label="Active"          value={data.active}          color="#10b981" />
        <MetricCard label="Pending"         value={data.pendingApproval} color="#f59e0b" />
        <MetricCard label="Blacklisted"     value={data.blacklisted}     color="#ef4444" />
      </div>

      <ChartCard title="Supplier status breakdown">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={chartData} barSize={48}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {chartData.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
};

/* ─────────────── Procurement ─────────────── */
const ProcurementReport = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['report-procurement'],
    queryFn: async () => (await getProcurementReport()).data.data.summary,
  });

  if (isLoading) return <LoadingSpinner />;

  const spendData = [
    { name: 'Pending spend',  value: Number(data.totalPendingSpend) },
    { name: 'Received spend', value: Number(data.totalReceivedSpend) },
  ];

  return (
    <div className="space-y-6">
      <SectionTitle title="Procurement report" subtitle="Purchase order volume and spend" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard label="Total POs"       value={data.totalPurchaseOrders}              color="#3b82f6" />
        <MetricCard label="Pending spend"   value={formatCurrency(data.totalPendingSpend)}  color="#f59e0b" />
        <MetricCard label="Received spend"  value={formatCurrency(data.totalReceivedSpend)} color="#10b981" />
      </div>

      <ChartCard title="Spend overview">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={spendData} barSize={64}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v) => formatCurrency(v)} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              <Cell fill="#f59e0b" />
              <Cell fill="#10b981" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
};

/* ─────────────── Warehouses ─────────────── */
const WarehousesReport = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['report-warehouses'],
    queryFn: async () => (await getWarehouseReport()).data.data.summary,
  });

  if (isLoading) return <LoadingSpinner />;

  const chartData = [
    { name: 'Total',        value: Number(data.totalWarehouses) },
    { name: 'Nearly full',  value: Number(data.nearlyFullWarehouses) },
    { name: 'Full',         value: Number(data.fullWarehouses) },
  ];

  return (
    <div className="space-y-6">
      <SectionTitle title="Warehouse report" subtitle="Capacity and occupancy overview" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard label="Total warehouses" value={data.totalWarehouses}      color="#3b82f6" />
        <MetricCard label="Nearly full"      value={data.nearlyFullWarehouses} color="#f59e0b" />
        <MetricCard label="Full"             value={data.fullWarehouses}       color="#ef4444" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Warehouse capacity status">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={chartData} barSize={48}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                <Cell fill="#3b82f6" />
                <Cell fill="#f59e0b" />
                <Cell fill="#ef4444" />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {data.nearlyFullDetails?.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">
              Nearly full warehouses
            </h3>
            <div className="space-y-3">
              {data.nearlyFullDetails.map((w) => (
                <div key={w.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-gray-800">{w.name}</span>
                    <span className="text-gray-500">{w.occupancyPercentage?.toFixed(1)}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-orange-400"
                      style={{ width: `${Math.min(w.occupancyPercentage, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {w.usedCapacity} / {w.totalCapacity} units
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ─────────────── Logistics ─────────────── */
const LogisticsReport = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['report-logistics'],
    queryFn: async () => (await getLogisticsReport()).data.data.summary,
  });

  if (isLoading) return <LoadingSpinner />;

  const statusData = [
    { name: 'Pending',    value: Number(data.pending) },
    { name: 'In transit', value: Number(data.inTransit) },
    { name: 'Delivered',  value: Number(data.delivered) },
    { name: 'Failed',     value: Number(data.failedDelivery) },
  ];

  const deliveryRate = data.totalShipments > 0
    ? ((data.delivered / data.totalShipments) * 100).toFixed(1)
    : 0;

  return (
    <div className="space-y-6">
      <SectionTitle title="Logistics report" subtitle="Shipment tracking and delivery performance" />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetricCard label="Total shipments"  value={data.totalShipments}   color="#3b82f6" />
        <MetricCard label="Delivered"        value={data.delivered}        color="#10b981" />
        <MetricCard label="Delivery rate"    value={`${deliveryRate}%`}    color="#8b5cf6" />
        <MetricCard label="Delayed"          value={data.delayedShipments} color="#ef4444" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Shipments by status">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={statusData} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {statusData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Delivery performance">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={statusData} cx="50%" cy="50%"
                innerRadius={55} outerRadius={85}
                paddingAngle={3} dataKey="value">
                {statusData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend iconType="circle" iconSize={8}
                formatter={(v) => <span style={{ fontSize: 11 }}>{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
};

/* ─────────────── Fleet ─────────────── */
const FleetReport = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['report-fleet'],
    queryFn: async () => (await getFleetReport()).data.data.summary,
  });

  if (isLoading) return <LoadingSpinner />;

  const chartData = [
    { name: 'Total',      value: Number(data.totalVehicles) },
    { name: 'Available',  value: Number(data.availableVehicles) },
    { name: 'Maint. due', value: Number(data.maintenanceDue) },
    { name: 'Expired ins',value: Number(data.expiredInsurance) },
  ];

  return (
    <div className="space-y-6">
      <SectionTitle title="Fleet report" subtitle="Vehicle availability and maintenance status" />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetricCard label="Total vehicles"   value={data.totalVehicles}     color="#3b82f6" />
        <MetricCard label="Available"        value={data.availableVehicles} color="#10b981" />
        <MetricCard label="Maintenance due"  value={data.maintenanceDue}    color="#f59e0b" />
        <MetricCard label="Expired insurance"value={data.expiredInsurance}  color="#ef4444" />
      </div>

      <ChartCard title="Fleet status overview">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={chartData} barSize={48}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {chartData.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {data.maintenanceDueDetails?.length > 0 && (
        <AlertTable
          title="Vehicles due for maintenance"
          color="yellow"
          rows={data.maintenanceDueDetails.map((v) => ({
            label: `${v.vehicleNumber} — ${v.make} ${v.model}`,
            sub: v.assignedDriverName || 'No driver',
            value: v.status?.replace('_', ' '),
          }))}
        />
      )}
    </div>
  );
};

/* ─────────────── Shared components ─────────────── */
const SectionTitle = ({ title, subtitle }) => (
  <div>
    <h2 className="text-lg font-semibold text-gray-800 capitalize">{title}</h2>
    <p className="text-sm text-gray-400">{subtitle}</p>
  </div>
);

const MetricCard = ({ label, value, color }) => (
  <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
    <div className="w-2 h-2 rounded-full mb-3" style={{ backgroundColor: color }} />
    <p className="text-2xl font-bold text-gray-800">{value}</p>
    <p className="text-xs text-gray-400 mt-1">{label}</p>
  </div>
);

const ChartCard = ({ title, children }) => (
  <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
    <h3 className="text-sm font-semibold text-gray-700 mb-4">{title}</h3>
    {children}
  </div>
);

const AlertTable = ({ title, color, rows }) => {
  const colors = {
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    red:    'bg-red-50 border-red-200 text-red-800',
  };
  return (
    <div className={`rounded-xl border p-4 ${colors[color]}`}>
      <h3 className="text-sm font-semibold mb-3">{title}</h3>
      <div className="space-y-2">
        {rows.map((row, i) => (
          <div key={i} className="flex justify-between items-center text-sm bg-white/60 rounded-lg px-3 py-2">
            <div>
              <p className="font-medium">{row.label}</p>
              {row.sub && <p className="text-xs opacity-70">{row.sub}</p>}
            </div>
            <span className="font-semibold">{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Reports;