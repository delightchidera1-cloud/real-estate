import { useEffect, useState } from 'react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { ConfirmModal } from '../../components/ConfirmModal';

export default function SuperAdminUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmConfig, setConfirmConfig] = useState<{ isOpen: boolean; title: string; message: string; type: 'danger' | 'warning'; onConfirm: () => void } | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/super-admin/users');
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSuspend = (id: string, currentStatus: boolean) => {
    setConfirmConfig({
      isOpen: true,
      title: currentStatus ? 'Unsuspend User' : 'Suspend User',
      message: `Are you sure you want to ${currentStatus ? 'unsuspend' : 'suspend'} this user?`,
      type: currentStatus ? 'warning' : 'danger',
      onConfirm: async () => {
        try {
          await api.put(`/super-admin/users/${id}/suspend`, { isSuspended: !currentStatus });
          fetchUsers();
          setConfirmConfig(null);
        } catch (err) {
          console.error(err);
        }
      }
    });
  };

  const handleRoleChange = async (id: string, newRole: string) => {
    try {
      await api.put(`/super-admin/users/${id}/role`, { role: newRole });
      fetchUsers();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update user role');
    }
  };

  return (
    <div className="font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 font-heading">Users & Roles</h1>
          <p className="text-sm text-slate-500 mt-1">Manage all platform participants and permissions.</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-slate-400">Loading users...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200">
                  <th className="px-6 py-4 font-semibold font-heading">User</th>
                  <th className="px-6 py-4 font-semibold font-heading">Role</th>
                  <th className="px-6 py-4 font-semibold font-heading">Status</th>
                  <th className="px-6 py-4 font-semibold font-heading">Last Active</th>
                  <th className="px-6 py-4 font-semibold text-right font-heading">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-slate-100">
                {users.map(u => (
                  <tr key={u.id} className={`transition-colors ${u.isSuspended ? 'bg-red-50/30' : 'hover:bg-slate-50'}`}>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div>
                          <p className={`font-bold ${u.isSuspended ? 'text-slate-500 line-through' : 'text-slate-800'}`}>
                            {u.firstName} {u.lastName}
                          </p>
                          <p className={`text-xs font-mono ${u.isSuspended ? 'text-red-500' : 'text-slate-500'}`}>
                            {u.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {u.role === 'SUPER_ADMIN' ? (
                        <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded text-xs font-bold border border-slate-200">SUPER_ADMIN</span>
                      ) : (
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold rounded px-2 py-1 outline-none"
                        >
                          <option value="CLIENT">CLIENT</option>
                          <option value="AGENT">AGENT</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {u.isSuspended ? (
                        <span className="flex items-center text-red-600 text-xs font-bold">
                          <span className="w-2 h-2 rounded-full bg-red-500 mr-1.5"></span> Suspended
                        </span>
                      ) : (
                        <span className="flex items-center text-green-600 text-xs font-bold">
                          <span className="w-2 h-2 rounded-full bg-green-500 mr-1.5"></span> Active
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {u.role !== 'SUPER_ADMIN' && (
                        <button onClick={() => handleSuspend(u.id, !!u.isSuspended)} className={`text-xs font-bold ${u.isSuspended ? 'text-green-600 hover:text-green-700' : 'text-red-500 hover:text-red-700'}`}>
                          {u.isSuspended ? 'Unsuspend' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {confirmConfig && (
        <ConfirmModal
          isOpen={confirmConfig.isOpen}
          title={confirmConfig.title}
          message={confirmConfig.message}
          type={confirmConfig.type}
          onConfirm={confirmConfig.onConfirm}
          onCancel={() => setConfirmConfig(null)}
        />
      )}
    </div>
  );
}
