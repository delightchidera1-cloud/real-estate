import { Router } from 'express';
import { createVideoRequest, cancelVideoRequest } from '../controllers/videoRequestController';
import { protect } from '../middleware/authMiddleware';

const router = Router();

// Protected route: Only logged-in users (buyers) can request a video
router.post('/', protect, createVideoRequest);
router.delete('/:id', protect, cancelVideoRequest);

export default router;