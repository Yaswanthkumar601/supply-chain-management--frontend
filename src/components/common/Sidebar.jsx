import { NavLink, useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import {
  LayoutDashboard, ShoppingCart, Package, Users, FileText,
  Warehouse, Truck, Car, BarChart3, LogOut, ChevronRight
} from 'lucide-react';

const navItems = [
  { to: '/dashboard',   label: 'Dashboard',   icon: LayoutDashboard },
  { to: '/orders',      label: 'Orders',       icon: ShoppingCart },
  { to: '/inventory',   label: 'Inventory',    icon: Package },
  { to: '/suppliers',   label: 'Suppliers',    icon: Users },
  { to: '/procurement', label: 'Procurement',  icon: FileText },
  { to: '/warehouse',   label: 'Warehouse',    icon: Warehouse },
  { to: '/logistics',   label: 'Logistics',    icon: Truck },
  { to: '/fleet',       label: 'Fleet',        icon: Car },
  { to: '/reports',     label: 'Reports',      icon: BarChart3 },
];

const Sidebar = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="w-64 min-h-screen bg-gray-900 text-white flex flex-col">
      <div className="px-6 py-5 border-b border-gray-700">
        <h1 className="text-lg font-bold text-white">SCM Platform</h1>
        <p className="text-xs text-gray-400 mt-0.5">Supply Chain Management</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
              ${isActive
                ? 'bg-primary-600 text-white'
                : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`
            }
          >
            <Icon size={18} />
            <span>{label}</span>
            <ChevronRight size={14} className="ml-auto opacity-40" />
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-gray-700">
        <div className="mb-3 px-2">
          <p className="text-sm font-medium text-white">{user?.fullName}</p>
          <p className="text-xs text-gray-400">{user?.role?.replace('ROLE_', '')}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;