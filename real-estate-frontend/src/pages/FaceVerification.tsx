import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Webcam from 'react-webcam';
import { Card, CardContent } from '../components/Card';
import { Button } from '../components/Button';
import { ShieldCheck, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFaceDetection } from '../hooks/useFaceDetection';
import { cn } from '../utils/cn';
import { useVerification } from '../context/VerificationContext';

const RECORDING_DURATION = 8;
const PROMPTS = [
  "Please look straight at the camera",
  "Now, slowly turn your head to the left",
  "Turn your head to the right",
  "Look straight again",
];

export function FaceVerification() {
  const navigate = useNavigate();
  const webcamRef = useRef<Webcam>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  
  const [cameraStatus, setCameraStatus] = useState<'requesting' | 'granted' | 'denied' | 'error'>('requesting');
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTimeLeft, setRecordingTimeLeft] = useState(RECORDING_DURATION);
  const [promptIndex, setPromptIndex] = useState(0);
  
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const { isModelLoaded, analysis } = useFaceDetection(webcamRef);
  const readinessTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleUserMedia = useCallback(() => {
    setCameraStatus('granted');
  }, []);

  const handleUserMediaError = useCallback(() => {
    setCameraStatus('denied');
  }, []);

  // Handle auto-recording trigger
  useEffect(() => {
    if (analysis.isReady && countdown === null && !isRecording && !videoBlob) {
      if (!readinessTimerRef.current) {
        readinessTimerRef.current = setTimeout(() => {
          setCountdown(3);
        }, 1000);
      }
    } else {
      if (readinessTimerRef.current) {
        clearTimeout(readinessTimerRef.current);
        readinessTimerRef.current = null;
      }
    }
  }, [analysis.isReady, countdown, isRecording, videoBlob]);

  // Countdown effect
  useEffect(() => {
    if (countdown === null) return;
    
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCountdown(null);
      startRecording();
    }
  }, [countdown]);

  const startRecording = useCallback(() => {
    if (!webcamRef.current?.stream) return;
    chunksRef.current = [];
    
    try {
      const mediaRecorder = new MediaRecorder(webcamRef.current.stream, {
        mimeType: 'video/webm;codecs=vp8,opus'
      });
      
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setVideoBlob(blob);
        setVideoUrl(URL.createObjectURL(blob));
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTimeLeft(RECORDING_DURATION);
      setPromptIndex(0);
    } catch (e) {
      console.error('Failed to start recording:', e);
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }, []);

  // Recording timer and prompts effect
  useEffect(() => {
    if (!isRecording) return;

    if (recordingTimeLeft > 0) {
      const timer = setTimeout(() => {
        setRecordingTimeLeft(prev => prev - 1);
        if (recordingTimeLeft === 6) setPromptIndex(1);
        if (recordingTimeLeft === 4) setPromptIndex(2);
        if (recordingTimeLeft === 2) setPromptIndex(3);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      stopRecording();
    }
  }, [isRecording, recordingTimeLeft, stopRecording]);

  const handleRetake = () => {
    setVideoBlob(null);
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
      setVideoUrl(null);
    }
    setCountdown(null);
    setIsRecording(false);
  };

  const { updateVerificationData } = useVerification();
  const onContinue = () => {
    if (videoUrl) {
      updateVerificationData({ videoUrl });
    }
    navigate('/verify/review');
  };

  if (cameraStatus === 'denied') {
    return (
      <Card className="text-center p-8">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">Camera Access Denied</h2>
        <p className="text-zinc-400 mb-6">Please enable camera permissions in your browser settings to continue verification.</p>
        <Button onClick={() => window.location.reload()}>Try Again</Button>
      </Card>
    );
  }

  if (videoBlob && videoUrl) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-3xl mx-auto space-y-6"
      >
        <div className="text-center mb-6">
          <h2 className="text-2xl font-semibold text-white mb-2">Review Your Video</h2>
          <p className="text-zinc-400">Please ensure your face is clearly visible and movements are captured.</p>
        </div>
        <Card className="overflow-hidden bg-black relative border-zinc-800">
          <video
            src={videoUrl}
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-auto max-h-[600px] object-cover"
            style={{ transform: 'rotateY(180deg)' }}
          />
          <div className="absolute bottom-0 left-0 w-full p-6 bg-gradient-to-t from-black/90 via-black/50 to-transparent flex justify-between items-center">
            <Button variant="secondary" onClick={handleRetake}>
              <RefreshCw className="w-4 h-4 mr-2" /> Retake Video
            </Button>
            <Button onClick={onContinue} size="lg" className="min-w-[150px]">
              Looks Good <CheckCircle2 className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </Card>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 w-full max-w-5xl mx-auto">
      {/* Main Camera View */}
      <Card className="flex-1 relative overflow-hidden bg-black flex flex-col items-center justify-center min-h-[500px]">
        {/* The live webcam acts as the persistent background layer */}
        <Webcam
          audio={false}
          ref={webcamRef}
          mirrored={false}
          onUserMedia={handleUserMedia}
          onUserMediaError={handleUserMediaError}
          videoConstraints={{ facingMode: 'user' }}
          className="absolute inset-0 w-full h-full object-cover z-0"
          style={{ transform: 'rotateY(180deg)' }}
        />
        
        {/* Guide Overlay */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
          <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
            <defs>
              <mask id="cutout-mask">
                <rect width="100%" height="100%" fill="white" />
                <ellipse cx="50%" cy="50%" rx="128" ry="160" fill="black" />
              </mask>
            </defs>
            <rect width="100%" height="100%" fill="rgba(0,0,0,0.5)" mask="url(#cutout-mask)" />
          </svg>
          <div 
            className={cn(
              'w-64 h-80 rounded-[100%] border-4 transition-colors duration-300 absolute',
              analysis.isReady ? 'border-emerald-500 bg-emerald-500/10' : 'border-zinc-500/50'
            )}
          />
        </div>

        {/* Top Status Message */}
        <div className="absolute top-6 left-0 w-full flex justify-center z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={analysis.message}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className={cn(
                'px-6 py-2 rounded-full font-medium text-sm backdrop-blur-md',
                analysis.isReady ? 'bg-emerald-500/90 text-white' : 'bg-zinc-900/80 text-zinc-100'
              )}
            >
              {isModelLoaded ? analysis.message : 'Loading AI Engine...'}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Overlays */}
        <AnimatePresence>
          {countdown !== null && (
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.5, opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm z-20"
            >
              <h3 className="text-2xl font-semibold text-white mb-2">Ready</h3>
              <p className="text-zinc-300 mb-4">Recording starts in</p>
              <div className="text-7xl font-bold text-primary">{countdown}</div>
            </motion.div>
          )}

          {isRecording && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 flex flex-col items-center justify-between py-8 z-20 pointer-events-none"
            >
              <div className="flex items-center gap-2 bg-red-500/90 text-white px-4 py-1.5 rounded-full backdrop-blur-md mt-4">
                <div className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
                Recording 00:0{recordingTimeLeft}
              </div>
              
              <div className="bg-black/60 backdrop-blur-md px-8 py-4 rounded-2xl border border-zinc-700/50 text-xl font-medium text-white mb-10">
                {PROMPTS[promptIndex]}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {/* Side Status Panel */}
      <Card className="w-full lg:w-80 h-fit">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <ShieldCheck className="text-primary" />
            Verification Status
          </h3>
          
          <div className="space-y-4">
            <StatusItem label="Face Detected" active={analysis.faceDetected} />
            <StatusItem label="One Face Only" active={analysis.oneFaceOnly} />
            <StatusItem label="Centered" active={analysis.centered} />
            <StatusItem label="Good Lighting" active={analysis.goodLighting} />
            <StatusItem label="Correct Distance" active={analysis.correctDistance} />
            <StatusItem label="Looking Forward" active={analysis.lookingForward} />
            <StatusItem label="Camera Stable" active={analysis.cameraStable} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatusItem({ label, active }: { label: string; active: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={cn('text-sm transition-colors', active ? 'text-zinc-200' : 'text-zinc-500')}>
        {label}
      </span>
      {active ? (
        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
      ) : (
        <div className="w-5 h-5 rounded-full border-2 border-zinc-700 bg-zinc-800" />
      )}
    </div>
  );
}
