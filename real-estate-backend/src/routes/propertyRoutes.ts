import { Router } from 'express';
import { 
  createProperty, 
  getProperties, 
  getPropertyById, 
  updateProperty, 
  deleteProperty,
  requestVideoTour,
  startVideoTour
} from '../controllers/propertyController';
import { protect } from '../middleware/authMiddleware';
import { upload } from '../middleware/uploadMiddleware';

const router = Router();

// Public Routes
router.get('/', getProperties);
router.get('/:id', getPropertyById);

// Protected Routes
// Notice how we use upload.array('images', 5) to catch multiple files
router.post('/', protect, upload.array('images', 5), createProperty);

router.put('/:id', protect, upload.array('images', 5), updateProperty);
router.delete('/:id', protect, deleteProperty);

router.post('/:id/request-video', protect, requestVideoTour);
router.post('/:id/start-video', protect, startVideoTour);

export default router;