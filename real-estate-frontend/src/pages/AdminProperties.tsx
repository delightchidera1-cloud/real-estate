import { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { ConfirmModal } from '../components/ConfirmModal';

export default function AdminProperties() {
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmConfig, setConfirmConfig] = useState<{ isOpen: boolean; title: string; message: string; onConfirm: () => void } | null>(null);

  useEffect(() => {
    fetchProperties();
  }, []);

  const fetchProperties = async () => {
    setLoading(true);
    try {
      const res = await api.get('/properties');
      setProperties(res.data);
    } catch (error) {
      console.error("Failed to load properties", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProperty = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'Delete Property',
      message: 'Are you sure you want to delete this property? This action cannot be undone.',
      onConfirm: async () => {
        try {
          await api.delete(`/admin/properties/${id}`);
          fetchProperties();
          setConfirmConfig(null);
        } catch (error) {
          console.error("Failed to delete property", error);
          toast.error("Failed to delete property.");
        }
      }
    });
  };

  if (loading) {
    return <div className="p-8 text-zinc-400 font-sans">Loading properties...</div>;
  }

  return (
    <div className="p-8 font-sans">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Properties Directory</h1>
        <p className="text-zinc-400 mt-1">Manage all real estate listings.</p>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-900/50 border-b border-zinc-800">
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Title & Location</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Price</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {properties.map((p) => (
                <tr key={p.id} className="hover:bg-zinc-800/30 transition">
                  <td className="px-6 py-4">
                    <span className="font-mono text-xs text-zinc-500 bg-zinc-950 px-2 py-1 rounded border border-zinc-800">{p.id.substring(0, 8)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-bold text-white">{p.title}</p>
                    <p className="text-xs text-zinc-400 mt-1">{p.location}</p>
                  </td>
                  <td className="px-6 py-4 font-bold text-emerald-400">
                    ₦{p.price.toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${p.status === 'FOR_RENT' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      }`}>
                      {p.status === 'FOR_RENT' ? 'Rent' : 'Sale'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => handleDeleteProperty(p.id)} className="text-red-400 hover:text-red-300 text-sm font-bold bg-red-500/10 hover:bg-red-500/20 px-4 py-2 rounded-xl transition border border-red-500/20">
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
          confirmText="Delete Property"
          onConfirm={confirmConfig.onConfirm}
          onCancel={() => setConfirmConfig(null)}
        />
      )}
    </div>
  );
}
