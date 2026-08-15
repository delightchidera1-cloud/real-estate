import React, { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

interface LiveVideoModalProps {
  propertyId: string;
  propertyTitle: string;
  onClose: () => void;
}

const LiveVideoModal: React.FC<LiveVideoModalProps> = ({ propertyId, propertyTitle, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [viewersCount, setViewersCount] = useState(0);

  const socketRef = useRef<Socket | null>(null);
  const peersRef = useRef<{ [socketId: string]: RTCPeerConnection }>({});

  useEffect(() => {
    // 1. Initialize Socket
    socketRef.current = io('http://localhost:5000');
    
    socketRef.current.on('connect', () => {
      console.log('Agent connected to signaling server');
      socketRef.current?.emit('join-room', propertyId);
    });

    // 2. Request Camera and Microphone
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((mediaStream) => {
        handleStreamSuccess(mediaStream);
      })
      .catch((err) => {
        console.warn("Could not get both video and audio, trying video only...", err);
        if (err.name === 'NotFoundError') {
          navigator.mediaDevices.getUserMedia({ video: true, audio: false })
            .then((mediaStream) => {
              handleStreamSuccess(mediaStream);
              setIsMuted(true);
            })
            .catch((fallbackErr) => {
              console.error("Error accessing video device.", fallbackErr);
              setError("Could not access your camera. Please check your browser permissions.");
            });
        } else {
          console.error("Error accessing media devices.", err);
          setError("Could not access your camera and microphone. Please check your browser permissions.");
        }
      });

    const handleStreamSuccess = (mediaStream: MediaStream) => {
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      // 3. Setup WebRTC Signaling Listeners
      socketRef.current?.on('viewer-joined', async (buyerSocketId: string) => {
        console.log('Viewer joined:', buyerSocketId);

        if (peersRef.current[buyerSocketId]) {
          console.log('Already connected to viewer:', buyerSocketId);
          // They might have missed the offer, resend the current local description if it exists
          const existingPeer = peersRef.current[buyerSocketId];
          if (existingPeer.localDescription) {
            socketRef.current?.emit('offer', { offer: existingPeer.localDescription, to: buyerSocketId });
          }
          return;
        }

        setViewersCount(prev => prev + 1);

        const peer = new RTCPeerConnection({
          iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
        });

        peersRef.current[buyerSocketId] = peer;

        // Add local tracks to the peer connection
        mediaStream.getTracks().forEach(track => {
          peer.addTrack(track, mediaStream);
        });

        // Handle ICE candidates
        peer.onicecandidate = (event) => {
          if (event.candidate) {
            socketRef.current?.emit('ice-candidate', {
              candidate: event.candidate,
              to: buyerSocketId
            });
          }
        };

        // Create offer
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        socketRef.current?.emit('offer', { offer, to: buyerSocketId });
      });

      socketRef.current?.on('answer', async (data: { answer: RTCSessionDescriptionInit, from: string }) => {
        console.log('Received answer from viewer:', data.from);
        const peer = peersRef.current[data.from];
        if (peer) {
          await peer.setRemoteDescription(new RTCSessionDescription(data.answer));
        }
      });

      socketRef.current?.on('ice-candidate', async (data: { candidate: RTCIceCandidateInit, from: string }) => {
        const peer = peersRef.current[data.from];
        if (peer && data.candidate) {
          await peer.addIceCandidate(new RTCIceCandidate(data.candidate));
        }
      });
    };

    return () => {
      // Cleanup WebRTC and Sockets
      Object.values(peersRef.current).forEach(peer => peer.close());
      socketRef.current?.disconnect();
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [propertyId]);

  const handleEndTour = () => {
    Object.values(peersRef.current).forEach(peer => peer.close());
    socketRef.current?.disconnect();
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    onClose();
  };

  const toggleMute = () => {
    if (stream) {
      stream.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!stream.getAudioTracks()[0]?.enabled);
    }
  };

  const toggleVideo = () => {
    if (stream) {
      stream.getVideoTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsVideoOff(!stream.getVideoTracks()[0]?.enabled);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
      <div className="bg-slate-900 rounded-3xl overflow-hidden shadow-2xl w-full max-w-4xl border border-slate-700 flex flex-col relative">
        
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent z-10">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-rose-500/20 text-rose-500 px-3 py-1.5 rounded-full font-bold text-sm tracking-widest uppercase border border-rose-500/50">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
              Broadcasting Live
            </div>
            <span className="text-white font-medium">{propertyTitle}</span>
            <span className="text-slate-400 text-sm ml-4 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
              <span className="text-emerald-400 font-bold">{viewersCount}</span> Viewers Connected
            </span>
          </div>
          <button onClick={handleEndTour} className="bg-white/10 hover:bg-white/20 text-white rounded-full p-2 transition">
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
          ) : (
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted // Always mute local playback to avoid echo for the broadcaster
              className={`w-full h-full object-cover ${isVideoOff ? 'opacity-0' : 'opacity-100'}`}
            />
          )}
          
          {isVideoOff && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500">
              <svg className="w-16 h-16 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
              <span>Camera Disabled</span>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="p-6 bg-slate-900 flex justify-center items-center gap-6">
          <button 
            onClick={toggleMute}
            className={`p-4 rounded-full transition-all ${isMuted ? 'bg-rose-500 hover:bg-rose-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-white'}`}
          >
            {isMuted ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"></path></svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"></path></svg>
            )}
          </button>

          <button 
            onClick={handleEndTour}
            className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-8 py-3.5 rounded-full transition-all shadow-lg shadow-rose-600/20 tracking-wide"
          >
            End Live Tour
          </button>

          <button 
            onClick={toggleVideo}
            className={`p-4 rounded-full transition-all ${isVideoOff ? 'bg-rose-500 hover:bg-rose-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-white'}`}
          >
            {isVideoOff ? (
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18"></path></svg>
            ) : (
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LiveVideoModal;
