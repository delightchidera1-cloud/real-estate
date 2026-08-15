import React, { useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Users, FileText, Settings, ShieldCheck, LogOut } from 'lucide-react';

export function AdminLayout() {
  const navigate = useNavigate();

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    if (!user || user.role !== 'ADMIN') {
      navigate('/');
    }
  }, [navigate]);

  return (
    <div className="min-h-screen bg-zinc-950 flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-zinc-800 bg-zinc-900/30 flex flex-col hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b border-zinc-800">
          <ShieldCheck className="w-6 h-6 text-primary mr-2" />
          <span className="text-white font-bold tracking-wide">Admin Portal</span>
        </div>
        
        <nav className="flex-1 py-6 px-4 space-y-1">
          <NavItem icon={<ShieldCheck />} label="Overview" to="/admin" />
          <NavItem icon={<Users />} label="Verification Queue" to="/admin/queue" />
          <NavItem icon={<Users />} label="User Directory" to="/admin/users" />
          <NavItem icon={<FileText />} label="Properties" to="/admin/properties" />
          <NavItem icon={<FileText />} label="All Records" to="/admin/records" />
          <NavItem icon={<Settings />} label="Settings" to="/admin/settings" />
        </nav>

        <div className="p-4 border-t border-zinc-800">
          <button className="flex items-center w-full px-4 py-2 text-zinc-400 hover:text-white transition-colors rounded-lg hover:bg-zinc-800">
            <LogOut className="w-5 h-5 mr-3" />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Top Header Mobile */}
        <div className="md:hidden h-16 flex items-center px-6 border-b border-zinc-800 bg-zinc-900/30">
          <ShieldCheck className="w-6 h-6 text-primary mr-2" />
          <span className="text-white font-bold">Admin Portal</span>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function NavItem({ icon, label, to }: { icon: React.ReactNode; label: string; to: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center px-4 py-3 rounded-xl transition-colors ${
          isActive
            ? 'bg-primary/10 text-primary font-medium'
            : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-white'
        }`
      }
    >
      <span className="w-5 h-5 mr-3">{icon}</span>
      {label}
    </NavLink>
  );
}
