import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '../components/Card';
import { Button } from '../components/Button';
import { ClipboardCheck, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { useVerification } from '../context/VerificationContext';
import api from '../api/axios';
import toast from 'react-hot-toast';

export function Review() {
  const navigate = useNavigate();
  const { verificationData } = useVerification();
  const [confirmed, setConfirmed] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleSubmit = async () => {
    setIsUploading(true);
    setUploadProgress(10);
    try {
      const formData = new FormData();
      formData.append('nin', verificationData.nin || '12345678901');
      formData.append('address', verificationData.address || 'Mock Address');
      formData.append('firstName', verificationData.firstName);
      formData.append('lastName', verificationData.lastName);
      formData.append('phone', verificationData.phone);
      formData.append('dateOfBirth', verificationData.dateOfBirth);
      formData.append('idType', verificationData.idType);

      if (verificationData.frontIdFile) {
        formData.append('frontId', verificationData.frontIdFile);
      }
      if (verificationData.backIdFile) {
        formData.append('backId', verificationData.backIdFile);
      }
      
      // If we have a real video blob URL, fetch it and append
      if (verificationData.videoUrl) {
        const response = await fetch(verificationData.videoUrl);
        const blob = await response.blob();
        formData.append('video', blob, 'verification_video.webm');
      } else {
        // Fallback for mock if skipped
        const emptyBlob = new Blob([''], { type: 'video/webm' });
        formData.append('video', emptyBlob, 'mock_video.webm');
      }

      setUploadProgress(50);
      
      await api.post('/agents/apply', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(Math.max(50, percentCompleted));
          }
        }
      });
      
      // Update local storage user object so UI immediately updates
      const userStr = localStorage.getItem('user');
      if (userStr) {
        const userObj = JSON.parse(userStr);
        userObj.agentApplicationStatus = 'PENDING';
        localStorage.setItem('user', JSON.stringify(userObj));
      }

      setUploadProgress(100);
      setTimeout(() => {
        navigate('/verify/success');
      }, 500);

    } catch (error: any) {
      console.error("Submission failed", error);
      const errorMsg = error.response?.data?.error || error.message || "Failed to submit verification.";
      toast.error(`Error: ${errorMsg}`);
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <ClipboardCheck className="text-primary" />
            Review Your Information
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Please ensure all details are correct before submitting.
          </p>
        </CardHeader>
        <CardContent className="space-y-8">
          
          {/* Personal Info Summary */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium text-white border-b border-zinc-800 pb-2">Personal Details</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-zinc-500 block">Full Name</span>
                <span className="text-zinc-200">{verificationData.firstName} {verificationData.lastName}</span>
              </div>
              <div>
                <span className="text-zinc-500 block">Email</span>
                <span className="text-zinc-200">{verificationData.email}</span>
              </div>
              <div>
                <span className="text-zinc-500 block">Phone</span>
                <span className="text-zinc-200">{verificationData.phone}</span>
              </div>
              <div>
                <span className="text-zinc-500 block">Date of Birth</span>
                <span className="text-zinc-200">{verificationData.dateOfBirth}</span>
              </div>
            </div>
          </div>

          {/* ID Summary */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium text-white border-b border-zinc-800 pb-2">Government ID</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="h-32 bg-zinc-800 rounded-xl flex items-center justify-center text-zinc-500 text-sm overflow-hidden">
                {verificationData.frontId ? (
                  <img src={verificationData.frontId} alt="Front ID" className="w-full h-full object-cover" />
                ) : (
                  'Front ID Preview'
                )}
              </div>
              <div className="h-32 bg-zinc-800 rounded-xl flex items-center justify-center text-zinc-500 text-sm overflow-hidden">
                {verificationData.backId ? (
                  <img src={verificationData.backId} alt="Back ID" className="w-full h-full object-cover" />
                ) : (
                  'Back ID Preview'
                )}
              </div>
            </div>
          </div>

          {/* Video Summary */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium text-white border-b border-zinc-800 pb-2">Face Verification</h3>
            <div className="h-48 bg-zinc-800 rounded-xl flex items-center justify-center text-zinc-500 text-sm overflow-hidden">
              {verificationData.videoUrl ? (
                <video src={verificationData.videoUrl} className="w-full h-full object-cover" controls />
              ) : (
                'Video Thumbnail Preview'
              )}
            </div>
          </div>

          <div className="pt-6 border-t border-zinc-800">
            <label className="flex items-center gap-3 cursor-pointer group">
              <div className="relative flex items-center">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  disabled={isUploading}
                />
                <div className="w-6 h-6 rounded border-2 border-zinc-600 bg-transparent peer-checked:bg-primary peer-checked:border-primary transition-colors flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4 text-white opacity-0 peer-checked:opacity-100" />
                </div>
              </div>
              <span className="text-sm text-zinc-300 group-hover:text-zinc-100 transition-colors">
                I confirm that the information provided is accurate and my own.
              </span>
            </label>
          </div>

          <div className="pt-4 flex justify-between items-center relative">
            <Button variant="ghost" onClick={() => navigate(-1)} disabled={isUploading}>Back</Button>
            
            <AnimatePresence>
              {isUploading && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="absolute right-0 flex items-center gap-4 bg-zinc-900 px-6 py-2 rounded-xl border border-zinc-700"
                >
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-zinc-200">Uploading</span>
                    <span className="text-xs text-zinc-500">{Math.min(uploadProgress, 100)}%</span>
                  </div>
                  <div className="w-32 h-2 bg-zinc-800 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-primary rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(uploadProgress, 100)}%` }}
                      transition={{ ease: "linear" }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {!isUploading && (
              <Button onClick={handleSubmit} size="lg" disabled={!confirmed} className="min-w-[150px]">
                Submit Verification
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
