import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/authMiddleware';

export const createVideoRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { propertyId } = req.body;

    // 1. Verify the property actually exists
    const property = await prisma.property.findUnique({
      where: { id: propertyId }
    });

    if (!property) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }

    if (property.publisherId === req.user!.userId) {
      res.status(400).json({ error: 'You cannot request a video tour for your own property.' });
      return;
    }

    // 2. Create the video request in the database
    const newRequest = await prisma.videoRequest.create({
      data: {
        propertyId: propertyId,
        requesterId: req.user!.userId, // The logged-in buyer
      }
    });

    res.status(201).json({
      message: 'Video tour requested successfully!',
      request: newRequest
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create video request' });
  }
};

export const cancelVideoRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const videoRequest = await prisma.videoRequest.findUnique({
      where: { id }
    });

    if (!videoRequest) {
      res.status(404).json({ error: 'Video request not found' });
      return;
    }

    if (videoRequest.requesterId !== req.user!.userId) {
      res.status(403).json({ error: 'You can only cancel your own video requests.' });
      return;
    }

    await prisma.videoRequest.delete({
      where: { id }
    });

    res.status(200).json({ message: 'Video request cancelled successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to cancel video request' });
  }
};