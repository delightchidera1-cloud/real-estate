import { useState, useEffect } from 'react';
import api from '../api/axios';
import { ShieldCheck, Trash2, KeyRound, UserCheck, AlertCircle } from 'lucide-react';

export default function AdminRecords() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/logs');
      setLogs(res.data);
    } catch (error) {
      console.error("Failed to load logs", error);
    } finally {
      setLoading(false);
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'PASSWORD_RESET_REQUEST': return <KeyRound className="w-5 h-5 text-amber-500" />;
      case 'ROLE_CHANGED': return <ShieldCheck className="w-5 h-5 text-blue-500" />;
      case 'AGENT_APPROVED': return <UserCheck className="w-5 h-5 text-emerald-500" />;
      case 'USER_DELETED': 
      case 'PROPERTY_DELETED': 
      case 'AGENT_REJECTED': return <Trash2 className="w-5 h-5 text-red-500" />;
      default: return <AlertCircle className="w-5 h-5 text-zinc-500" />;
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'PASSWORD_RESET_REQUEST': return 'bg-amber-500/10 border-amber-500/20';
      case 'ROLE_CHANGED': return 'bg-blue-500/10 border-blue-500/20';
      case 'AGENT_APPROVED': return 'bg-emerald-500/10 border-emerald-500/20';
      case 'USER_DELETED': 
      case 'PROPERTY_DELETED': 
      case 'AGENT_REJECTED': return 'bg-red-500/10 border-red-500/20';
      default: return 'bg-zinc-800 border-zinc-700';
    }
  };

  if (loading) {
    return <div className="p-8 text-zinc-400 font-sans">Loading records...</div>;
  }

  return (
    <div className="p-8 font-sans">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">System Records</h1>
          <p className="text-zinc-400 mt-1">Timeline of all administrative actions and system notifications.</p>
        </div>
        <button onClick={fetchLogs} className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white font-medium rounded-xl transition border border-zinc-700 text-sm">
          Refresh
        </button>
      </div>
      
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl">
        {logs.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-zinc-500 font-medium">No records found.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {logs.map((log) => (
              <div key={log.id} className="flex gap-4 p-4 rounded-2xl hover:bg-zinc-800/50 transition border border-transparent hover:border-zinc-700/50">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${getActionColor(log.action)}`}>
                  {getActionIcon(log.action)}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <h3 className="text-white font-bold text-sm tracking-wide mb-1 flex items-center gap-2">
                      {log.action.replace(/_/g, ' ')}
                      {log.action === 'PASSWORD_RESET_REQUEST' && (
                        <span className="bg-amber-500 text-black text-[10px] font-extrabold px-1.5 py-0.5 rounded uppercase">Alert</span>
                      )}
                    </h3>
                    <span className="text-xs text-zinc-500 font-medium whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-zinc-400 text-sm">{log.details}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
