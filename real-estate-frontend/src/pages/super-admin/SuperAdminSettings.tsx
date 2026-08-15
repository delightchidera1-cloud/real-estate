import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Settings, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SuperAdminSettings() {
  const [settings, setSettings] = useState({
    platformFeePercentage: 2.5,
    luxuryTierThreshold: 3000000,
    strictKycEnforcement: true
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Danger Zone Modal state
  const [showDangerModal, setShowDangerModal] = useState(false);
  const [dangerConfirmText, setDangerConfirmText] = useState('');
  const [dangerAction, setDangerAction] = useState<string | null>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/super-admin/settings');
      setSettings(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/super-admin/settings', settings);
      toast.success('Settings saved successfully');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const triggerDangerAction = (action: string) => {
    setDangerAction(action);
    setDangerConfirmText('');
    setShowDangerModal(true);
  };

  const confirmDangerAction = () => {
    if (dangerConfirmText === 'CONFIRM') {
      toast.success(`Action ${dangerAction} executed successfully (simulated)`);
      setShowDangerModal(false);
    }
  };

  if (loading) return <div className="p-8 text-slate-400">Loading settings...</div>;

  return (
    <div className="font-sans">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 font-heading">Platform Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Configure global parameters, fees, and integrations. Requires Root privileges.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Global Configs */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4 font-heading border-b border-slate-100 pb-2">Financial Engine</h2>
          
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Standard Platform Fee (%)</label>
              <p className="text-xs text-slate-500 mb-2">Base percentage taken from successful transactions.</p>
              <div className="flex items-center">
                <input 
                  type="number" 
                  value={settings.platformFeePercentage}
                  onChange={(e) => setSettings({...settings, platformFeePercentage: parseFloat(e.target.value)})}
                  className="w-24 border border-slate-300 rounded-l-lg px-3 py-2 outline-none focus:border-blue-500 bg-slate-50 font-mono font-bold text-slate-800" 
                />
                <span className="bg-slate-200 border-y border-r border-slate-300 px-3 py-2 rounded-r-lg text-slate-600">%</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Luxury Tier Threshold ($)</label>
              <p className="text-xs text-slate-500 mb-2">Properties above this value get automatic premium placement.</p>
              <input 
                type="number" 
                value={settings.luxuryTierThreshold}
                onChange={(e) => setSettings({...settings, luxuryTierThreshold: parseFloat(e.target.value)})}
                className="w-full sm:w-64 border border-slate-300 rounded-lg px-3 py-2 outline-none focus:border-blue-500 bg-slate-50 font-mono font-bold text-slate-800" 
              />
            </div>
            
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-0.5">Strict KYC Enforcement</label>
                <p className="text-xs text-slate-500">Require manual approval before agents can post.</p>
              </div>
              <label className="flex items-center cursor-pointer">
                <div className="relative">
                  <input type="checkbox" className="sr-only toggle-checkbox" checked={settings.strictKycEnforcement} onChange={(e) => setSettings({...settings, strictKycEnforcement: e.target.checked})} />
                  <div className={`block w-10 h-6 rounded-full transition-colors ${settings.strictKycEnforcement ? 'bg-blue-600' : 'bg-slate-300'}`}></div>
                  <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${settings.strictKycEnforcement ? 'transform translate-x-4' : ''}`}></div>
                </div>
              </label>
            </div>

            <button onClick={handleSave} disabled={saving} className="mt-4 w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-2 rounded-lg transition-colors flex justify-center items-center">
              <Settings className="w-4 h-4 mr-2" />
              {saving ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-white rounded-xl shadow-sm border-2 border-red-200 p-6 relative overflow-hidden danger-zone group">
          <div className="absolute top-0 right-0 p-4 opacity-10 text-red-500 group-hover:scale-110 transition-transform duration-500">
            <ShieldAlert className="w-32 h-32" />
          </div>
          <h2 className="text-lg font-bold text-red-600 mb-4 font-heading border-b border-red-100 pb-2 relative z-10 flex items-center">
            Danger Zone
          </h2>
          
          <div className="space-y-4 relative z-10 mt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-red-50 border border-red-100 rounded-lg">
              <div className="mb-3 sm:mb-0">
                <h4 className="font-bold text-slate-800 text-sm">Purge Elastic Cache</h4>
                <p className="text-xs text-slate-500">Forces a complete rebuild of the search index. High CPU load.</p>
              </div>
              <button onClick={() => triggerDangerAction('Purge Cache')} className="bg-red-100 text-red-700 hover:bg-red-600 hover:text-white border border-red-200 px-4 py-2 rounded font-bold text-xs transition-colors shrink-0">
                Purge Cache
              </button>
            </div>
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-red-50 border border-red-100 rounded-lg">
              <div className="mb-3 sm:mb-0">
                <h4 className="font-bold text-slate-800 text-sm">Halt All Trading</h4>
                <p className="text-xs text-slate-500">Instantly pauses all property listings and prevents new transactions.</p>
              </div>
              <button onClick={() => triggerDangerAction('Halt Trading')} className="bg-red-600 text-white hover:bg-red-700 border border-red-700 px-4 py-2 rounded font-bold text-xs transition-colors shrink-0">
                Initiate Halt
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Danger Modal */}
      {showDangerModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border-t-4 border-red-600">
            <h3 className="text-lg font-bold text-slate-800 mb-2">Confirm Destructive Action</h3>
            <p className="text-sm text-slate-600 mb-6">
              You are about to execute <strong>{dangerAction}</strong>. This action cannot be undone. Please type <span className="font-mono bg-slate-100 px-1 text-red-600 font-bold">CONFIRM</span> below to proceed.
            </p>
            <input 
              type="text" 
              value={dangerConfirmText}
              onChange={(e) => setDangerConfirmText(e.target.value)}
              placeholder="CONFIRM"
              className="w-full border border-slate-300 rounded-lg px-4 py-2 outline-none focus:border-red-500 font-mono text-center mb-6"
            />
            <div className="flex justify-end space-x-3">
              <button onClick={() => setShowDangerModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button 
                onClick={confirmDangerAction}
                disabled={dangerConfirmText !== 'CONFIRM'}
                className="px-4 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Execute Action
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
