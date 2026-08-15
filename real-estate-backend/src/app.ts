import express, { Request, Response } from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes';
import propertyRoutes from './routes/propertyRoutes';
import videoRequestRoutes from './routes/videoRequestRoutes';
import agentRoutes from './routes/agentRoutes';
import adminRoutes from './routes/adminRoutes';
import notificationRoutes from './routes/notificationRoutes';
import superAdminRoutes from './routes/superAdminRoutes';

dotenv.config();

const app = express();
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  // Agent or Buyer joins a specific property room
  socket.on('join-room', (roomId: string) => {
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room ${roomId}`);
  });

  // Buyer announces they have joined to watch
  socket.on('viewer-joined', (roomId: string) => {
    socket.to(roomId).emit('viewer-joined', socket.id);
  });

  // Agent sends offer to a specific buyer
  socket.on('offer', (data: { offer: any, to: string }) => {
    io.to(data.to).emit('offer', { offer: data.offer, from: socket.id });
  });

  // Buyer sends answer back to agent
  socket.on('answer', (data: { answer: any, to: string }) => {
    io.to(data.to).emit('answer', { answer: data.answer, from: socket.id });
  });

  // Relay ICE candidates
  socket.on('ice-candidate', (data: { candidate: any, to: string }) => {
    io.to(data.to).emit('ice-candidate', { candidate: data.candidate, from: socket.id });
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
  });
});

app.use(helmet());
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/video-requests', videoRequestRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/super-admin', superAdminRoutes);

app.get('/api/health', (req: Request, res: Response) => {
  res.status(200).json({ message: 'Real Estate API is running perfectly!' });
});

const PORT = process.env.PORT || 5000;
app.use((err: any, req: any, res: any, next: any) => {
  console.error('🚨 GATEKEEPER CRASH:', err);
  res.status(500).json({ error: err.message });
});
server.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
});