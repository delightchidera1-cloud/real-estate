import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import cloudinary from '../config/cloudinary';

// Configure where the files should go in your Cloudinary account
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    return {
      folder: 'real_estate_properties', // Cloudinary will create this folder for you
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp'], // Block PDFs or dangerous files
    };
  },
});

// Create the middleware and enforce the strict 5-image limit
export const upload = multer({ 
  storage: storage,
  limits: { files: 5 } // This rejects the request if they send 6 or more
});