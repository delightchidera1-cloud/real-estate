import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';

// Dynamic settings initialization
const getOrCreateSettings = async () => {
  let settings = await prisma.platformSettings.findUnique({ where: { id: 'singleton' } });
  if (!settings) {
    settings = await prisma.platformSettings.create({
      data: {
        id: 'singleton',
        platformFeePercentage: 2.5,
        luxuryTierThreshold: 3000000,
        strictKycEnforcement: true,
      }
    });
  }
  return settings;
};

// 1. Dashboard Stats
export const getStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const [pendingKycs, activeListings, registeredAgents] = await Promise.all([
      prisma.kYCDocument.count({ where: { status: 'PENDING' } }),
      prisma.property.count(), // All properties regardless of status
      prisma.user.count({ where: { role: 'AGENT' } })
    ]);

    res.status(200).json({
      mrr: 0, // Revenue processing is not yet implemented
      pendingKycs,
      activeListings,
      registeredAgents
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch super admin stats' });
  }
};

// 2. Users Management
export const getUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isSuspended: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' }
    });
    res.status(200).json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

export const suspendUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { isSuspended } = req.body;
    
    const user = await prisma.user.update({
      where: { id },
      data: { isSuspended }
    });

    // Log audit action
    // Note: req.user is populated by isSuperAdmin middleware
    const adminId = (req as any).user.userId;
    await prisma.auditLog.create({
      data: {
        action: isSuspended ? 'SUSPENDED_USER' : 'UNSUSPENDED_USER',
        performedById: adminId,
        targetId: id
      }
    });

    res.status(200).json({ message: `User ${isSuspended ? 'suspended' : 'unsuspended'} successfully`, user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to suspend user' });
  }
};

// 3. KYC Manual Review Queue
export const getPendingKyc = async (req: Request, res: Response): Promise<void> => {
  try {
    const kycs = await prisma.agentApplication.findMany({
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, role: true } },
        approvedBy: { select: { id: true, firstName: true, lastName: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.status(200).json(kycs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch KYC queue' });
  }
};

export const reviewKyc = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'APPROVED' or 'REJECTED'

    const adminId = (req as any).user.userId;

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }

    const application = await prisma.agentApplication.findUnique({
      where: { id }
    });

    if (!application) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      await tx.agentApplication.update({
        where: { id },
        data: {
          status,
          approvedById: status === 'APPROVED' ? adminId : undefined
        }
      });

      if (status === 'APPROVED') {
        await tx.user.update({
          where: { id: application.userId },
          data: { role: 'AGENT' }
        });
      }

      await tx.auditLog.create({
        data: {
          action: `${status}_KYC`,
          performedById: adminId,
          targetId: id
        }
      });
    });

    res.status(200).json({ message: `Application ${status} successfully` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to review KYC' });
  }
};

// 4. Settings
export const getSettings = async (req: Request, res: Response): Promise<void> => {
  try {
    const settings = await getOrCreateSettings();
    res.status(200).json(settings);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
};

export const updateSettings = async (req: Request, res: Response): Promise<void> => {
  try {
    const { platformFeePercentage, luxuryTierThreshold, strictKycEnforcement } = req.body;

    await getOrCreateSettings(); // Ensure it exists

    const settings = await prisma.platformSettings.update({
      where: { id: 'singleton' },
      data: {
        platformFeePercentage: platformFeePercentage !== undefined ? Number(platformFeePercentage) : undefined,
        luxuryTierThreshold: luxuryTierThreshold !== undefined ? Number(luxuryTierThreshold) : undefined,
        strictKycEnforcement: strictKycEnforcement !== undefined ? Boolean(strictKycEnforcement) : undefined,
      }
    });

    const adminId = (req as any).user.userId;
    await prisma.auditLog.create({
      data: {
        action: 'UPDATED_SETTINGS',
        performedById: adminId
      }
    });

    res.status(200).json(settings);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
};

// 5. Audit Logs
export const getAuditLogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const logs = await prisma.auditLog.findMany({
      include: {
        performedBy: { select: { email: true, firstName: true, lastName: true, role: true } }
      },
      orderBy: { timestamp: 'desc' },
      take: 100 // Limit to recent 100 logs
    });
    res.status(200).json(logs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
};

// 6. Change User Role (Super Admin Only)
export const updateUserRole = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    const superAdminId = (req as any).user.userId;

    if (!['CLIENT', 'AGENT', 'ADMIN'].includes(role)) {
      res.status(400).json({ error: 'Invalid role.' });
      return;
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { role }
    });

    if (role === 'CLIENT') {
      await prisma.agentApplication.deleteMany({
        where: { userId: id }
      });
    }

    await prisma.auditLog.create({
      data: {
        action: `ROLE_CHANGED_TO_${role}`,
        performedById: superAdminId,
        targetId: id
      }
    });

    res.status(200).json({ message: 'User role updated successfully.', user: updatedUser });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update user role.' });
  }
};
