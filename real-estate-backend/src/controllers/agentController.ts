import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/authMiddleware';

export const submitAgentApplication = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { nin, address, firstName, lastName, phone, dateOfBirth, idType } = req.body;
    const userId = req.user!.userId;

    // 1. Verify they haven't already submitted an application
    const existingApplication = await prisma.agentApplication.findUnique({
      where: { userId: userId }
    });

    if (existingApplication) {
      res.status(400).json({ error: 'You have already submitted an application.' });
      return;
    }

    // 2. Extract files from Cloudinary storage
    const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
    if (!files || !files.video || !files.video[0]) {
      res.status(400).json({ error: 'Live verification video is required.' });
      return;
    }

    const videoUrl = files.video[0].path;
    const frontIdUrl = files.frontId?.[0]?.path || null;
    const backIdUrl = files.backId?.[0]?.path || null;

    // 3. Update the User with personal details
    await prisma.user.update({
      where: { id: userId },
      data: {
        firstName,
        lastName,
        phone
      }
    });

    // 4. Save the KYC data securely
    const application = await prisma.agentApplication.create({
      data: {
        nin,
        address,
        idType,
        frontIdUrl,
        backIdUrl,
        dateOfBirth,
        videoUrl,
        userId,
      }
    });

    res.status(201).json({
      message: 'Agent application submitted successfully. Pending Admin verification.',
      application
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error during application submission.' });
  }
};