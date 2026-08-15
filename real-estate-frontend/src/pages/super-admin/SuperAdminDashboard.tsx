import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Activity, AlertTriangle, Users, Home } from 'lucide-react';

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState({
    mrr: 0,
    pendingKycs: 0,
    activeListings: 0,
    registeredAgents: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/super-admin/stats')
      .then(res => setStats(res.data))
      .catch(err => console.error("Failed to load super admin stats", err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-slate-400 font-sans">Loading dashboard...</div>;
  }

  return (
    <div className="font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 font-heading">Platform Overview</h1>
          <p className="text-sm text-slate-500 mt-1">Real-time metrics across all regions and brokerages.</p>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Revenue (MRR)" value={`$${stats.mrr.toLocaleString()}`} icon={<Activity />} color="green" />
        <StatCard title="Pending KYC Reviews" value={stats.pendingKycs} icon={<AlertTriangle />} color="red" />
        <StatCard title="Active Listings" value={stats.activeListings} icon={<Home />} color="blue" />
        <StatCard title="Registered Agents" value={stats.registeredAgents} icon={<Users />} color="purple" />
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }: { title: string, value: string | number, icon: React.ReactNode, color: string }) {
  const colors: Record<string, string> = {
    green: 'bg-green-100 text-green-600',
    red: 'bg-red-100 text-red-600',
    blue: 'bg-blue-100 text-blue-600',
    purple: 'bg-purple-100 text-purple-600'
  };

  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm relative overflow-hidden">
      <div className="flex items-center justify-between mb-3 relative z-10">
        <h3 className="text-slate-500 text-sm font-semibold">{title}</h3>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${colors[color]}`}>
          {React.cloneElement(icon as React.ReactElement, { className: 'w-4 h-4' } as any)}
        </div>
      </div>
      <div className="flex items-baseline relative z-10">
        <span className="text-2xl font-bold text-slate-800 font-heading">{value}</span>
      </div>
    </div>
  );
}
