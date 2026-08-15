import express from 'express';
import { getStats, getUsers, suspendUser, getPendingKyc, reviewKyc, getSettings, updateSettings, getAuditLogs, updateUserRole } from '../controllers/superAdminController';
import { protect } from '../middleware/authMiddleware';
import { isSuperAdmin } from '../middleware/superAdminMiddleware';

const router = express.Router();

// Apply global protection and Super Admin checking
router.use(protect);
router.use(isSuperAdmin);

// Stats
router.get('/stats', getStats);

// Users
router.get('/users', getUsers);
router.put('/users/:id/suspend', suspendUser);
router.put('/users/:id/role', updateUserRole);

// KYC
router.get('/kyc/pending', getPendingKyc);
router.post('/kyc/:id/review', reviewKyc);

// Settings
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

// Audit Logs
router.get('/audit-logs', getAuditLogs);

export default router;
