import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import cloudinary from '../config/cloudinary';

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    return {
      folder: 'kyc_verifications', // Keeps admin files perfectly organized
      resource_type: 'auto', // Accepts video and image
      allowed_formats: ['mp4', 'mov', 'webm', 'png', 'jpg', 'jpeg'], // Video and image formats
    };
  },
});

// We need multiple files for KYC (video, frontId, backId)
export const uploadFiles = multer({ storage: storage });