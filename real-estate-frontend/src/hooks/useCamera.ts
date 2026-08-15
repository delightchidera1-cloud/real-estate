import { useState, useCallback, useRef, useEffect } from 'react';

type CameraStatus = 'initial' | 'requesting' | 'granted' | 'denied' | 'unavailable' | 'in_use';

export function useCamera() {
  const [status, setStatus] = useState<CameraStatus>('initial');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const requestPermission = useCallback(async () => {
    setStatus('requesting');
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      setStream(mediaStream);
      setStatus('granted');
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch(e => console.error('Auto-play failed:', e));
      }
    } catch (err: any) {
      if (err.name === 'NotAllowedError') {
        setStatus('denied');
      } else if (err.name === 'NotFoundError') {
        setStatus('unavailable');
      } else if (err.name === 'NotReadableError') {
        setStatus('in_use');
      } else {
        setStatus('unavailable');
      }
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
      setStatus('initial');
    }
  }, [stream]);

  useEffect(() => {
    if (stream && videoRef.current && videoRef.current.srcObject !== stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(e => console.error('Auto-play failed:', e));
    }
  }, [stream]);

  return { status, requestPermission, stopCamera, videoRef, stream };
}
