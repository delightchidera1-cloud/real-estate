import { Router } from 'express';
import { getPendingApplications, reviewApplication, getDashboardStats, getAllUsers, deleteUser, deleteProperty, updateUserRole, getSystemLogs, suspendUser } from '../controllers/adminController';
import { protect } from '../middleware/authMiddleware';
import { adminGuard } from '../middleware/adminMiddleware';

const router = Router();

// Apply auth and admin guards to all routes
router.use(protect);
router.use(adminGuard);

router.get('/stats', getDashboardStats);
router.get('/users', getAllUsers);
router.delete('/users/:id', deleteUser);
router.put('/users/:id/role', updateUserRole);
router.put('/users/:id/suspend', suspendUser);
router.delete('/properties/:id', deleteProperty);
router.get('/applications', getPendingApplications);
router.put('/applications/:applicationId', reviewApplication);
router.get('/logs', getSystemLogs);

export default router;