import React from 'react';
import { motion } from 'motion/react';
import { 
  LayoutDashboard, 
  PackagePlus, 
  Users, 
  MapPin, 
  Wallet, 
  ChevronLeft, 
  ChevronRight,
  LogOut,
  Package,
  ShieldCheck
} from 'lucide-react';
import { cn } from '../lib/utils';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  userRole: 'admin' | 'user';
  onLogout: () => void;
}

export default function Sidebar({ collapsed, setCollapsed, activeTab, setActiveTab, userRole, onLogout }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'data-entry', label: 'Data Entry', icon: PackagePlus },
    { id: 'merchants', label: 'Merchants', icon: Users },
    { id: 'areas', label: 'Area Management', icon: MapPin },
    { id: 'accounts', label: 'Accounts', icon: Wallet },
    ...(userRole === 'admin' ? [{ id: 'users', label: 'User Management', icon: ShieldCheck }] : []),
  ];

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 80 : 260 }}
      className={cn(
        "h-screen bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 transition-all duration-300 ease-in-out relative z-40",
        collapsed ? "items-center" : "items-stretch"
      )}
    >
      {/* Logo Section */}
      <div className={cn(
        "h-20 flex items-center px-6 border-b border-slate-800",
        collapsed ? "justify-center" : "justify-between"
      )}>
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl text-white tracking-tight">Rapid Parcel</span>
          </div>
        )}
        {collapsed && (
          <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
            <Package className="w-6 h-6 text-white" />
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-6 px-3 space-y-2">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group relative",
              activeTab === item.id 
                ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20" 
                : "hover:bg-slate-800 hover:text-white"
            )}
          >
            <item.icon className={cn("w-5 h-5 shrink-0", activeTab === item.id ? "text-white" : "text-slate-400 group-hover:text-white")} />
            {!collapsed && <span className="font-medium">{item.label}</span>}
            
            {collapsed && (
              <div className="absolute left-16 bg-slate-800 text-white px-3 py-1.5 rounded-md text-sm opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 shadow-xl border border-slate-700">
                {item.label}
              </div>
            )}
          </button>
        ))}
      </nav>

      {/* Footer / Toggle */}
      <div className="p-4 border-t border-slate-800 space-y-2">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-red-500/10 hover:text-red-500 transition-all group relative"
        >
          <LogOut className="w-5 h-5 shrink-0" />
          {!collapsed && <span className="font-medium">Logout</span>}
          {collapsed && (
            <div className="absolute left-16 bg-red-600 text-white px-3 py-1.5 rounded-md text-sm opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 shadow-xl">
              Logout
            </div>
          )}
        </button>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center p-2 rounded-lg hover:bg-slate-800 transition-colors text-slate-400 hover:text-white"
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </button>
      </div>
    </motion.aside>
  );
}
