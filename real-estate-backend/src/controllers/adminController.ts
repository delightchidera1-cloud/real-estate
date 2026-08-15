import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';

// 1. Fetch all pending applications for the Admin dashboard
export const getPendingApplications = async (req: Request, res: Response): Promise<void> => {
  try {
    const applications = await prisma.agentApplication.findMany({
      where: { status: 'PENDING' },
      include: {
        user: { select: { email: true, createdAt: true, firstName: true, lastName: true, phone: true } } // Pull in the user's details
      },
      orderBy: { createdAt: 'asc' } // Oldest applications first
    });

    res.status(200).json(applications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch applications.' });
  }
};

// 2. Approve or Reject an application
export const reviewApplication = async (req: Request, res: Response): Promise<void> => {
  try {
    const { applicationId } = req.params;
    const { action } = req.body; // Expects "APPROVE" or "REJECT"

    if (action !== 'APPROVE' && action !== 'REJECT') {
      res.status(400).json({ error: 'Action must be APPROVE or REJECT.' });
      return;
    }

    const application = await prisma.agentApplication.findUnique({
      where: { id: applicationId }
    });

    if (!application) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    // Process the review inside a database transaction so either both succeed or both fail
    await prisma.$transaction(async (tx) => {
      // Update the application status
      const newStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
      
      await tx.agentApplication.update({
        where: { id: applicationId },
        data: { status: newStatus }
      });

      // If approved, upgrade the user to an AGENT and track the approving admin
      if (action === 'APPROVE') {
        const adminId = (req as any).user.userId;
        await tx.user.update({
          where: { id: application.userId },
          data: { role: 'AGENT' }
        });
        await tx.agentApplication.update({
          where: { id: applicationId },
          data: { approvedById: adminId }
        });
      }

      await tx.systemLog.create({
        data: {
          action: action === 'APPROVE' ? 'AGENT_APPROVED' : 'AGENT_REJECTED',
          details: `Application for user ${application.userId} was ${newStatus.toLowerCase()}.`,
        }
      });
    });

    res.status(200).json({ 
      message: `Application has been ${action.toLowerCase()}d successfully.` 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to process application review.' });
  }
};

// 3. Fetch users managed by this admin
export const getAllUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const adminId = (req as any).user.userId;
    const users = await prisma.user.findMany({
      where: {
        agentApplication: {
          approvedById: adminId
        }
      },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        isSuspended: true
      },
      orderBy: { createdAt: 'desc' }
    });
    res.status(200).json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch users.' });
  }
};

// 4. Fetch dashboard stats
export const getDashboardStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const adminId = (req as any).user.userId;
    const [totalUsers, totalProperties, pendingApplications] = await Promise.all([
      prisma.user.count({ where: { agentApplication: { approvedById: adminId } } }),
      prisma.property.count({ where: { publisher: { agentApplication: { approvedById: adminId } } } }),
      prisma.agentApplication.count({ where: { status: 'PENDING' } })
    ]);

    res.status(200).json({
      totalUsers,
      totalProperties,
      pendingApplications
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch dashboard stats.' });
  }
};

// 5. Delete a user (only managed users)
export const deleteUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const adminId = (req as any).user.userId;
    
    // Ensure the user is managed by this admin
    const targetUser = await prisma.user.findUnique({
      where: { id },
      include: { agentApplication: true }
    });

    if (!targetUser || targetUser.agentApplication?.approvedById !== adminId) {
      res.status(403).json({ error: 'Not authorized to delete this user.' });
      return;
    }
    
    // First, delete related records (video requests, agent applications, properties)
    await prisma.$transaction(async (tx) => {
      // Find all properties owned by user to delete their video requests first
      const userProperties = await tx.property.findMany({ where: { publisherId: id } });
      const propertyIds = userProperties.map(p => p.id);
      
      await tx.videoRequest.deleteMany({ where: { propertyId: { in: propertyIds } } });
      await tx.videoRequest.deleteMany({ where: { requesterId: id } });
      await tx.property.deleteMany({ where: { publisherId: id } });
      await tx.agentApplication.deleteMany({ where: { userId: id } });
      
      // Finally delete the user
      await tx.user.delete({ where: { id } });

      await tx.systemLog.create({
        data: {
          action: 'USER_DELETED',
          details: `User with ID ${id} was deleted.`,
        }
      });
    });

    res.status(200).json({ message: 'User and all associated data deleted successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete user.' });
  }
};

// 6. Delete a property (only if published by a managed agent)
export const deleteProperty = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const adminId = (req as any).user.userId;

    const property = await prisma.property.findUnique({
      where: { id },
      include: { publisher: { include: { agentApplication: true } } }
    });

    if (!property || property.publisher.agentApplication?.approvedById !== adminId) {
      res.status(403).json({ error: 'Not authorized to delete this property.' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      // Delete video requests associated with this property
      await tx.videoRequest.deleteMany({ where: { propertyId: id } });
      // Delete the property
      await tx.property.delete({ where: { id } });

      await tx.systemLog.create({
        data: {
          action: 'PROPERTY_DELETED',
          details: `Property with ID ${id} was deleted.`,
        }
      });
    });

    res.status(200).json({ message: 'Property deleted successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete property.' });
  }
};

// 7. Change user role (only for managed users)
export const updateUserRole = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    const adminId = (req as any).user.userId;

    if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
      res.status(403).json({ error: 'You are not authorized to grant this role.' });
      return;
    }

    if (!['CLIENT', 'AGENT'].includes(role)) {
      res.status(400).json({ error: 'Invalid role.' });
      return;
    }

    // Ensure the target user is managed by this admin
    const targetUser = await prisma.user.findUnique({
      where: { id },
      include: { agentApplication: true }
    });

    if (!targetUser || targetUser.agentApplication?.approvedById !== adminId) {
      res.status(403).json({ error: 'You can only manage roles for agents you approved.' });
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

    await prisma.systemLog.create({
      data: {
        action: 'ROLE_CHANGED',
        details: `User ${updatedUser.email} role changed to ${role} by Admin.`,
        userId: id
      }
    });

    res.status(200).json({ message: 'User role updated successfully.', user: updatedUser });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update user role.' });
  }
};

// 8. Fetch system logs (only for managed users)
export const getSystemLogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const adminId = (req as any).user.userId;

    // Find all users managed by this admin
    const managedUsers = await prisma.user.findMany({
      where: { agentApplication: { approvedById: adminId } },
      select: { id: true }
    });
    const managedUserIds = managedUsers.map(u => u.id);

    const logs = await prisma.systemLog.findMany({
      where: {
        userId: { in: managedUserIds }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    });
    res.status(200).json(logs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch system logs.' });
  }
};

// 9. Suspend User (only for managed users)
export const suspendUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const adminId = (req as any).user.userId;
    const { isSuspended } = req.body;

    const targetUser = await prisma.user.findUnique({
      where: { id },
      include: { agentApplication: true }
    });

    if (!targetUser || targetUser.agentApplication?.approvedById !== adminId) {
      res.status(403).json({ error: 'You can only suspend agents you approved.' });
      return;
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { isSuspended }
    });

    await prisma.systemLog.create({
      data: {
        action: isSuspended ? 'USER_SUSPENDED' : 'USER_UNSUSPENDED',
        details: `User ${updatedUser.email} was ${isSuspended ? 'suspended' : 'unsuspended'} by Admin.`,
        userId: id
      }
    });

    res.status(200).json({ message: `User ${isSuspended ? 'suspended' : 'unsuspended'} successfully.` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to suspend user.' });
  }
};