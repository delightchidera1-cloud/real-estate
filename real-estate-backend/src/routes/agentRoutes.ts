import { Router } from 'express';
import { submitAgentApplication } from '../controllers/agentController';
import { protect } from '../middleware/authMiddleware';
import { uploadFiles } from '../middleware/videoUploadMiddleware';

const router = Router();

router.post('/apply', protect, uploadFiles.fields([
  { name: 'video', maxCount: 1 },
  { name: 'frontId', maxCount: 1 },
  { name: 'backId', maxCount: 1 }
]), submitAgentApplication);

export default router;