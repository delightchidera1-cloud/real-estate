import { useEffect, useState } from 'react';
import { Shield, Clock, User as UserIcon, AlertCircle } from 'lucide-react';
import api from '../../api/axios';

interface UserInfo {
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
}

interface AuditLog {
  id: string;
  action: string;
  performedById: string;
  targetUserId?: string | null;
  targetPropertyId?: string | null;
  details?: string | null;
  createdAt: string;
  performedBy: UserInfo;
  targetUser?: UserInfo | null;
}

export default function SuperAdminAudit() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const res = await api.get('/super-admin/audit-logs');
      setLogs(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch audit logs');
    } finally {
      setLoading(false);
    }
  };

  const getActionBadge = (action: string) => {
    if (action.includes('SUSPEND') || action.includes('REJECT') || action.includes('DELETED')) {
      return <span className="px-2.5 py-1 bg-red-100 text-red-700 text-xs font-bold rounded border border-red-200">{action}</span>;
    }
    if (action.includes('APPROVED')) {
      return <span className="px-2.5 py-1 bg-green-100 text-green-700 text-xs font-bold rounded border border-green-200">{action}</span>;
    }
    if (action.includes('SETTINGS') || action.includes('UPDATE')) {
      return <span className="px-2.5 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded border border-blue-200">{action}</span>;
    }
    return <span className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded border border-slate-200">{action}</span>;
  };

  return (
    <div className="font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 font-heading">Audit Logs</h1>
          <p className="text-sm text-slate-500 mt-1">Review system activities and admin actions.</p>
        </div>
        <button 
          onClick={fetchLogs}
          className="mt-4 sm:mt-0 flex items-center justify-center px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors shadow-sm"
        >
          <Clock className="w-4 h-4 mr-2" />
          Refresh Logs
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start text-red-800">
          <AlertCircle className="w-5 h-5 mr-3 shrink-0 mt-0.5" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-12">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Shield className="w-12 h-12 text-slate-300 mb-4" />
            <h3 className="text-lg font-bold text-slate-800 mb-1">No Audit Logs</h3>
            <p className="text-slate-500 text-sm max-w-sm">No administrative actions have been recorded yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <th className="p-4 pl-6 font-semibold">Action</th>
                  <th className="p-4 font-semibold">Performed By</th>
                  <th className="p-4 font-semibold">Target / Details</th>
                  <th className="p-4 pr-6 font-semibold text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="p-4 pl-6">
                      {getActionBadge(log.action)}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center mr-3 border border-slate-200">
                          <UserIcon className="w-4 h-4 text-slate-500" />
                        </div>
                        <div>
                          <div className="font-semibold text-sm text-slate-800">
                            {log.performedBy.firstName || log.performedBy.lastName 
                              ? `${log.performedBy.firstName || ''} ${log.performedBy.lastName || ''}`.trim()
                              : 'Super Admin'}
                          </div>
                          <div className="text-xs text-slate-500">{log.performedBy.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      {log.targetUser ? (
                        <div>
                          <div className="font-medium text-sm text-slate-700">Target User: {log.targetUser.email}</div>
                          <div className="text-xs text-slate-500">Role: {log.targetUser.role}</div>
                        </div>
                      ) : log.details ? (
                        <div className="text-sm text-slate-600">{log.details}</div>
                      ) : (
                        <span className="text-sm text-slate-400 italic">System Action</span>
                      )}
                    </td>
                    <td className="p-4 pr-6 text-right whitespace-nowrap">
                      <div className="text-sm font-medium text-slate-700">
                        {new Date(log.createdAt).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {new Date(log.createdAt).toLocaleTimeString()}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
