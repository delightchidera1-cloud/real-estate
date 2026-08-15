import React, { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

interface BuyerVideoModalProps {
  propertyId: string;
  propertyTitle: string;
  onClose: () => void;
}

const BuyerVideoModal: React.FC<BuyerVideoModalProps> = ({ propertyId, propertyTitle, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState('');
  const [waiting, setWaiting] = useState(true);

  const socketRef = useRef<Socket | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);

  useEffect(() => {
    // 1. Initialize Socket
    socketRef.current = io('http://localhost:5000');
    
    socketRef.current.on('connect', () => {
      console.log('Buyer connected to signaling server');
      socketRef.current?.emit('join-room', propertyId);
      // Announce we joined
      socketRef.current?.emit('viewer-joined', propertyId);
    });

    // 2. Setup WebRTC Listeners
    socketRef.current?.on('offer', async (data: { offer: RTCSessionDescriptionInit, from: string }) => {
      console.log('Received offer from Agent:', data.from);
      setWaiting(false);

      const peer = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      });
      peerRef.current = peer;

      peer.ontrack = (event) => {
        console.log('Received remote track');
        if (videoRef.current && event.streams[0]) {
          videoRef.current.srcObject = event.streams[0];
        }
      };

      peer.onicecandidate = (event) => {
        if (event.candidate) {
          socketRef.current?.emit('ice-candidate', {
            candidate: event.candidate,
            to: data.from
          });
        }
      };

      await peer.setRemoteDescription(new RTCSessionDescription(data.offer));
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);

      socketRef.current?.emit('answer', { answer, to: data.from });
    });

    socketRef.current?.on('ice-candidate', async (data: { candidate: RTCIceCandidateInit, from: string }) => {
      if (peerRef.current && data.candidate) {
        await peerRef.current.addIceCandidate(new RTCIceCandidate(data.candidate));
      }
    });

    return () => {
      // Cleanup WebRTC and Sockets
      peerRef.current?.close();
      socketRef.current?.disconnect();
    };
  }, [propertyId]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (waiting) {
      interval = setInterval(() => {
        socketRef.current?.emit('viewer-joined', propertyId);
      }, 2000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [waiting, propertyId]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
      <div className="bg-slate-900 rounded-3xl overflow-hidden shadow-2xl w-full max-w-4xl border border-slate-700 flex flex-col relative">
        
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent z-10">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-indigo-500/20 text-indigo-400 px-3 py-1.5 rounded-full font-bold text-sm tracking-widest uppercase border border-indigo-500/50">
              Watching Live Tour
            </div>
            <span className="text-white font-medium">{propertyTitle}</span>
          </div>
          <button onClick={onClose} className="bg-white/10 hover:bg-white/20 text-white rounded-full p-2 transition">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        {/* Video Area */}
        <div className="relative aspect-video bg-black flex items-center justify-center">
          {error ? (
            <div className="text-rose-400 text-center px-6">
              <svg className="w-12 h-12 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
              <p>{error}</p>
            </div>
          ) : waiting ? (
            <div className="text-slate-400 flex flex-col items-center justify-center h-full">
              <svg className="w-12 h-12 mb-4 animate-spin text-indigo-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <p className="font-semibold text-lg">Connecting to Agent's Stream...</p>
              <p className="text-sm mt-2 max-w-xs text-center opacity-70">Please wait while we establish a secure peer-to-peer connection.</p>
            </div>
          ) : (
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              controls // Let the buyer control their own volume
              className="w-full h-full object-cover"
            />
          )}
        </div>

        {/* Controls */}
        <div className="p-6 bg-slate-900 flex justify-center items-center gap-6 border-t border-slate-800">
          <button 
            onClick={onClose}
            className="bg-slate-700 hover:bg-rose-600 text-white font-bold px-8 py-3 rounded-full transition-all tracking-wide"
          >
            Leave Tour
          </button>
        </div>
      </div>
    </div>
  );
};

export default BuyerVideoModal;
