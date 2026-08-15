import { useEffect, useState } from 'react';
import api from '../../api/axios';

export default function SuperAdminKYC() {
  const [kycs, setKycs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchKycs();
  }, []);

  const fetchKycs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/super-admin/kyc/pending');
      setKycs(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (id: string, status: string) => {
    try {
      await api.post(`/super-admin/kyc/${id}/review`, { status });
      fetchKycs();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 font-heading flex items-center">
            Verification Queue 
            <span className="ml-3 text-sm bg-red-100 text-red-600 px-2 py-0.5 rounded-full border border-red-200">
              {kycs.filter(k => k.status === 'PENDING').length} Pending
            </span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">Manually review and approve submitted identification documents.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
        {loading ? (
          <div className="p-8 text-slate-400">Loading queue...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200">
                  <th className="px-6 py-3 font-semibold font-heading">User</th>
                  <th className="px-6 py-3 font-semibold font-heading">Document Type</th>
                  <th className="px-6 py-3 font-semibold font-heading">Submission Date</th>
                  <th className="px-6 py-3 font-semibold font-heading">Status / Reviewed By</th>
                  <th className="px-6 py-3 font-semibold text-right font-heading">Action</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-slate-100">
                {kycs.map(kyc => (
                  <tr key={kyc.id} className="hover:bg-blue-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-bold text-slate-800">{kyc.user.email}</p>
                        <p className="text-xs text-slate-500 font-mono">ID: {kyc.id.substring(0,8)}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-medium">
                      <a href={kyc.frontIdUrl || '#'} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline block">
                        {kyc.idType} (Front ID)
                      </a>
                      <a href={kyc.videoUrl || '#'} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline block text-xs mt-1">
                        Video Verification
                      </a>
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {new Date(kyc.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      {kyc.status === 'PENDING' && (
                        <span className="px-2.5 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-bold border border-yellow-200">Pending Review</span>
                      )}
                      {kyc.status === 'APPROVED' && (
                        <div className="flex flex-col items-start">
                          <span className="px-2.5 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold border border-green-200 mb-1">Approved</span>
                          <span className="text-[10px] text-slate-500 font-medium">by {kyc.approvedBy?.firstName || 'Admin'}</span>
                        </div>
                      )}
                      {kyc.status === 'REJECTED' && (
                        <div className="flex flex-col items-start">
                          <span className="px-2.5 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold border border-red-200 mb-1">Rejected</span>
                          <span className="text-[10px] text-slate-500 font-medium">by {kyc.approvedBy?.firstName || 'Admin'}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {kyc.status === 'PENDING' && (
                        <div className="flex justify-end space-x-2">
                          <button onClick={() => handleReview(kyc.id, 'APPROVED')} className="text-green-600 hover:bg-green-50 px-2 py-1 rounded text-xs font-bold border border-transparent hover:border-green-200 transition-colors">Approve</button>
                          <button onClick={() => handleReview(kyc.id, 'REJECTED')} className="text-red-600 hover:bg-red-50 px-2 py-1 rounded text-xs font-bold border border-transparent hover:border-red-200 transition-colors">Reject</button>
                        </div>
                      )}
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
