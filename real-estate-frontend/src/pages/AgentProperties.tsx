import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { ConfirmModal } from '../components/ConfirmModal';

export default function AgentProperties() {
  const navigate = useNavigate();
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [confirmConfig, setConfirmConfig] = useState<{ isOpen: boolean; title: string; message: string; onConfirm: () => void } | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      setCurrentUser(JSON.parse(userStr));
    } else {
      navigate('/login');
    }
  }, [navigate]);

  useEffect(() => {
    if (currentUser) {
      fetchProperties();
    }
  }, [currentUser]);

  const fetchProperties = async () => {
    setLoading(true);
    try {
      const res = await api.get('/properties');
      // Filter for properties belonging to this agent
      const myProperties = res.data.filter((p: any) => p.publisher?.id === currentUser.id);
      setProperties(myProperties);
    } catch (error) {
      console.error("Failed to load properties", error);
      toast.error("Failed to load your properties.");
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
          await api.delete(`/properties/${id}`);
          toast.success("Property deleted successfully.");
          fetchProperties();
          setConfirmConfig(null);
        } catch (error) {
          console.error("Failed to delete property", error);
          toast.error("Failed to delete property.");
        }
      }
    });
  };

  const handleEditProperty = (id: string) => {
    navigate(`/agent/properties/edit/${id}`);
  };

  if (loading) {
    return <div className="p-8 text-slate-500 font-sans text-center mt-20">Loading your properties...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">My Properties</h1>
            <p className="text-slate-500 mt-1">Manage your active real estate listings.</p>
          </div>
          <button 
            onClick={() => navigate('/publish')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-6 rounded-xl shadow transition"
          >
            + Add New Property
          </button>
        </div>

        {properties.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 shadow-sm">
            <svg className="w-16 h-16 text-slate-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
            <h3 className="text-xl font-bold text-slate-800 mb-2">No Properties Listed Yet</h3>
            <p className="text-slate-500 mb-6">You haven't published any properties to the marketplace.</p>
            <button 
              onClick={() => navigate('/publish')}
              className="text-indigo-600 font-bold bg-indigo-50 hover:bg-indigo-100 py-3 px-8 rounded-xl transition"
            >
              List Your First Property
            </button>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Image</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Title & Location</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Price</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {properties.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition">
                      <td className="px-6 py-4">
                        {p.images && p.images.length > 0 ? (
                          <img src={p.images[0]} alt={p.title} className="w-16 h-12 object-cover rounded-lg border border-slate-200 shadow-sm" />
                        ) : (
                          <div className="w-16 h-12 bg-slate-100 rounded-lg border border-slate-200 flex items-center justify-center text-xs text-slate-400">No Img</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-900">{p.title}</p>
                        <p className="text-xs text-slate-500 mt-1">{p.location}</p>
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-900">
                        ₦{p.price.toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                          p.status === 'FOR_RENT' ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700'
                        }`}>
                          {p.status === 'FOR_RENT' ? 'Rent' : 'Sale'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button 
                          onClick={() => handleEditProperty(p.id)} 
                          className="text-indigo-600 hover:text-indigo-800 text-sm font-bold bg-indigo-50 hover:bg-indigo-100 px-4 py-2 rounded-xl transition"
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => handleDeleteProperty(p.id)} 
                          className="text-rose-600 hover:text-rose-800 text-sm font-bold bg-rose-50 hover:bg-rose-100 px-4 py-2 rounded-xl transition"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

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
    </div>
  );
}
