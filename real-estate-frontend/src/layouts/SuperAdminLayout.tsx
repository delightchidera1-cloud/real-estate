import React, { useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Shield, Users, FileText, Settings, Activity, LogOut, CheckCircle2 } from 'lucide-react';

export function SuperAdminLayout() {
  const navigate = useNavigate();

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    // Check if the user is SUPER_ADMIN and is the root email
    if (!user || user.role !== 'SUPER_ADMIN' || user.email !== 'delightchidera1@gmail.com') {
      navigate('/');
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden text-slate-800 bg-slate-50 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col hidden md:flex shrink-0 z-20 transition-all duration-300">
        {/* Brand */}
        <div className="h-16 flex items-center px-6 border-b border-slate-800 shrink-0">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center mr-3 shadow-lg shadow-blue-500/30">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold tracking-wider">ESTATE<span className="text-blue-400">ADMIN</span></span>
          <span className="ml-2 text-[10px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded border border-red-500/30 uppercase tracking-widest font-bold">Root</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 space-y-1">
          <div className="px-6 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 mt-4">Overview</div>
          <NavItem to="/super-admin" icon={<Activity />} label="Global Dashboard" end />

          <div className="px-6 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 mt-6">Management</div>
          <NavItem to="/super-admin/users" icon={<Users />} label="Users & Roles" />
          <NavItem to="/super-admin/kyc" icon={<CheckCircle2 />} label="KYC Queue" />

          <div className="px-6 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 mt-6">System</div>
          <NavItem to="/super-admin/settings" icon={<Settings />} label="Platform Settings" />
          <NavItem to="/super-admin/audit" icon={<FileText />} label="Audit Logs" />
        </nav>
        
        {/* User Profile */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex items-center shrink-0">
          <div className="w-10 h-10 rounded-full border-2 border-slate-700 bg-blue-600 flex items-center justify-center font-bold text-white">SA</div>
          <div className="ml-3 overflow-hidden">
            <p className="text-sm font-bold text-white truncate">Super Admin</p>
            <p className="text-xs text-blue-400 truncate">Root Access</p>
          </div>
          <button onClick={handleLogout} className="ml-auto text-slate-400 hover:text-white transition-colors p-2">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </aside>

      {/* Main Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-slate-50 relative">
        {/* Top Header */}
        <header className="h-16 bg-white shadow-sm flex items-center justify-between px-6 shrink-0 z-10">
          <div className="flex items-center flex-1">
            <h2 className="text-slate-800 font-bold sm:hidden">ESTATEADMIN</h2>
          </div>
          <div className="flex items-center space-x-3">
            <span className="hidden lg:flex items-center text-xs font-bold text-green-600 bg-green-50 border border-green-200 px-2.5 py-1 rounded-full mr-2">
              <span className="w-2 h-2 rounded-full bg-green-500 mr-1.5 animate-pulse"></span> Systems Operational
            </span>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function NavItem({ to, icon, label, end = false }: { to: string; icon: React.ReactNode; label: string; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex items-center justify-between px-6 py-2.5 transition-colors border-l-4 ${
          isActive
            ? 'border-blue-500 bg-blue-600/10 text-blue-400'
            : 'border-transparent text-slate-400 hover:bg-slate-800 hover:text-white'
        }`
      }
    >
      <div className="flex items-center">
        <span className="w-5 h-5 mr-3">{icon}</span>
        <span className="font-medium">{label}</span>
      </div>
    </NavLink>
  );
}
