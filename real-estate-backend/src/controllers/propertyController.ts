import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/authMiddleware';

export const createProperty = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, description, price, location, bedrooms, bathrooms, sqft, status } = req.body;

    if (!req.user) {
      res.status(401).json({ error: 'Not authorized' });
      return;
    }

    // Cloudinary puts the uploaded files into req.files
    // We map over them to extract just the secure URLs (the 'path')
    const imageFiles = req.files as Express.Multer.File[];
    const imageUrls = imageFiles ? imageFiles.map(file => file.path) : [];

    const newProperty = await prisma.property.create({
      data: {
        title,
        description,
        location,
        status: status || 'FOR_SALE',
        // Convert the strings back into numbers for the database
        price: parseFloat(price),
        bedrooms: parseInt(bedrooms, 10),
        bathrooms: parseInt(bathrooms, 10),
        sqft: sqft ? parseInt(sqft, 10) : 0,
        images: imageUrls, // The Cloudinary URLs!
        publisherId: req.user.userId,
      },
    });

    res.status(201).json({
      message: 'Property published successfully!',
      property: newProperty,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error while creating property' });
  }
};

export const getProperties = async (req: Request, res: Response): Promise<void> => {
  try {
    const properties = await prisma.property.findMany({
      include: {
        publisher: {
          select: { id: true, email: true, role: true }
        },
        videoRequests: { select: { id: true, requesterId: true, status: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.status(200).json(properties);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error while fetching properties' });
  }
};

export const getPropertyById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const property = await prisma.property.findUnique({
      where: { id },
      include: {
        publisher: { select: { id: true, email: true, role: true } },
        videoRequests: { select: { id: true, requesterId: true, status: true } }
      }
    });

    if (!property) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }

    res.status(200).json(property);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error fetching property' });
  }
};

export const updateProperty = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, description, price, location, bedrooms, bathrooms, sqft, status, existingImages } = req.body;

    const property = await prisma.property.findUnique({ where: { id } });

    if (!property) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }

    if (property.publisherId !== req.user?.userId) {
      res.status(403).json({ error: 'You do not have permission to edit this property' });
      return;
    }

    // Cloudinary puts the uploaded files into req.files
    const imageFiles = req.files as Express.Multer.File[];
    const newImageUrls = imageFiles ? imageFiles.map(file => file.path) : [];

    // Parse existingImages which can be a string (if 1) or array of strings
    let keptImages: string[] = [];
    if (existingImages) {
      if (Array.isArray(existingImages)) {
        keptImages = existingImages;
      } else {
        keptImages = [existingImages];
      }
    }

    const finalImages = [...keptImages, ...newImageUrls];

    // Data parsing
    const updateData: any = {};
    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (location) updateData.location = location;
    if (status) updateData.status = status;
    if (price) updateData.price = parseFloat(price);
    if (bedrooms) updateData.bedrooms = parseInt(bedrooms, 10);
    if (bathrooms) updateData.bathrooms = parseInt(bathrooms, 10);
    if (sqft) updateData.sqft = parseInt(sqft, 10);
    updateData.images = finalImages;

    const updatedProperty = await prisma.property.update({
      where: { id },
      data: updateData,
    });

    res.status(200).json({ message: 'Property updated successfully', property: updatedProperty });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error updating property' });
  }
};

export const deleteProperty = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const property = await prisma.property.findUnique({ where: { id } });

    if (!property) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }

    if (property.publisherId !== req.user?.userId) {
      res.status(403).json({ error: 'You do not have permission to delete this property' });
      return;
    }

    await prisma.property.delete({ where: { id } });

    res.status(200).json({ message: 'Property deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error deleting property' });
  }
};

export const requestVideoTour = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params; // Property ID
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ error: 'Not authorized' });
      return;
    }

    const property = await prisma.property.findUnique({ where: { id } });
    if (!property) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }

    if (property.publisherId === userId) {
      res.status(400).json({ error: 'You cannot request a video tour for your own property.' });
      return;
    }

    // Check if a request already exists
    const existingReq = await prisma.videoRequest.findFirst({
      where: { propertyId: id, requesterId: userId }
    });

    if (existingReq) {
      res.status(400).json({ error: 'Video tour already requested' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      await tx.videoRequest.create({
        data: { propertyId: id, requesterId: userId }
      });

      const user = await tx.user.findUnique({ where: { id: userId } });

      await tx.systemLog.create({
        data: {
          action: 'VIDEO_TOUR_REQUESTED',
          details: `User ${user?.email} requested a live video tour for property: ${property.title}.`,
          userId: userId
        }
      });

      // Notify the agent
      await tx.notification.create({
        data: {
          userId: property.publisherId,
          title: 'New Video Tour Request',
          message: `A client has requested a live video tour for your property: ${property.title}.`,
          link: `/?propertyId=${property.id}`
        }
      });
    });

    res.status(200).json({ message: 'Video tour requested successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const startVideoTour = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params; // Property ID
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ error: 'Not authorized' });
      return;
    }

    const property = await prisma.property.findUnique({ where: { id } });
    if (!property) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }

    if (property.publisherId !== userId) {
      res.status(403).json({ error: 'Only the property agent can start the video tour.' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      // Get pending requests to notify users
      const pendingRequests = await tx.videoRequest.findMany({
        where: { propertyId: id, status: 'PENDING' }
      });

      // Mark all pending requests as STARTED
      await tx.videoRequest.updateMany({
        where: { propertyId: id, status: 'PENDING' },
        data: { status: 'STARTED' }
      });

      const agent = await tx.user.findUnique({ where: { id: userId } });

      await tx.systemLog.create({
        data: {
          action: 'LIVE_VIDEO_STARTED',
          details: `Agent ${agent?.email} started a live video tour for property: ${property.title}.`,
          userId: userId
        }
      });

      // Notify the clients who requested
      for (const req of pendingRequests) {
        await tx.notification.create({
          data: {
            userId: req.requesterId,
            title: 'Live Video Started',
            message: `The agent has started the live video tour for: ${property.title}. Join now!`,
            link: `/?propertyId=${property.id}`
          }
        });
      }
    });

    res.status(200).json({ message: 'Live video tour started successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
};