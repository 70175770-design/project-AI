import React from 'react';
import {
  LayoutDashboard,
  Boxes,
  Car,
  Warehouse,
  ShoppingCart,
  PackagePlus,
  Truck,
  Users,
  TrendingUp,
  FileSpreadsheet,
  Bell,
  LogOut,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  unreadCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentPage, onNavigate, unreadCount }) => {
  const { user, logout } = useAuth();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products Catalog', icon: Boxes },
    { id: 'vehicles', label: 'Vehicle Compatibility', icon: Car },
    { id: 'inventory', label: 'Inventory & Stock', icon: Warehouse },
    { id: 'pos', label: 'Point of Sale (POS)', icon: ShoppingCart, highlight: true },
    { id: 'purchases', label: 'Purchase Orders', icon: PackagePlus },
    { id: 'suppliers', label: 'Suppliers', icon: Truck },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'demand-analytics', label: 'Demand & Restock', icon: TrendingUp },
    { id: 'reports', label: 'Reports & Exports', icon: FileSpreadsheet },
    { id: 'notifications', label: 'Alerts & History', icon: Bell, badge: unreadCount },
  ];

  const getRoleBadgeColor = (role?: string) => {
    switch (role) {
      case 'admin':
        return 'bg-red-500/10 text-red-400 border-red-500/30';
      case 'manager':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      default:
        return 'bg-teal-blue/20 text-mint-green border-teal-blue/40';
    }
  };

  return (
    <aside className="w-64 bg-dark-navy border-r border-steel-blue/60 flex flex-col h-screen select-none shrink-0">
      {/* Header / Logo */}
      <div className="p-5 border-b border-steel-blue/60 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-steel-blue via-teal-blue to-mint-green p-0.5 shadow-lg shadow-teal-blue/20 flex items-center justify-center">
          <div className="w-full h-full bg-dark-navy rounded-[10px] flex items-center justify-center">
            <Car className="w-5 h-5 text-teal-blue" />
          </div>
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-lg tracking-tight text-white">AutoStock</span>
          </div>
          <p className="text-[10px] text-slate-400 tracking-wider font-mono">PARTS & INVENTORY</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase font-mono">
          Operations
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all group ${
                isActive
                  ? 'bg-gradient-to-r from-teal-blue/30 to-steel-blue/20 text-mint-green border-l-4 border-mint-green font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-steel-blue/40'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-mint-green' : 'text-slate-400 group-hover:text-teal-blue'}`} />
                <span>{item.label}</span>
              </div>

              <div className="flex items-center gap-1.5">
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-500 text-white shadow-sm shadow-red-500/50">
                    {item.badge}
                  </span>
                )}
                {item.highlight && !isActive && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-blue/20 text-mint-green border border-teal-blue/30">
                    POS
                  </span>
                )}
                {isActive && <ChevronRight className="w-3.5 h-3.5 text-mint-green" />}
              </div>
            </button>
          );
        })}
      </nav>

      {/* User Footer Card */}
      <div className="p-3 border-t border-steel-blue/60 bg-dark-navy/90">
        <div className="p-2.5 rounded-xl bg-steel-blue/40 border border-steel-blue/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-steel-blue flex items-center justify-center font-bold text-xs text-mint-green border border-teal-blue/30 shrink-0">
              {user?.full_name ? user.full_name[0] : 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{user?.full_name || 'Staff'}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded border ${getRoleBadgeColor(user?.role)}`}>
                  {user?.role || 'staff'}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={logout}
            title="Log out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
