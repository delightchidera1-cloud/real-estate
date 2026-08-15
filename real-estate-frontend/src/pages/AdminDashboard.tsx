import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Search, Filter, X, CheckCircle2, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

export default function AdminDashboard() {
  const [applications, setApplications] = useState<any[]>([]);
  const [selectedVerification, setSelectedVerification] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/applications');
      setApplications(res.data);
    } catch (error) {
      console.error("Failed to load applications", error);
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (id: string, action: 'APPROVE' | 'REJECT') => {
    try {
      await api.put(`/admin/applications/${id}`, { action });
      setSelectedVerification(null);
      fetchApplications();
    } catch (error) {
      console.error("Failed to review application", error);
      toast.error("Failed to review application.");
    }
  };

  if (loading) {
    return <div className="p-8 text-zinc-400 font-sans">Loading verification queue...</div>;
  }

  return (
    <div className="p-8 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Verification Queue</h1>
          <p className="text-zinc-400 mt-1">Review and approve customer identity verifications.</p>
        </div>
        
        <div className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input 
              type="text" 
              placeholder="Search names or IDs..." 
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
            />
          </div>
          <button className="px-3 h-10 bg-zinc-800 border border-zinc-700 text-white rounded-xl hover:bg-zinc-700 transition">
            <Filter className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-4">
        {applications.length === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 text-center">
            <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">You're all caught up!</h3>
            <p className="text-zinc-400 max-w-sm mx-auto">There are no pending agent applications requiring your review at this moment.</p>
          </div>
        ) : (
          applications.map((item) => (
            <div 
              key={item.id} 
              className="bg-zinc-900 border border-zinc-800 rounded-2xl hover:border-zinc-700 hover:bg-zinc-800/50 transition-all cursor-pointer shadow-lg group"
              onClick={() => setSelectedVerification(item)}
            >
              <div className="p-5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-lg border border-primary/30 group-hover:scale-105 transition-transform">
                    {item.user?.firstName?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <h3 className="text-white font-bold">{item.user?.firstName} {item.user?.lastName}</h3>
                    <div className="text-xs text-zinc-500 flex items-center gap-2 mt-1 font-medium">
                      <span className="font-mono text-zinc-400">{item.nin}</span>
                      <span>•</span>
                      <span>{item.user?.email}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-xs text-zinc-500 flex items-center hidden sm:flex font-medium">
                    <Clock className="w-3.5 h-3.5 mr-1.5" />
                    {new Date(item.createdAt).toLocaleDateString()}
                  </div>
                  <div className="bg-amber-500/10 text-amber-500 border border-amber-500/20 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 uppercase tracking-wider">
                    <Clock className="w-3.5 h-3.5" />
                    Pending
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <AnimatePresence>
        {selectedVerification && (
          <ReviewModal 
            data={selectedVerification} 
            onClose={() => setSelectedVerification(null)} 
            onReview={handleReview}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ReviewModal({ data, onClose, onReview }: { data: any, onClose: () => void, onReview: (id: string, action: 'APPROVE' | 'REJECT') => void }) {
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 font-sans">
      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
        onClick={onClose}
      />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }} 
        animate={{ opacity: 1, scale: 1, y: 0 }} 
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-zinc-950 border border-zinc-800 rounded-3xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col relative z-10 shadow-2xl"
      >
        <div className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 bg-zinc-900/80 backdrop-blur-sm sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-white">Review Application</h2>
            <span className="text-xs font-mono bg-zinc-800 text-zinc-400 px-2 py-1 rounded-md">{data.id}</span>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white p-2 rounded-xl hover:bg-zinc-800 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col lg:flex-row gap-8">
          
          {/* Left Column: Media */}
          <div className="flex-1 space-y-8">
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary"></span>
                Video Verification
              </h3>
              <div className="w-full aspect-video bg-black rounded-2xl border border-zinc-800 flex items-center justify-center relative overflow-hidden group shadow-lg">
                <video src={data.videoUrl} className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity" controls />
              </div>
            </div>

            {(data.frontIdUrl || data.backIdUrl) && (
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Government ID
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {data.frontIdUrl && (
                    <a href={data.frontIdUrl} target="_blank" rel="noreferrer" className="aspect-[1.6] bg-zinc-900 rounded-2xl border border-zinc-700 flex items-center justify-center overflow-hidden hover:border-zinc-500 transition-colors cursor-zoom-in relative group">
                      <img src={data.frontIdUrl} alt="Front ID" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-sm font-bold">View Full</div>
                    </a>
                  )}
                  {data.backIdUrl && (
                    <a href={data.backIdUrl} target="_blank" rel="noreferrer" className="aspect-[1.6] bg-zinc-900 rounded-2xl border border-zinc-700 flex items-center justify-center overflow-hidden hover:border-zinc-500 transition-colors cursor-zoom-in relative group">
                      <img src={data.backIdUrl} alt="Back ID" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-sm font-bold">View Full</div>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Details */}
          <div className="w-full lg:w-96 space-y-8 bg-zinc-900/50 p-6 rounded-3xl border border-zinc-800">
            
            <div className="space-y-5">
              <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest border-b border-zinc-800 pb-2">Applicant Information</h3>
              
              <div className="space-y-4">
                <div>
                  <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">Full Name</span>
                  <span className="text-base font-semibold text-white">{data.user?.firstName} {data.user?.lastName}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">Email Address</span>
                  <span className="text-base font-medium text-zinc-300">{data.user?.email}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">Phone Number</span>
                  <span className="text-base font-medium text-zinc-300 font-mono">{data.user?.phone || 'Not provided'}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">National ID Number (NIN)</span>
                  <span className="text-base font-medium text-primary font-mono bg-primary/10 px-2 py-1 rounded inline-block">{data.nin}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">Date of Birth</span>
                  <span className="text-base font-medium text-zinc-300">{data.dateOfBirth || 'Not provided'}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">Document Type</span>
                  <span className="text-base font-medium text-zinc-300">{data.idType || 'ID Document'}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">Submitted On</span>
                  <span className="text-base font-medium text-zinc-300">{new Date(data.createdAt).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Actions Footer */}
        <div className="p-6 md:px-8 border-t border-zinc-800 bg-zinc-900 flex flex-col gap-4 sticky bottom-0 z-20">
          {showRejectInput ? (
            <div className="flex gap-3">
              <input
                type="text"
                placeholder="Reason for rejection..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="flex-1 h-12 px-4 bg-zinc-950 border border-zinc-700 rounded-xl text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
                autoFocus
              />
              <button 
                onClick={() => onReview(data.id, 'REJECT')}
                disabled={!rejectReason}
                className="bg-red-500 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold px-6 h-12 rounded-xl transition"
              >
                Confirm Reject
              </button>
              <button 
                onClick={() => setShowRejectInput(false)}
                className="bg-transparent text-zinc-400 hover:text-white font-medium px-4 h-12 rounded-xl transition"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex gap-4 justify-end">
              <button 
                onClick={() => setShowRejectInput(true)}
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white font-bold px-8 h-12 rounded-xl transition border border-zinc-700"
              >
                Reject
              </button>
              <button 
                onClick={() => onReview(data.id, 'APPROVE')}
                className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-8 h-12 rounded-xl transition shadow-lg shadow-emerald-500/20 flex items-center gap-2"
              >
                <CheckCircle2 className="w-5 h-5" />
                Approve as Agent
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
