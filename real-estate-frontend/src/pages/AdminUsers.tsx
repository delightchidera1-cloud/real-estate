import { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { ConfirmModal } from '../components/ConfirmModal';

export default function AdminUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmConfig, setConfirmConfig] = useState<{ isOpen: boolean; title: string; message: string; onConfirm: () => void } | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users');
      setUsers(res.data);
    } catch (error) {
      console.error("Failed to load users", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (id: string, newRole: string) => {
    try {
      await api.put(`/admin/users/${id}/role`, { role: newRole });
      fetchUsers();
    } catch (error) {
      console.error("Failed to change user role", error);
      toast.error("Failed to change user role.");
    }
  };

  const handleDeleteUser = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'Delete User',
      message: 'Are you sure you want to completely delete this user and all their associated data? This cannot be undone.',
      onConfirm: async () => {
        try {
          await api.delete(`/admin/users/${id}`);
          fetchUsers();
          setConfirmConfig(null);
        } catch (error) {
          console.error("Failed to delete user", error);
          toast.error("Failed to delete user.");
        }
      }
    });
  };

  const handleSuspendUser = async (id: string, currentStatus: boolean) => {
    try {
      await api.put(`/admin/users/${id}/suspend`, { isSuspended: !currentStatus });
      fetchUsers();
    } catch (error) {
      console.error("Failed to toggle user suspension", error);
      toast.error("Failed to update user status.");
    }
  };

  if (loading) {
    return <div className="p-8 text-zinc-400 font-sans">Loading users...</div>;
  }

  return (
    <div className="p-8 font-sans">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-white tracking-tight">User Directory</h1>
        <p className="text-zinc-400 mt-1">Manage all registered users and agents.</p>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-900/50 border-b border-zinc-800">
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">User ID</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Email Address</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Role</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-zinc-800/30 transition">
                  <td className="px-6 py-4">
                    <span className="font-mono text-xs text-zinc-500 bg-zinc-950 px-2 py-1 rounded border border-zinc-800">{u.id.substring(0, 8)}...</span>
                  </td>
                  <td className="px-6 py-4 font-medium text-white">
                    {u.email}
                  </td>
                  <td className="px-6 py-4">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className={`text-xs font-bold capitalize border rounded-full px-3 py-1 outline-none cursor-pointer appearance-none ${u.role === 'ADMIN' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                          u.role === 'AGENT' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                            'bg-zinc-800 text-zinc-300 border-zinc-700'
                        }`}
                      disabled={u.role === 'ADMIN'}
                    >
                      <option value="CLIENT" className="bg-zinc-900 text-white">Client</option>
                      <option value="AGENT" className="bg-zinc-900 text-white">Agent</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium">
                    {u.isSuspended ? (
                      <span className="text-red-400 bg-red-500/10 px-2 py-1 rounded-lg border border-red-500/20 text-xs">Suspended</span>
                    ) : (
                      <span className="text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-500/20 text-xs">Active</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleSuspendUser(u.id, !!u.isSuspended)}
                      className="text-amber-400 hover:text-amber-300 text-sm font-bold bg-amber-500/10 hover:bg-amber-500/20 px-4 py-2 rounded-xl transition border border-amber-500/20 mr-2"
                    >
                      {u.isSuspended ? 'Unsuspend' : 'Suspend'}
                    </button>
                    <button onClick={() => handleDeleteUser(u.id)} className="text-red-400 hover:text-red-300 text-sm font-bold bg-red-500/10 hover:bg-red-500/20 px-4 py-2 rounded-xl transition border border-red-500/20">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {confirmConfig && (
        <ConfirmModal
          isOpen={confirmConfig.isOpen}
          title={confirmConfig.title}
          message={confirmConfig.message}
          type="danger"
          confirmText="Delete User"
          onConfirm={confirmConfig.onConfirm}
          onCancel={() => setConfirmConfig(null)}
        />
      )}
    </div>
  );
}
