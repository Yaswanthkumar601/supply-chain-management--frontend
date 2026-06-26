import { useQuery } from '@tanstack/react-query';
import { getDashboardSummary } from '../../api/reportsApi';
import Navbar from '../../components/common/Navbar';
import StatCard from '../../components/common/StatCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  ShoppingCart, Package, Users, FileText,
  Warehouse, Truck, Car, AlertTriangle
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie,
  Cell, Legend
} from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

const Dashboard = () => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await getDashboardSummary();
      return res.data.data.summary;
    },
    refetchInterval: 30000,
  });

  if (isLoading) return (
    <div className="flex-1">
      <Navbar title="Dashboard" />
      <LoadingSpinner />
    </div>
  );

  if (isError) return (
    <div className="flex-1">
      <Navbar title="Dashboard" />
      <div className="p-8 text-red-500">Failed to load dashboard data.</div>
    </div>
  );

  const orderChartData = [
    { name: 'Total',     value: data.orders.total },
    { name: 'Delivered', value: data.orders.delivered },
    { name: 'Cancelled', value: data.orders.cancelled },
  ];

  const inventoryChartData = [
    { name: 'Total Items',   value: data.inventory.total },
    { name: 'Low Stock',     value: data.inventory.lowStock },
    { name: 'Out of Stock',  value: data.inventory.outOfStock },
  ];

  const overviewPieData = [
    { name: 'Orders',     value: Number(data.orders.total) },
    { name: 'Inventory',  value: Number(data.inventory.total) },
    { name: 'Suppliers',  value: Number(data.suppliers.total) },
    { name: 'Shipments',  value: Number(data.shipments.total) },
    { name: 'Warehouses', value: Number(data.warehouses.total) },
    { name: 'Vehicles',   value: Number(data.fleet.total) },
  ];

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <Navbar title="Dashboard" />

      <main className="flex-1 p-6 space-y-6">

        {/* ── Stat cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <StatCard
            title="Total Orders"
            value={data.orders.total}
            subtitle={`${data.orders.delivered} delivered`}
            icon={ShoppingCart}
            color="blue"
          />
          <StatCard
            title="Inventory Items"
            value={data.inventory.total}
            subtitle={`${data.inventory.lowStock} low stock`}
            icon={Package}
            color="green"
          />
          <StatCard
            title="Active Suppliers"
            value={data.suppliers.active}
            subtitle={`${data.suppliers.total} total`}
            icon={Users}
            color="purple"
          />
          <StatCard
            title="Shipments"
            value={data.shipments.total}
            subtitle={`${data.shipments.active} active`}
            icon={Truck}
            color="teal"
          />
          <StatCard
            title="Warehouses"
            value={data.warehouses.total}
            subtitle={`${data.warehouses.nearlyFull} nearly full`}
            icon={Warehouse}
            color="yellow"
          />
          <StatCard
            title="Fleet Vehicles"
            value={data.fleet.total}
            subtitle={`${data.fleet.available} available`}
            icon={Car}
            color="blue"
          />
        </div>

        {/* ── Alerts row ── */}
        {(data.inventory.outOfStock > 0 ||
          data.shipments.delayed > 0 ||
          data.fleet.maintenanceDue > 0 ||
          data.warehouses.nearlyFull > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.inventory.outOfStock > 0 && (
              <AlertBanner
                color="red"
                icon={AlertTriangle}
                message={`${data.inventory.outOfStock} item(s) out of stock`}
              />
            )}
            {data.shipments.delayed > 0 && (
              <AlertBanner
                color="yellow"
                icon={AlertTriangle}
                message={`${data.shipments.delayed} delayed shipment(s)`}
              />
            )}
            {data.fleet.maintenanceDue > 0 && (
              <AlertBanner
                color="yellow"
                icon={AlertTriangle}
                message={`${data.fleet.maintenanceDue} vehicle(s) need maintenance`}
              />
            )}
            {data.warehouses.nearlyFull > 0 && (
              <AlertBanner
                color="orange"
                icon={AlertTriangle}
                message={`${data.warehouses.nearlyFull} warehouse(s) nearly full`}
              />
            )}
          </div>
        )}

        {/* ── Charts row ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Orders bar chart */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Orders Overview</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={orderChartData} barSize={36}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Inventory bar chart */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Inventory Status</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={inventoryChartData} barSize={36}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Module overview pie chart */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Module Overview</h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={overviewPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {overviewPieData.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => (
                    <span style={{ fontSize: 11 }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ── Summary table ── */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700">Module Summary</h3>
          </div>
          <div className="divide-y divide-gray-50">
            {[
              {
                module: 'Orders',
                total: data.orders.total,
                status: `${data.orders.delivered} delivered, ${data.orders.cancelled} cancelled`,
                health: data.orders.cancelled > data.orders.delivered ? 'warn' : 'good',
              },
              {
                module: 'Inventory',
                total: data.inventory.total,
                status: `${data.inventory.lowStock} low stock, ${data.inventory.outOfStock} out of stock`,
                health: data.inventory.outOfStock > 0 ? 'bad' : data.inventory.lowStock > 0 ? 'warn' : 'good',
              },
              {
                module: 'Suppliers',
                total: data.suppliers.total,
                status: `${data.suppliers.active} active`,
                health: 'good',
              },
              {
                module: 'Shipments',
                total: data.shipments.total,
                status: `${data.shipments.active} active, ${data.shipments.delayed} delayed`,
                health: data.shipments.delayed > 0 ? 'warn' : 'good',
              },
              {
                module: 'Warehouses',
                total: data.warehouses.total,
                status: `${data.warehouses.nearlyFull} nearly full`,
                health: data.warehouses.nearlyFull > 0 ? 'warn' : 'good',
              },
              {
                module: 'Fleet',
                total: data.fleet.total,
                status: `${data.fleet.available} available, ${data.fleet.maintenanceDue} maintenance due`,
                health: data.fleet.maintenanceDue > 0 ? 'warn' : 'good',
              },
            ].map((row) => (
              <div key={row.module} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-3">
                  <HealthDot health={row.health} />
                  <span className="text-sm font-medium text-gray-700">{row.module}</span>
                </div>
                <span className="text-sm text-gray-500">{row.status}</span>
                <span className="text-sm font-semibold text-gray-800 w-12 text-right">
                  {row.total}
                </span>
              </div>
            ))}
          </div>
        </div>

      </main>
    </div>
  );
};

const AlertBanner = ({ color, icon: Icon, message }) => {
  const colors = {
    red:    'bg-red-50 border-red-200 text-red-700',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    orange: 'bg-orange-50 border-orange-200 text-orange-700',
  };
  return (
    <div className={`flex items-center gap-2 px-4 py-3 rounded-lg border text-sm ${colors[color]}`}>
      <Icon size={16} />
      {message}
    </div>
  );
};

const HealthDot = ({ health }) => {
  const colors = {
    good: 'bg-green-400',
    warn: 'bg-yellow-400',
    bad:  'bg-red-400',
  };
  return <span className={`w-2 h-2 rounded-full ${colors[health]}`} />;
};

export default Dashboard;